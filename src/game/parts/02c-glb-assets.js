// ---------- shared low-poly GLB asset loader & geometry/material baker (CC0: Kenney / Netforge) ----------
// Loads Meshopt/uncompressed GLBs once, de-quantizes & merges sub-meshes per material, reuses shared
// materials/textures across the entire world, and marks cached geometries with userData.sharedGeo = true
// so car/interior disposal never frees shared GPU buffers.
const GLB = (() => {
  let loader = null;
  let readyP = null;
  const rawCache = new Map();   // url -> Promise<gltf|null>
  const baked = {
    bld: {},                    // key -> { geo, size, frontRot }
    prop: {},                   // key -> { geo, size, mat }
    veh: {},                    // key -> { bodyGeo, fullGeo, wheels:[{geo,pos,front,r}], size, wr, lodCol }
    space: {},                  // key -> { geo, size, mat, extras }
    raw: {},                    // key -> gltf.scene (for multi-palette rebakes)
  };
  const listeners = { bld: [], prop: [], veh: [], space: [] };
  const emit = (ch) => { const list = listeners[ch]; if (list) for (let i = 0; i < list.length; i++) try { list[i](); } catch (e) {} };
  const on = (ch, fn) => { if (listeners[ch]) listeners[ch].push(fn); };

  // Shared materials reused across every instanced/static/dynamic GLB object
  const mats = {
    city: new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.FrontSide }),
    crate: new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.FrontSide }),
    veh: isTouch
      ? new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.FrontSide })
      : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.28, side: THREE.FrontSide }),
    vehWreck: new THREE.MeshLambertMaterial({ color: 0x1d1d1f, side: THREE.FrontSide }),
    vcFlat: new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.FrontSide }),
    vcSmooth: new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.FrontSide }),
    spaceMetal: isTouch
      ? new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.FrontSide })
      : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.34, flatShading: true, side: THREE.FrontSide }),
    spaceMetalDS: isTouch
      ? new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.34, flatShading: true, side: THREE.DoubleSide }),
    crystals: {},
  };
  mats.city.userData = { sharedMat: true };
  mats.crate.userData = { sharedMat: true };
  mats.veh.userData = { sharedMat: true };
  mats.vehWreck.userData = { sharedMat: true };
  mats.vcFlat.userData = { sharedMat: true };
  mats.spaceMetal.userData = { sharedMat: true };
  mats.spaceMetalDS.userData = { sharedMat: true };

  function crystalMat(hex) {
    if (!mats.crystals[hex]) {
      mats.crystals[hex] = new THREE.MeshStandardMaterial({
        color: hex, emissive: hex, emissiveIntensity: 0.78, roughness: 0.22, flatShading: true,
      });
      mats.crystals[hex].userData = { sharedMat: true };
    }
    return mats.crystals[hex];
  }

  // Harmonized sRGB palettes for Kenney flat-color GLBs (which ship with KHR_materials_unlit pastel values)
  const PAL = {
    nature: {
      leafsGreen: 0x3f8f3b, leafsDark: 0x2a6632, leafsFall: 0xd97426, grass: 0x48943c,
      woodBark: 0x6b4728, woodBarkDark: 0x4f341d, woodBirch: 0xdcd6cb, woodInner: 0xb98d5c,
      wood: 0x8b5e34, woodDark: 0x614023, dirt: 0x7c8086, stone: 0x9aa0a6, stoneDark: 0x6e737a,
      colorRed: 0xe63946, _defaultMat: 0x8d9298,
    },
    stone: {
      dirt: 0x7d8185, grass: 0x5f6469, _defaultMat: 0x92979c, stone: 0x9aa0a6, stoneDark: 0x63686e,
    },
    prop: {
      metal: 0xd5dbe3, metalDark: 0x59626e, metalRed: 0xd63c2c, dark: 0x262a30,
      wood: 0x8c5e34, woodDark: 0x5e3d20, woodBark: 0x6b4728, woodInner: 0xb98d5c,
      stone: 0x9da3aa, stoneDark: 0x6a7078, grass: 0x4a9640, dirt: 0x7a7e84, _defaultMat: 0x8c9299,
    },
    nasa: {
      metal: 0xeaf0f6, metalDark: 0x6c7584, metalRed: 0xd93826, dark: 0x242830,
      _defaultMat: 0x7ed4ff, skin: 0xe0b48f, rock: 0xdbe2ea, rockTrack: 0xe0b48f,
    },
    a51: {
      metal: 0xb8c0c8, metalDark: 0x4a5058, metalRed: 0x5b6446, dark: 0x22262b,
      _defaultMat: 0x7ed4ff, skin: 0xe0b48f,
    },
    moon: {
      rock: 0x86868c, rockTrack: 0x9e9ea6, rockDark: 0x505056, crystal: 0x9fd8ff,
      metal: 0xeaf0f6, metalDark: 0x6c7584, metalRed: 0xd93826, dark: 0x242830, _defaultMat: 0x7ed4ff,
    },
    mars: {
      rock: 0xa44e2b, rockTrack: 0xc06d44, rockDark: 0x642a12, crystal: 0xff5a3a,
      metal: 0xeaf0f6, metalDark: 0x6c7584, metalRed: 0xd93826, dark: 0x242830, _defaultMat: 0x7ed4ff,
    },
  };

  function getLoader() {
    if (loader) return loader;
    loader = new GLTFLoader();
    if (typeof MeshoptDecoder !== 'undefined' && MeshoptDecoder) {
      try { loader.setMeshoptDecoder(MeshoptDecoder); } catch (e) {}
    }
    return loader;
  }

  function ensureReady() {
    if (readyP) return readyP;
    if (typeof MeshoptDecoder !== 'undefined' && MeshoptDecoder && MeshoptDecoder.ready) {
      readyP = Promise.resolve(MeshoptDecoder.ready).catch(() => {});
    } else {
      readyP = Promise.resolve();
    }
    return readyP;
  }

  function loadUrl(url) {
    if (!url) return Promise.resolve(null);
    if (rawCache.has(url)) return rawCache.get(url);
    const p = ensureReady().then(() => new Promise((resolve) => {
      try {
        getLoader().load(url, (g) => resolve(g), undefined, () => resolve(null));
      } catch (e) { resolve(null); }
    }));
    rawCache.set(url, p);
    return p;
  }

  // Scratch vectors/matrices for geometry baking
  const _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _vc = new THREE.Vector3();
  const _na = new THREE.Vector3(), _nb = new THREE.Vector3(), _nc = new THREE.Vector3();
  const _ua = new THREE.Vector2(), _ub = new THREE.Vector2(), _uc = new THREE.Vector2();
  const _ab = new THREE.Vector3(), _ac = new THREE.Vector3(), _fn = new THREE.Vector3();
  const _nm = new THREE.Matrix3(), _col = new THREE.Color(), _m4 = new THREE.Matrix4();

  // Extract a single mesh primitive into a fresh non-indexed Float32 BufferGeometry.
  // Safely handles quantized & interleaved attributes produced by Meshopt/KHR_mesh_quantization
  // and flips triangle winding if mat4 has a negative determinant (mirrored parts).
  function extractGeo(src, mat4, opts) {
    const pos = src.attributes.position;
    if (!pos) return null;
    const nor = src.attributes.normal;
    const uv = src.attributes.uv;
    const idx = src.index;
    const count = idx ? idx.count : pos.count;
    if (count < 3) return null;
    const flip = mat4.determinant() < 0;
    const mode = opts.mode || 'color'; // 'color' | 'uv'
    const flat = !!opts.flat || !nor;
    const filter = opts.triFilter || null;
    if (!flat) _nm.getNormalMatrix(mat4);

    if (mode === 'color') {
      if (typeof opts.colorHex === 'number') _col.setHex(opts.colorHex);
      else if (opts.colorObj) _col.copy(opts.colorObj);
      else _col.setHex(0xffffff);
    }

    const outP = [], outN = [], outX = [];
    for (let i = 0; i + 2 < count; i += 3) {
      const ia = idx ? idx.getX(i) : i;
      const ib = idx ? idx.getX(flip ? i + 2 : i + 1) : (flip ? i + 2 : i + 1);
      const ic = idx ? idx.getX(flip ? i + 1 : i + 2) : (flip ? i + 1 : i + 2);
      _va.fromBufferAttribute(pos, ia).applyMatrix4(mat4);
      _vb.fromBufferAttribute(pos, ib).applyMatrix4(mat4);
      _vc.fromBufferAttribute(pos, ic).applyMatrix4(mat4);
      if (filter && !filter(_va, _vb, _vc)) continue;

      outP.push(_va.x, _va.y, _va.z, _vb.x, _vb.y, _vb.z, _vc.x, _vc.y, _vc.z);
      if (flat) {
        _ab.subVectors(_vb, _va); _ac.subVectors(_vc, _va); _fn.crossVectors(_ab, _ac);
        const l = _fn.length(); if (l > 1e-8) _fn.divideScalar(l); else _fn.set(0, 1, 0);
        outN.push(_fn.x, _fn.y, _fn.z, _fn.x, _fn.y, _fn.z, _fn.x, _fn.y, _fn.z);
      } else {
        _na.fromBufferAttribute(nor, ia).applyMatrix3(_nm).normalize();
        _nb.fromBufferAttribute(nor, ib).applyMatrix3(_nm).normalize();
        _nc.fromBufferAttribute(nor, ic).applyMatrix3(_nm).normalize();
        outN.push(_na.x, _na.y, _na.z, _nb.x, _nb.y, _nb.z, _nc.x, _nc.y, _nc.z);
      }
      if (mode === 'uv') {
        if (uv) {
          _ua.fromBufferAttribute(uv, ia); _ub.fromBufferAttribute(uv, ib); _uc.fromBufferAttribute(uv, ic);
          outX.push(_ua.x, _ua.y, _ub.x, _ub.y, _uc.x, _uc.y);
        } else {
          outX.push(0, 0, 0, 0, 0, 0);
        }
      } else {
        outX.push(_col.r, _col.g, _col.b, _col.r, _col.g, _col.b, _col.r, _col.g, _col.b);
      }
    }
    if (!outP.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(outP, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(outN, 3));
    g.setAttribute(mode === 'uv' ? 'uv' : 'color', new THREE.Float32BufferAttribute(outX, mode === 'uv' ? 2 : 3));
    return g;
  }

  function joinParts(list) {
    if (!list.length) return null;
    const g = list.length === 1 ? list[0] : mergeGeometries(list, false);
    if (list.length > 1) for (const p of list) p.dispose();
    if (!g) return null;
    g.computeBoundingBox();
    g.computeBoundingSphere();
    g.userData.sharedGeo = true;
    return g;
  }

  function normalizeGeo(g, centerXZ, groundY) {
    if (!g) return new THREE.Vector3(1, 1, 1);
    g.computeBoundingBox();
    const bb = g.boundingBox, sz = new THREE.Vector3(), ct = new THREE.Vector3();
    bb.getSize(sz); bb.getCenter(ct);
    const dx = centerXZ ? -ct.x : 0, dy = groundY ? -bb.min.y : 0, dz = centerXZ ? -ct.z : 0;
    if (dx || dy || dz) g.translate(dx, dy, dz);
    g.computeBoundingBox(); g.computeBoundingSphere();
    g.userData.sharedGeo = true;
    return sz;
  }

  // Generate a warm glowing-window emissiveMap once from the Kenney City Kit colormap texture
  function buildCityEmissive(tex) {
    try {
      const img = tex && tex.image;
      if (!img || !img.width || !img.height) return null;
      const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
      const ctx = c.getContext('2d'); if (!ctx || !ctx.getImageData) return null;
      ctx.drawImage(img, 0, 0, S, S);
      const id = ctx.getImageData(0, 0, S, S), d = id.data;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const i = (y * S + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
        // Restrict strictly to row 1 cols 4..5 of Kenney City Kit colormap (the two blue window glass swatches)
        if (y >= 32 && y < 64 && x >= 64 && x < 96 && (b - r) > 55 && b > 170) {
          if (g > 175) { d[i] = 255; d[i + 1] = 220; d[i + 2] = 135; }
          else { d[i] = 195; d[i + 1] = 145; d[i + 2] = 70; }
        } else {
          d[i] = d[i + 1] = d[i + 2] = 0;
        }
        d[i + 3] = 255;
      }
      ctx.putImageData(id, 0, 0);
      const et = new THREE.CanvasTexture(c);
      et.flipY = tex.flipY;
      et.colorSpace = THREE.SRGBColorSpace;
      et.needsUpdate = true;
      return et;
    } catch (e) { return null; }
  }

  // Attach the first loaded colormap texture to a shared material and dispose duplicate copies
  function adoptTex(sharedMat, srcMat, makeEmissive) {
    const tex = srcMat && srcMat.map;
    if (!tex) return;
    if (!sharedMat.map) {
      tex.colorSpace = THREE.SRGBColorSpace;
      if (!isTouch) tex.anisotropy = 4;
      sharedMat.map = tex;
      if (makeEmissive) {
        const em = buildCityEmissive(tex);
        if (em) { sharedMat.emissive.setHex(0xffffff); sharedMat.emissiveMap = em; sharedMat.emissiveIntensity = 0; }
      }
      sharedMat.needsUpdate = true;
    } else if (sharedMat.map !== tex) {
      tex.dispose();
    }
  }

  function disposeSceneGeos(root) {
    root.traverse((o) => {
      if (!o.isMesh) return;
      if (o.geometry && !o.geometry.userData.sharedGeo) o.geometry.dispose();
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) {
        if (m && !(m.userData && m.userData.sharedMat)) m.dispose();
      }
    });
  }

  function bakeTextured(root, sharedMat, opts) {
    opts = opts || {};
    root.updateMatrixWorld(true);
    const parts = [];
    const rotM = opts.rotY ? new THREE.Matrix4().makeRotationY(opts.rotY) : null;
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      adoptTex(sharedMat, m, !!opts.makeEmissive);
      const wm = rotM ? _m4.multiplyMatrices(rotM, o.matrixWorld) : o.matrixWorld;
      const g = extractGeo(o.geometry, wm, { mode: 'uv', flat: !!opts.flat, triFilter: opts.triFilter });
      if (g) parts.push(g);
    });
    const geo = joinParts(parts);
    const size = normalizeGeo(geo, opts.centerXZ !== false, opts.groundY !== false);
    if (opts.dispose !== false) disposeSceneGeos(root);
    return geo ? { geo, size } : null;
  }

  function bakeColored(root, palette, opts) {
    opts = opts || {};
    root.updateMatrixWorld(true);
    const parts = [];
    const rotM = opts.rotY ? new THREE.Matrix4().makeRotationY(opts.rotY) : null;
    const onlyMat = opts.onlyMat || null;
    const skipMat = opts.skipMat || null;
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      const nm = (m && m.name) || '';
      if (onlyMat && nm !== onlyMat) return;
      if (skipMat && nm === skipMat) return;
      const hex = palette && palette[nm] !== undefined ? palette[nm] : undefined;
      const wm = rotM ? _m4.multiplyMatrices(rotM, o.matrixWorld) : o.matrixWorld;
      const g = extractGeo(o.geometry, wm, {
        mode: 'color',
        flat: opts.flat !== false,
        colorHex: hex,
        colorObj: hex === undefined && m && m.color ? m.color : null,
        triFilter: opts.triFilter,
      });
      if (g) parts.push(g);
    });
    const geo = joinParts(parts);
    const size = normalizeGeo(geo, opts.centerXZ !== false, opts.groundY !== false);
    if (opts.dispose) disposeSceneGeos(root);
    return geo ? { geo, size } : null;
  }

  const WHEEL_NAMES = new Set(['wheel-front-left', 'wheel-front-right', 'wheel-back-left', 'wheel-back-right']);
  function wheelAncestor(obj) {
    let cur = obj;
    while (cur) {
      if (WHEEL_NAMES.has(cur.name)) return cur;
      cur = cur.parent;
    }
    return null;
  }

  function bakeVehicle(root, targetLen, lodCol, slimX) {
    root.updateMatrixWorld(true);
    const fullParts = [];
    const bodyParts = [];
    const wheelBuckets = new Map();
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      adoptTex(mats.veh, m, false);
      const wa = wheelAncestor(o);
      const g = extractGeo(o.geometry, o.matrixWorld, { mode: 'uv', flat: false });
      if (!g) return;
      if (wa) {
        if (!wheelBuckets.has(wa.name)) wheelBuckets.set(wa.name, { name: wa.name, list: [] });
        wheelBuckets.get(wa.name).list.push(g);
      } else {
        bodyParts.push(g);
      }
      const g2 = extractGeo(o.geometry, o.matrixWorld, { mode: 'uv', flat: false });
      if (g2) fullParts.push(g2);
    });

    const fullGeo = joinParts(fullParts);
    if (!fullGeo) { disposeSceneGeos(root); return null; }
    fullGeo.computeBoundingBox();
    const bb = fullGeo.boundingBox, sz = new THREE.Vector3(), ct = new THREE.Vector3();
    bb.getSize(sz); bb.getCenter(ct);
    const s = targetLen / Math.max(0.01, sz.z);
    const sx = s * (slimX || 0.9), sy = s * 0.96, szS = s;
    const xform = (g) => { g.translate(-ct.x, -bb.min.y, -ct.z); g.scale(sx, sy, szS); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.sharedGeo = true; };
    xform(fullGeo);

    const bodyGeo = joinParts(bodyParts);
    if (bodyGeo) xform(bodyGeo);

    const wheels = [];
    let wrSum = 0;
    for (const nm of ['wheel-front-left', 'wheel-front-right', 'wheel-back-left', 'wheel-back-right']) {
      const bk = wheelBuckets.get(nm);
      if (!bk) continue;
      const wg = joinParts(bk.list);
      if (!wg) continue;
      xform(wg);
      const wbb = wg.boundingBox, wct = new THREE.Vector3(), wsz = new THREE.Vector3();
      wbb.getCenter(wct); wbb.getSize(wsz);
      wg.translate(-wct.x, -wct.y, -wct.z);
      wg.computeBoundingBox(); wg.computeBoundingSphere();
      wg.userData.sharedGeo = true;
      const r = Math.max(0.18, wsz.y * 0.5);
      wrSum += r;
      wheels.push({ geo: wg, pos: wct, front: nm.includes('front'), r });
    }
    disposeSceneGeos(root);
    const outSz = new THREE.Vector3(); fullGeo.boundingBox.getSize(outSz);
    return { bodyGeo, fullGeo, wheels, size: outSz, wr: wheels.length ? wrSum / wheels.length : 0.38, lodCol };
  }

  // Merge multiple stacked baked segments vertically (used for multi-stage Kenney NASA rockets)
  function stackGeos(entries, targetH, overlap) {
    overlap = overlap || 0.02;
    const parts = [];
    let y = 0;
    for (const e of entries) {
      if (!e || !e.geo) continue;
      const g = e.geo.clone();
      g.translate(0, y, 0);
      parts.push(g);
      y += Math.max(0.05, e.size.y - overlap);
    }
    const geo = joinParts(parts);
    if (!geo) return null;
    const sz = normalizeGeo(geo, true, true);
    const s = targetH / Math.max(0.01, sz.y);
    geo.scale(s, s, s);
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    geo.userData.sharedGeo = true;
    return { geo, size: sz.multiplyScalar(s) };
  }

  // Clean low-poly merged park bench (neither npm package includes a bench GLB; 1 shared draw call)
  function makeBenchGeo() {
    const parts = [];
    const add = (w, h, d, x, y, z, hex) => {
      const b = new THREE.BoxGeometry(w, h, d);
      const m = new THREE.Matrix4().makeTranslation(x, y, z);
      parts.push(extractGeo(b, m, { mode: 'color', flat: true, colorHex: hex }));
      b.dispose();
    };
    // Wooden seat planks + backrest planks
    add(1.75, 0.06, 0.22, 0, 0.44, 0.1, 0x8d5b32);
    add(1.75, 0.06, 0.22, 0, 0.44, -0.14, 0x7c4e29);
    add(1.75, 0.06, 0.18, 0, 0.68, -0.25, 0x8d5b32);
    add(1.75, 0.06, 0.16, 0, 0.86, -0.26, 0x7c4e29);
    // Cast-iron legs & armrests
    for (const sx of [-0.72, 0.72]) {
      add(0.08, 0.44, 0.08, sx, 0.22, 0.18, 0x2d3238);
      add(0.08, 0.9, 0.08, sx, 0.45, -0.24, 0x2d3238);
      add(0.08, 0.06, 0.48, sx, 0.62, -0.02, 0x2d3238);
    }
    const geo = joinParts(parts);
    const size = normalizeGeo(geo, true, true);
    return { geo, size };
  }

  // Ultra-cheap 2-box wedge geometry for very distant vehicle LOD (12 quads = 24 tris)
  function makeCarLodGeo() {
    const parts = [];
    const b1 = new THREE.BoxGeometry(1.9, 0.68, 4.3);
    parts.push(extractGeo(b1, new THREE.Matrix4().makeTranslation(0, 0.62, 0), { mode: 'color', flat: true, colorHex: 0xffffff }));
    const b2 = new THREE.BoxGeometry(1.6, 0.56, 2.2);
    parts.push(extractGeo(b2, new THREE.Matrix4().makeTranslation(0, 1.24, -0.2), { mode: 'color', flat: true, colorHex: 0xd0d8e0 }));
    b1.dispose(); b2.dispose();
    const geo = joinParts(parts);
    geo.userData.sharedGeo = true;
    return geo;
  }

  return {
    mats, PAL, baked, on, emit, loadUrl, bakeTextured, bakeColored, bakeVehicle,
    stackGeos, crystalMat, makeBenchGeo, makeCarLodGeo,
    url: (map, prefix, name) => (map ? map[prefix + name + '.glb'] : null),
  };
})();

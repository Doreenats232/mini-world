// ---------- GLB world integration: instanced city buildings (with enterable interior swap),
// instanced trees/street props/benches, resource nodes, 3-tier vehicle LOD/instancing,
// NASA multi-stage rocket & dishes, Area 51 hangar/radar/decor, and Moon/Mars planets ----------
const GLBW = (() => {
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0), _eul = new THREE.Euler(), _col = new THREE.Color();
  const _cityUrls = typeof URL_CITY !== 'undefined' ? URL_CITY : {};
  const _vehUrls = typeof URL_VEH !== 'undefined' ? URL_VEH : {};
  const _spaceUrls = typeof URL_SPACE !== 'undefined' ? URL_SPACE : {};

  // Deterministic hash helper (does not disturb the city's shared rnd() sequence)
  const hash = (a, b, c) => {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  function makeInst(geo, mat, cap, noShadow) {
    const im = new THREE.InstancedMesh(geo, mat, Math.max(1, cap));
    im.count = 0; im.visible = false; im.frustumCulled = false;
    im.userData.sharedGeo = true; im.userData.sharedMat = true;
    if (noShadow) im.userData.noShadow = true;
    else { im.castShadow = GQ.cur !== 'low'; im.receiveShadow = true; }
    scene.add(im);
    return im;
  }

  function ensureCap(pool, key, geo, mat, need, noShadow) {
    let im = pool[key];
    if (im && im.instanceMatrix.count >= need) return im;
    const cap = Math.max(im ? im.instanceMatrix.count * 2 : 32, need + 16);
    if (im) { scene.remove(im); im.dispose(); }
    im = makeInst(geo, mat, cap, noShadow);
    pool[key] = im;
    return im;
  }

  /* ================================================================
   *  1. CITY BUILDINGS (11 GLB variants, 1 shared material/texture)
   *     Shopfronts face -Z on all models except building_e (+Z).
   *     When the player approaches/opens a door or steps inside a
   *     building, its GLB instance is omitted and b.shell + interior
   *     are revealed cleanly so doors, stairs & interiors work.
   * ================================================================ */
  const BLD_DEFS = [
    ['building_a', Math.PI], ['building_b', Math.PI], ['building_c', Math.PI], ['building_d', Math.PI],
    ['building_e', 0],       ['building_f', Math.PI], ['building_g', Math.PI], ['building_h', Math.PI],
    ['skyscraper_a', Math.PI], ['skyscraper_b', Math.PI], ['skyscraper_c', Math.PI],
  ];
  const KEEP_SHELL = new Set(['mall', 'prison', 'nasa']);
  const bldInst = {};
  const bldBuckets = {};
  let bldDirty = true, lastBX = 1e9, lastBZ = 1e9, lastPl = -1, lastQ = '';

  function pickBuildingKey(b) {
    if (KEEP_SHELL.has(b.purpose)) return null;
    const r = hash(b.id, Math.round(b.x), Math.round(b.z));
    const pick = (arr) => arr[Math.floor(r * arr.length) % arr.length];
    if (b.purpose === 'company' || b.h >= 27) {
      if (b.h >= 39) return pick(['skyscraper_b', 'skyscraper_c']);
      return pick(['skyscraper_a', 'skyscraper_b', 'skyscraper_c']);
    }
    if (b.purpose === 'school' || b.purpose === 'university') return pick(['building_e', 'building_d', 'building_f', 'building_h']);
    if (b.purpose === 'police' || b.purpose === 'bank') return pick(['building_e', 'building_d', 'building_a', 'building_b']);
    if (b.h >= 16) return pick(['building_f', 'building_g', 'skyscraper_a']);
    const ew = b.ry === 0 || b.ry === Math.PI;
    const fw = ew ? b.w : b.d, dp = ew ? b.d : b.w;
    if (fw / dp > 1.25 && b.h < 13) return 'building_e';
    if (b.h < 8.5) return pick(['building_c', 'building_d', 'building_e', 'building_a', 'building_h']);
    return pick(['building_a', 'building_b', 'building_d', 'building_f', 'building_g', 'building_h']);
  }

  function initBuildingMeta() {
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      b.glbKey = pickBuildingKey(b);
      b._open = false;
      const ew = b.ry === 0 || b.ry === Math.PI;
      const half = ew ? b.d / 2 : b.w / 2;
      b._fw = ew ? b.w : b.d;
      b._dp = ew ? b.d : b.w;
      b._dx = b.x + Math.round(Math.sin(b.ry)) * half;
      b._dz = b.z + Math.round(Math.cos(b.ry)) * half;
      // Subtle realistic tint per district so repeated buildings feel alive
      const t = hash(b.id, 17, 31);
      const t2 = hash(b.id, 53, 97);
      if (b.slum) b._tint = new THREE.Color().setHSL(0.08 + t * 0.05, 0.14, 0.72 + t2 * 0.14);
      else if (b.rich) b._tint = new THREE.Color().setHSL(0.11 + t * 0.04, 0.08, 0.90 + t2 * 0.12);
      else if (b.glbKey && b.glbKey.startsWith('sky')) b._tint = new THREE.Color().setHSL(0.58 + t * 0.05, 0.1, 0.84 + t2 * 0.14);
      else b._tint = new THREE.Color().setHSL(0.06 + t * 0.1, 0.09, 0.82 + t2 * 0.18);
      if (b.glbKey && b.sign) {
        // Keep institution signs proud of the GLB facade so they never z-fight
        b.sign.position.set(b.x + Math.sin(b.ry) * (half + 0.42), CDH + 1.6, b.z + Math.cos(b.ry) * (half + 0.42));
      }
    }
  }

  function wantsInterior(b) {
    if (!b.glbKey || !GLB.baked.bld[b.glbKey]) return true;
    if (!b.int) return false;
    // Keep the real 3D building while you walk up to it. Only swap to the walk-in shell
    // when you are really entering: inside the footprint, camera inside, or standing at the door.
    const hw = b.w * 0.5 - 0.25, hd = b.d * 0.5 - 0.25;
    if (Math.abs(P.pos.x - b.x) < hw && Math.abs(P.pos.z - b.z) < hd) return true;
    if (Math.abs(cam.position.x - b.x) < b.w * 0.5 - 0.1 && Math.abs(cam.position.z - b.z) < b.d * 0.5 - 0.1) return true;
    if (!inCar && P.pos.y < 5 && Math.abs(P.pos.x - b._dx) < 2.0 && Math.abs(P.pos.z - b._dz) < 2.0) return true;
    return false;
  }

  function syncInteriorVis(b) {
    if (!b.int || !b.glbKey || !GLB.baked.bld[b.glbKey]) return;
    const vis = !!b._open;
    const gs = b.int.groups;
    for (let i = 0; i < gs.length; i++) gs[i].visible = vis;
    if (b.int.door && b.int.door.grp) b.int.door.grp.visible = vis;
    const cr = b.int.crowd;
    if (cr) for (let i = 0; i < cr.length; i++) if (cr[i] && cr[i].g) cr[i].g.visible = vis && !cr[i].hidden;
  }

  function checkNearDoors() {
    let changed = false;
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (!b.int || !b.glbKey) continue;
      if (!GLB.baked.bld[b.glbKey]) continue;
      const w = wantsInterior(b);
      if (w !== b._open) {
        b._open = w;
        if (b.shell) {
          b.shell.visible = w;
          b.shell.userData._glbHid = w ? 0 : 1;
          if (w) b.shell.userData._cul = 0;
        }
        syncInteriorVis(b);
        changed = true;
      }
    }
    if (changed) bldDirty = true;
  }

  function rebuildBuildings(force) {
    const cx = cam.position.x, cz = cam.position.z;
    const onPl = PL.on ? 1 : 0;
    const q = GQ.cur;
    if (!force && !bldDirty && onPl === lastPl && q === lastQ && Math.hypot(cx - lastBX, cz - lastBZ) < 12) return;
    bldDirty = false; lastBX = cx; lastBZ = cz; lastPl = onPl; lastQ = q;

    const bLim = q === 'low' ? 175 : q === 'med' ? 210 : 255;
    if (!onPl && scene.fog) { scene.fog.far = q === 'low' ? 195 : 260; scene.fog.near = q === 'low' ? 50 : 60; }
    for (const [k] of BLD_DEFS) bldBuckets[k] = [];

    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const k = b.glbKey;
      const data = k ? GLB.baked.bld[k] : null;
      if (!data) continue;
      const w = wantsInterior(b);
      if (w !== b._open) { b._open = w; syncInteriorVis(b); }
      if (b.shell) {
        if (w) {
          if (b.shell.userData._glbHid) { b.shell.userData._glbHid = 0; b.shell.visible = true; b.shell.userData._cul = 0; }
        } else {
          b.shell.visible = false; b.shell.userData._glbHid = 1;
        }
      }
      if (w || onPl) continue;
      const dx = b.x - cx, dz = b.z - cz;
      if (dx * dx + dz * dz <= bLim * bLim) bldBuckets[k].push(b);
    }

    for (const [k] of BLD_DEFS) {
      const data = GLB.baked.bld[k];
      if (!data) continue;
      const list = bldBuckets[k];
      const im = ensureCap(bldInst, k, data.geo, GLB.mats.city, Math.max(1, list.length), false);
      const sx0 = 1 / Math.max(0.05, data.size.x);
      const sy0 = 1 / Math.max(0.05, data.size.y);
      const sz0 = 1 / Math.max(0.05, data.size.z);
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        _p.set(b.x, 0, b.z);
        _q.setFromAxisAngle(_up, b.ry);
        _s.set(b._fw * sx0, b.h * sy0, b._dp * sz0);
        _m4.compose(_p, _q, _s);
        im.setMatrixAt(i, _m4);
        im.setColorAt(i, b._tint);
      }
      im.count = list.length;
      im.visible = !onPl && list.length > 0;
      im.castShadow = q !== 'low';
      if (list.length > 0) {
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
      }
    }
  }

  /* ================================================================
   *  2. TREES, STREET PROPS & BENCHES (compacted InstancedMeshes)
   * ================================================================ */
  const TREE_KEYS = ['tree_oak', 'tree_pine', 'tree_pine_tall', 'tree_autumn', 'tree_dark', 'tree_fat', 'tree_palm'];
  const PROP_KEYS = [
    ['bush', 'nature'], ['bush_large', 'nature'], ['flower_red', 'nature'], ['cactus', 'nature'],
    ['rock_small', 'stone'], ['rock_large', 'stone'], ['rock_tall', 'stone'],
    ['barrel', 'prop'], ['barrels', 'prop'], ['fence', 'prop'], ['stump', 'nature'],
    ['log', 'nature'], ['generator', 'prop'],
  ];
  const propItems = {}; // key -> [{x, z, ry, s, tint}]
  const propInst = {};
  let propsDirty = true, lastPX = 1e9, lastPZ = 1e9, lastPlP = -1, lastQP = '';

  function spotFree(x, z, pad) {
    if (onRoad(x, z, ROAD_H + pad * 0.5)) return false;
    if (typeof SHOP !== 'undefined' && Math.hypot(x - SHOP.x, z - SHOP.z) < 5 + pad) return false;
    if (typeof nodes !== 'undefined') for (let i = 0; i < nodes.length; i++) if (Math.hypot(x - nodes[i].pos.x, z - nodes[i].pos.z) < 3.6 + pad) return false;
    for (let i = 0; i < cityFoot.length; i++) {
      const b = cityFoot[i];
      if (x > b.min.x - pad && x < b.max.x + pad && z > b.min.z - pad && z < b.max.z + pad) return false;
    }
    return true;
  }

  function planStreetProps() {
    // 2a. Street trees — reuse exact coordinates planned in 03c-streetscape.js
    const tSpots = typeof streetTreeSpots !== 'undefined' ? streetTreeSpots : [];
    for (let i = 0; i < tSpots.length; i++) {
      const [x, z, sc, t] = tSpots[i];
      const r = hash(Math.round(x * 10), Math.round(z * 10), i);
      let key;
      if (inRich(x, z)) key = ['tree_oak', 'tree_palm', 'tree_autumn', 'tree_pine_tall', 'tree_fat'][Math.floor(r * 5)];
      else if (inSlum(x, z)) key = ['tree_dark', 'tree_pine', 'tree_fat', 'tree_oak'][Math.floor(r * 4)];
      else key = ['tree_oak', 'tree_pine', 'tree_autumn', 'tree_fat', 'tree_pine_tall'][Math.floor(r * 5)];
      const tint = new THREE.Color().setHSL(0, 0, 0.88 + t * 0.22);
      if (!propItems[key]) propItems[key] = [];
      // Target real-world height ~5.2..8.5m (scaled by sc)
      const baseH = key === 'tree_palm' ? 7.2 : key === 'tree_pine_tall' ? 8.2 : key === 'tree_fat' ? 5.4 : 6.2;
      propItems[key].push({ x, z, ry: t * Math.PI * 2, targetH: baseH * sc, c: tint, isTree: true });

      // Add a small bush or flower cluster beside ~45% of street trees
      if (r < 0.48) {
        const ang = r * 19.3, bx = x + Math.cos(ang) * 2.1, bz = z + Math.sin(ang) * 2.1;
        if (spotFree(bx, bz, 0.8)) {
          const pk = inSlum(x, z) ? (r < 0.2 ? 'rock_small' : 'stump')
            : r < 0.2 ? 'bush' : r < 0.36 ? 'bush_large' : 'flower_red';
          const ph = pk === 'flower_red' ? 0.65 : pk === 'bush_large' ? 1.35 : pk === 'bush' ? 0.95 : 0.7;
          propItems[pk] = propItems[pk] || [];
          propItems[pk].push({ x: bx, z: bz, ry: ang, targetH: ph * (0.85 + t * 0.35), c: tint });
        }
      }
    }

    // 2b. Urban street props tucked along free block edges (barrels, crates, generators, fences, logs)
    for (let i = -12; i <= 11; i++) for (let j = -12; j <= 11; j++) {
      const r = hash(i + 40, j + 90, 7);
      const bx0 = i * 50, bz0 = j * 50;
      // Pick 2 candidate curb-adjacent yard spots per block
      const slots = [[-16.2, -5.5], [16.2, 5.5], [5.5, -16.2], [-5.5, 16.2]];
      for (let s = 0; s < 2; s++) {
        const [dx, dz] = slots[(Math.floor(r * 4) + s * 2) % 4];
        const x = bx0 + dx, z = bz0 + dz;
        const r2 = hash(i * 7 + s, j * 13, 21);
        if (r2 > 0.52 || !spotFree(x, z, 1.4)) continue;
        let pk, th;
        if (inSlum(x, z)) {
          pk = ['barrel', 'barrels', 'log', 'fence', 'rock_small', 'stump'][Math.floor(r2 * 11) % 6];
          th = pk === 'barrel' ? 1.05 : pk === 'barrels' ? 1.25 : pk === 'crate' ? 1.05 : pk === 'fence' ? 1.25 : 0.85;
        } else if (inRich(x, z)) {
          pk = ['bush_large', 'flower_red', 'bush', 'fence'][Math.floor(r2 * 9) % 4];
          th = pk === 'flower_red' ? 0.7 : pk === 'fence' ? 1.15 : 1.3;
        } else {
          pk = ['barrels', 'bush', 'flower_red', 'generator', 'barrel', 'bush_large'][Math.floor(r2 * 13) % 6];
          th = pk === 'generator' ? 1.45 : pk === 'barrels' ? 1.15 : pk === 'barrel' ? 1.0 : pk === 'crate' ? 1.0 : pk === 'flower_red' ? 0.65 : 1.1;
        }
        const ry = Math.abs(dx) > Math.abs(dz) ? Math.PI / 2 : 0;
        propItems[pk] = propItems[pk] || [];
        propItems[pk].push({ x, z, ry, targetH: th, c: new THREE.Color(0xffffff) });
      }
    }

    // 2c. Instanced park benches along sidewalks (inner edge facing the road)
    propItems.bench = [];
    for (let a = -12; a <= 10; a++) {
      const L = 25 + 50 * a;
      for (let k = -12; k < 10; k++) {
        if (((a + k) & 1) !== 0) continue;
        const mid = 25 + 50 * k + 25;
        const sd = ((a * 3 + k) & 1) ? 1 : -1;
        const off = sd * (ROAD_H + 0.15);
        // X-running road bench
        if (spotFree(mid, L + off, 0.9)) {
          propItems.bench.push({ x: mid, z: L + off, ry: sd > 0 ? Math.PI : 0, targetH: 0.95, c: new THREE.Color(0xffffff) });
        }
        // Z-running road bench
        if (spotFree(L - off, mid, 0.9)) {
          propItems.bench.push({ x: L - off, z: mid, ry: sd > 0 ? Math.PI / 2 : -Math.PI / 2, targetH: 0.95, c: new THREE.Color(0xffffff) });
        }
      }
    }
    // Bake procedural bench immediately so it renders right away
    GLB.baked.prop.bench = { ...GLB.makeBenchGeo(), mat: GLB.mats.vcFlat };

    // 2d. Desert cacti around Area 51 (outside fence)
    for (let i = 0; i < 42; i++) {
      const r1 = hash(i, 71, 3), r2 = hash(i, 19, 88);
      const ang = r1 * Math.PI * 2, rad = 66 + r2 * 45;
      const x = AX + Math.cos(ang) * rad, z = AZ + Math.sin(ang) * rad * 0.85;
      if (Math.abs(x - AX) < 10 && z > AZ) continue; // keep approach road clear
      propItems.cactus = propItems.cactus || [];
      propItems.cactus.push({ x, z, ry: r2 * 6.28, targetH: 1.8 + r1 * 2.2, c: new THREE.Color(0xffffff) });
    }
  }

  function rebuildProps(force) {
    const cx = cam.position.x, cz = cam.position.z;
    const onPl = PL.on ? 1 : 0;
    const q = GQ.cur;
    if (!force && !propsDirty && onPl === lastPlP && q === lastQP && Math.hypot(cx - lastPX, cz - lastPZ) < 10) return;
    propsDirty = false; lastPX = cx; lastPZ = cz; lastPlP = onPl; lastQP = q;

    const tLim = q === 'low' ? 115 : q === 'med' ? 175 : 225;
    const pLim = q === 'low' ? 72 : q === 'med' ? 105 : 135;

    let anyTreeLoaded = false;
    for (const k of Object.keys(propItems)) {
      const data = GLB.baked.prop[k];
      if (!data || !data.geo) continue;
      const isTree = k.startsWith('tree_');
      if (isTree) anyTreeLoaded = true;
      const lim = isTree ? tLim : pLim;
      const lim2 = lim * lim;
      const list = propItems[k];
      const vis = [];
      if (!onPl) {
        for (let i = 0; i < list.length; i++) {
          const it = list[i];
          const dx = it.x - cx, dz = it.z - cz;
          if (dx * dx + dz * dz <= lim2) vis.push(it);
        }
      }
      const im = ensureCap(propInst, k, data.geo, data.mat || GLB.mats.vcFlat, Math.max(1, vis.length), !isTree);
      const invH = 1 / Math.max(0.05, data.size.y);
      for (let i = 0; i < vis.length; i++) {
        const it = vis[i];
        const s = (it.targetH || data.size.y) * invH;
        _p.set(it.x, 0, it.z);
        _q.setFromAxisAngle(_up, it.ry || 0);
        _s.set(s, s, s);
        _m4.compose(_p, _q, _s);
        im.setMatrixAt(i, _m4);
        im.setColorAt(i, it.c);
      }
      im.count = vis.length;
      im.visible = !onPl && vis.length > 0;
      if (isTree) im.castShadow = q !== 'low';
      if (vis.length > 0) {
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
      }
    }
    if (anyTreeLoaded && typeof streetTreeOld !== 'undefined' && streetTreeOld) {
      streetTreeOld.visible = false; streetTreeOld.userData.noShadow = true;
    }
    // Compact the 2,400 street lamps to only those inside fog radius (huge mobile GPU savings & hides them on planets)
    if (typeof lampPos !== 'undefined' && typeof lampI !== 'undefined' && typeof headI !== 'undefined') {
      const lLim = q === 'low' ? 155 : q === 'med' ? 205 : 245, lLim2 = lLim * lLim;
      let ln = 0;
      if (!onPl) {
        for (let i = 0; i < lampPos.length; i++) {
          const [lx, lz, ax] = lampPos[i];
          const dx = lx - cx, dz = lz - cz;
          if (dx * dx + dz * dz > lLim2) continue;
          const L = ax === 0 ? 25 + 50 * Math.round((lz - 25) / 50) : 25 + 50 * Math.round((lx - 25) / 50);
          const toRoad = ax === 0 ? Math.sign(L - lz) : Math.sign(L - lx);
          const rot = ax === 0 ? toRoad * Math.PI / 2 : (toRoad > 0 ? Math.PI : 0);
          _q.setFromAxisAngle(_up, rot); _p.set(lx, 0, lz); _s.set(1, 1, 1); _m4.compose(_p, _q, _s);
          lampI.setMatrixAt(ln, _m4); headI.setMatrixAt(ln, _m4);
          if (typeof poolI !== 'undefined') {
            _p.set(lx + (ax === 0 ? 0 : toRoad * 0.85), 0.075, lz + (ax === 0 ? toRoad * 0.85 : 0));
            _q.identity(); _m4.compose(_p, _q, _s); poolI.setMatrixAt(ln, _m4);
          }
          ln++;
        }
      }
      lampI.count = headI.count = ln;
      lampI.visible = headI.visible = !onPl && ln > 0;
      if (ln > 0) { lampI.instanceMatrix.needsUpdate = true; headI.instanceMatrix.needsUpdate = true; }
      if (typeof poolI !== 'undefined') {
        poolI.count = ln;
        if (onPl || ln === 0) poolI.visible = false;
        else poolI.instanceMatrix.needsUpdate = true;
      }
    }
  }

  /* ================================================================
   *  3. RESOURCE NODES (wood -> GLB tree, stone -> GLB rock cluster)
   * ================================================================ */
  function upgradeResourceNodes() {
    if (typeof nodes === 'undefined') return;
    for (let i = 0; i < nodes.length; i++) {
      const nd = nodes[i];
      if (nd._glb) continue;
      if (nd.type === 'wood') {
        const k = i % 2 === 0 ? 'tree_pine' : 'tree_oak';
        const d = GLB.baked.prop[k]; if (!d) continue;
        nd.mesh.traverse(m => { if (m.isMesh && m.geometry && !m.userData.sharedGeo) m.geometry.dispose(); });
        nd.mesh.clear();
        const m = new THREE.Mesh(d.geo, GLB.mats.vcFlat);
        m.scale.setScalar(7.6 / Math.max(0.05, d.size.y));
        m.userData.sharedGeo = true; m.userData.sharedMat = true;
        nd.mesh.add(m); nd._glb = true;
      } else if (nd.type === 'stone') {
        const d1 = GLB.baked.prop.rock_tall || GLB.baked.prop.rock_large;
        const d2 = GLB.baked.prop.rock_large;
        if (!d1 || !d2) continue;
        nd.mesh.traverse(m => { if (m.isMesh && m.geometry && !m.userData.sharedGeo) m.geometry.dispose(); });
        nd.mesh.clear();
        const m1 = new THREE.Mesh(d1.geo, GLB.mats.vcFlat);
        m1.scale.setScalar(2.4 / Math.max(0.05, d1.size.y));
        m1.userData.sharedGeo = true; m1.userData.sharedMat = true;
        const m2 = new THREE.Mesh(d2.geo, GLB.mats.vcFlat);
        m2.scale.setScalar(1.3 / Math.max(0.05, d2.size.y));
        m2.position.set(1.35, 0, 0.55); m2.rotation.y = 1.1;
        m2.userData.sharedGeo = true; m2.userData.sharedMat = true;
        nd.mesh.add(m1, m2); nd._glb = true;
      }
      // 'sand' stays the golden mound (no matching GLB in the packs)
    }
  }

  /* ================================================================
   *  4. VEHICLES: RETROACTIVE UPGRADE + 3-TIER LOD & INSTANCING
   *     - Nearest N (6 desktop / 4 mobile), inCar, & damaged: full
   *       articulated GLB (1 body + 4 spinning/steering wheels).
   *     - Mid-distance (48..110m): InstancedMesh per vehicle type
   *       sharing fullGeo + GLB.mats.veh.
   *     - Far (110..190m): single 24-tri wedge InstancedMesh LOD.
   * ================================================================ */
  const vehInst = {};
  const vehBuckets = {};
  const vehLodInst = makeInst(GLB.makeCarLodGeo(), GLB.mats.vcFlat, 48, true);

  function upgradeCar(c) {
    if (!c || c.bike || c.dead || c._glb) return;
    if (c.type === 'sport' && FERRARI) return; // keep Ferrari for sport when loaded
    const key = c.type === 'sport' ? 'race' : c.type;
    const d = GLB.baked.veh[key];
    if (!d || !d.bodyGeo) return;

    // Detach police siren bar before clearing mesh children
    const bars = c.barMeshes || [];
    for (const bm of bars) bm.removeFromParent();

    c.mesh.traverse((m) => {
      if (m.isMesh && m.geometry && !m.userData.sharedGeo) m.geometry.dispose();
    });
    c.mesh.clear();

    const body = new THREE.Group();
    body.userData.car = c;
    const bm = new THREE.Mesh(d.bodyGeo, GLB.mats.veh);
    bm.userData.role = 'paint'; bm.userData.sharedGeo = true; bm.userData.sharedMat = true; bm.userData.car = c;
    body.add(bm);
    c.mesh.add(body);

    const wheels = [];
    for (let i = 0; i < d.wheels.length; i++) {
      const wd = d.wheels[i];
      const pivot = new THREE.Group(), spin = new THREE.Group();
      const wm = new THREE.Mesh(wd.geo, GLB.mats.veh);
      wm.userData.sharedGeo = true; wm.userData.sharedMat = true;
      pivot.position.copy(wd.pos);
      spin.add(wm); pivot.add(spin); c.mesh.add(pivot);
      const w = { pivot, spin, front: wd.front };
      pivot.userData.wheelOf = { c, w };
      wheels.push(w);
    }

    const L = d.size.z, W = d.size.x;
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 6).rotateX(-Math.PI / 2).translate(0, 0.05, L / 2 + 3.2), CARBEAM);
    const shad = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.5, L + 0.5).rotateX(-Math.PI / 2).translate(0, 0.045, 0), CARSHADOW);
    beam.userData.noShadow = true; shad.userData.noShadow = true;
    c.mesh.add(beam, shad);

    // Re-attach police flashing lightbar flush above the GLB roof
    if (bars.length === 2) {
      bars[0].position.set(-0.3, d.size.y + 0.04, -0.05);
      bars[1].position.set(0.3, d.size.y + 0.04, -0.05);
      body.add(bars[0], bars[1]);
    }

    c.body = body; c.wheels = wheels; c.wr = d.wr;
    c.hood = null; c.trunk = null; c.doors = [];
    c.paint = [bm]; c.glass = [];
    c._glb = key; c._glbH = d.size.y;
  }

  function upgradeAllCars() {
    for (let i = 0; i < cars.length; i++) upgradeCar(cars[i]);
  }

  const _cand = [];
  function updateVehicleLod() {
    const onPl = PL.on ? 1 : 0;
    const cx = cam.position.x, cz = cam.position.z;
    const nearMax = isTouch || GQ.cur === 'low' ? 4 : 5;
    const nearD2 = (isTouch ? 40 : 50) ** 2;
    const midD2 = (isTouch ? 85 : 115) ** 2;
    const farD2 = (isTouch ? 150 : 210) ** 2;

    for (const k in vehBuckets) vehBuckets[k].length = 0;
    _cand.length = 0;
    let lodN = 0;

    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      if (c.bike) { if (onPl) c.mesh.visible = false; continue; }
      if (onPl) {
        c.mesh.visible = false; c.mesh.userData._vehLod = 3; c._lod = 3;
        continue;
      }
      const dx = c.pos.x - cx, dz = c.pos.z - cz, d2 = dx * dx + dz * dz;
      const mustFull = c === inCar || c.dead || c.hp < 100 || c.flats > 0 || (c.police && c.police.mis && d2 < midD2);
      if (mustFull) {
        if (c._lod) { c.mesh.visible = true; c.mesh.userData._vehLod = 0; c._lod = 0; }
      } else if (d2 <= farD2) {
        _cand.push({ c, d2 });
      } else {
        c.mesh.visible = false; c.mesh.userData._vehLod = 3; c._lod = 3;
      }
    }

    _cand.sort((a, b) => a.d2 - b.d2);
    let fullUsed = 0;
    for (let i = 0; i < _cand.length; i++) {
      const { c, d2 } = _cand[i];
      const key = c._glb || (c.type === 'sport' ? 'race' : c.type);
      const data = GLB.baked.veh[key];
      if (fullUsed < nearMax && d2 <= nearD2) {
        fullUsed++;
        if (c._lod) { c.mesh.visible = true; c.mesh.userData._vehLod = 0; c._lod = 0; }
      } else if (d2 <= midD2 && data && data.fullGeo) {
        c.mesh.visible = false; c.mesh.userData._vehLod = 1; c._lod = 1;
        if (!vehBuckets[key]) vehBuckets[key] = [];
        vehBuckets[key].push(c);
      } else if (d2 > midD2 || (data && data.fullGeo)) {
        c.mesh.visible = false; c.mesh.userData._vehLod = 2; c._lod = 2;
        if (lodN < vehLodInst.instanceMatrix.count) {
          _p.set(c.pos.x, c.pos.y, c.pos.z);
          _q.setFromAxisAngle(_up, c.h);
          const sp = VEH_SPECS[key] || VEH_SPECS.sedan;
          _s.set(sp.len / 4.3, sp.len / 4.3, sp.len / 4.3);
          _m4.compose(_p, _q, _s);
          vehLodInst.setMatrixAt(lodN, _m4);
          _col.setHex(sp.col || 0x8899aa);
          vehLodInst.setColorAt(lodN, _col);
          lodN++;
        }
      } else {
        // Fallback primitive car before GLB loads
        if (c._lod) { c.mesh.visible = true; c.mesh.userData._vehLod = 0; c._lod = 0; }
      }
    }

    for (const k in vehInst) {
      const list = vehBuckets[k];
      if (!list || !list.length) { vehInst[k].count = 0; vehInst[k].visible = false; }
    }
    for (const k in vehBuckets) {
      const list = vehBuckets[k];
      if (!list.length) continue;
      const data = GLB.baked.veh[k];
      if (!data || !data.fullGeo) continue;
      const im = ensureCap(vehInst, k, data.fullGeo, GLB.mats.veh, list.length, true);
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        _p.set(c.pos.x, c.pos.y, c.pos.z);
        _q.setFromAxisAngle(_up, c.h);
        _s.set(1, 1, 1);
        _m4.compose(_p, _q, _s);
        im.setMatrixAt(i, _m4);
      }
      im.count = list.length;
      im.visible = !onPl;
      im.instanceMatrix.needsUpdate = true;
    }

    vehLodInst.count = lodN;
    vehLodInst.visible = !onPl && lodN > 0;
    if (lodN > 0) {
      vehLodInst.instanceMatrix.needsUpdate = true;
      if (vehLodInst.instanceColor) vehLodInst.instanceColor.needsUpdate = true;
    }
  }

  /* ================================================================
   *  5. SPACE ASSETS: NASA ROCKET, AREA 51 HANGAR/RADAR, PLANETS
   * ================================================================ */
  const spinDishes = [];
  let nasaUpgraded = false, a51Upgraded = false;
  const pendingNasaInner = [];
  const pendingPlanets = [];

  function mkSpaceMesh(geo, mat, noShadow) {
    const m = new THREE.Mesh(geo, mat || GLB.mats.spaceMetal);
    m.userData.sharedGeo = true; m.userData.sharedMat = true;
    if (noShadow) m.userData.noShadow = true;
    return m;
  }

  function buildSpaceDerived() {
    const R = GLB.baked.raw;
    if (R.rocket_baseA && R.rocket_sidesA && R.rocket_sidesB && R.rocket_fuelB && R.rocket_topB && !GLB.baked.space.rocketTall) {
      const segs = [
        GLB.bakeColored(R.rocket_baseA, GLB.PAL.nasa),
        GLB.bakeColored(R.rocket_sidesA, GLB.PAL.nasa),
        GLB.bakeColored(R.rocket_sidesB, GLB.PAL.nasa),
        GLB.bakeColored(R.rocket_fuelB, GLB.PAL.nasa),
        GLB.bakeColored(R.rocket_topB, GLB.PAL.nasa),
      ];
      GLB.baked.space.rocketTall = GLB.stackGeos(segs, 15.6, 0.03);
      GLB.baked.space.rocketBay = GLB.stackGeos(segs, 6.4, 0.03);
      segs.forEach(s => s && s.geo.dispose());
    }
    if (R.rocket_baseB && R.rocket_sidesA && R.rocket_fuelA && R.rocket_topB && !GLB.baked.space.rocketLander) {
      const segs = [
        GLB.bakeColored(R.rocket_baseB, GLB.PAL.nasa),
        GLB.bakeColored(R.rocket_sidesA, GLB.PAL.nasa),
        GLB.bakeColored(R.rocket_fuelA, GLB.PAL.nasa),
        GLB.bakeColored(R.rocket_topB, GLB.PAL.nasa),
      ];
      GLB.baked.space.rocketLander = GLB.stackGeos(segs, 10.4, 0.03);
      segs.forEach(s => s && s.geo.dispose());
    }
    // Area 51 Hangar 18: strip recessed +Z door leaf (z 2.75..2.96, |x-2|<0.74, y<0.80) so it stays enterable
    if (R.hangar_largeA && !GLB.baked.space.hangarOpen) {
      const doorCut = (a, b, c) => {
        const cx = (a.x + b.x + c.x) / 3, cy = (a.y + b.y + c.y) / 3, cz = (a.z + b.z + c.z) / 3;
        return !(cz > 2.75 && cz < 2.96 && Math.abs(cx - 2.0) < 0.74 && cy < 0.80);
      };
      GLB.baked.space.hangarOpen = GLB.bakeColored(R.hangar_largeA, GLB.PAL.a51, { triFilter: doorCut });
    }
    const bakePal = (outKey, rawKey, pal, opts) => {
      if (R[rawKey] && !GLB.baked.space[outKey]) GLB.baked.space[outKey] = GLB.bakeColored(R[rawKey], pal, opts);
    };
    bakePal('hangarSmall', 'hangar_smallA', GLB.PAL.a51);
    bakePal('hangarRound', 'hangar_roundA', GLB.PAL.a51);
    bakePal('dishLargeA51', 'satelliteDish_large', GLB.PAL.a51);
    bakePal('dishDetA51', 'satelliteDish_detailed', GLB.PAL.a51);
    bakePal('dishLargeNasa', 'satelliteDish_large', GLB.PAL.nasa);
    bakePal('dishDetNasa', 'satelliteDish_detailed', GLB.PAL.nasa);
    bakePal('gateA51', 'gate_complex', GLB.PAL.a51);
    bakePal('turretA51', 'turret_double', GLB.PAL.a51);
    bakePal('wirelessA51', 'machine_wireless', GLB.PAL.a51);
    bakePal('genLargeNasa', 'machine_generatorLarge', GLB.PAL.nasa);
    bakePal('roverNasa', 'rover', GLB.PAL.nasa);
    bakePal('astroNasa', 'astronautB', GLB.PAL.nasa, { rotY: Math.PI });
  }

  function fitH(m, data, h) { m.scale.setScalar(h / Math.max(0.05, data.size.y)); return m; }
  function fitBox(m, data, w, h, d) {
    m.scale.set(w / Math.max(0.05, data.size.x), h / Math.max(0.05, data.size.y), d / Math.max(0.05, data.size.z));
    return m;
  }

  function upgradeNasaRoof() {
    if (nasaUpgraded || !GLB.baked.space.rocketTall) return;
    const nb = institutions.find(b => b.purpose === 'nasa');
    if (!nb || !nb.rocketGrp) return;
    nasaUpgraded = true;
    const rk = nb.rocketGrp;
    rk.position.set(nb.x, nb.h, nb.z);
    rk.traverse(o => { if (o.isMesh && o.geometry && !o.userData.sharedGeo) o.geometry.dispose(); });
    rk.clear();
    rk.add(mkSpaceMesh(GLB.baked.space.rocketTall.geo, GLB.mats.spaceMetal, false));

    // Add rotating satellite dishes and generator on the NASA roof corners
    const S = GLB.baked.space;
    const ox = Math.max(3, nb.w / 2 - 2.6), oz = Math.max(3, nb.d / 2 - 2.6);
    if (S.dishLargeNasa) {
      const pv = new THREE.Group(); pv.position.set(-ox, 0, -oz);
      pv.add(fitH(mkSpaceMesh(S.dishLargeNasa.geo, GLB.mats.spaceMetal, true), S.dishLargeNasa, 4.4));
      rk.add(pv); spinDishes.push({ o: pv, sp: 0.28 });
    }
    if (S.dishDetNasa) {
      const pv = new THREE.Group(); pv.position.set(ox, 0, -oz);
      pv.add(fitH(mkSpaceMesh(S.dishDetNasa.geo, GLB.mats.spaceMetal, true), S.dishDetNasa, 3.0));
      rk.add(pv); spinDishes.push({ o: pv, sp: -0.38 });
    }
    if (S.genLargeNasa) {
      const gm = fitH(mkSpaceMesh(S.genLargeNasa.geo, GLB.mats.spaceMetal, true), S.genLargeNasa, 2.2);
      gm.position.set(-ox, 0, oz); rk.add(gm);
    }
  }

  function applyNasaInner(item) {
    if (item.done || !GLB.baked.space.rocketBay) return;
    if (!item.holder.parent) { item.done = true; return; }
    item.done = true;
    item.holder.traverse(o => { if (o.isMesh && o.geometry && !o.userData.sharedGeo) o.geometry.dispose(); });
    item.holder.clear();
    item.holder.add(mkSpaceMesh(GLB.baked.space.rocketBay.geo, GLB.mats.spaceMetal, true));
    if (GLB.baked.space.astroNasa && item.root && item.root.parent) {
      const a = fitH(mkSpaceMesh(GLB.baked.space.astroNasa.geo, GLB.mats.spaceMetal, true), GLB.baked.space.astroNasa, 1.75);
      a.position.set(-item.G.Wh + 1.6, 0.04, -item.G.Hh + 1.8);
      a.rotation.y = 0.6;
      item.root.add(a);
    }
  }

  function upgradeArea51() {
    if (a51Upgraded) return;
    const S = GLB.baked.space;
    if (!S.hangarOpen || !S.dishLargeA51 || !S.dishDetA51) return;
    a51Upgraded = true;

    // Hangar 18 shell (front door opened so player & UFO can pass freely)
    if (A51.hangarShell) A51.hangarShell.visible = false;
    const hg = fitBox(mkSpaceMesh(S.hangarOpen.geo, GLB.mats.spaceMetalDS, true), S.hangarOpen, HG.w + 1.2, HG.h + 1.0, HG.d + 0.8);
    hg.position.set(HG.x, 0, HG.z);
    a51Grp.add(hg);

    // Barracks -> hangar_smallA
    if (S.hangarSmall && A51.barracksShell) {
      A51.barracksShell.visible = false;
      const bk = fitBox(mkSpaceMesh(S.hangarSmall.geo, GLB.mats.spaceMetal, true), S.hangarSmall, 18.2, 5.2, 8.8);
      bk.position.set(40, 0, -38);
      a51Grp.add(bk);
    }

    // Fuel tank -> hangar_roundA
    if (S.hangarRound && A51.tankShell) {
      A51.tankShell.visible = false;
      const tk = fitBox(mkSpaceMesh(S.hangarRound.geo, GLB.mats.spaceMetal, true), S.hangarRound, 7.6, 5.4, 7.6);
      tk.position.set(44, 0, 24);
      a51Grp.add(tk);
    }

    // Main Area 51 radar dish
    if (A51.radarPole) A51.radarPole.visible = false;
    if (A51.radar) A51.radar.visible = false;
    const rPv = new THREE.Group(); rPv.position.set(-46, 0, -32);
    rPv.add(fitH(mkSpaceMesh(S.dishLargeA51.geo, GLB.mats.spaceMetal, true), S.dishLargeA51, 10.6));
    a51Grp.add(rPv); A51.radar = rPv;

    // Research lab rooftop dish
    if (A51.dishPole) A51.dishPole.visible = false;
    if (A51.dish) A51.dish.visible = false;
    const dPv = new THREE.Group(); dPv.position.set(LAB.x - 4, LAB.h + 0.25, LAB.z - 2);
    dPv.add(fitH(mkSpaceMesh(S.dishDetA51.geo, GLB.mats.spaceMetal, true), S.dishDetA51, 4.4));
    a51Grp.add(dPv); A51.dish = dPv;

    // Sci-fi entrance gate frame (around sliding panels A51.gL / A51.gR)
    if (S.gateA51) {
      const gt = fitBox(mkSpaceMesh(S.gateA51.geo, GLB.mats.spaceMetal, true), S.gateA51, 15.2, 6.4, 1.8);
      gt.position.set(0, 0, 49.9);
      a51Grp.add(gt);
    }

    // Watchtower twin turrets
    if (S.turretA51) {
      for (const [x, z, ry] of [[-60, -50, 0.8], [60, -50, -0.8], [-60, 50, 2.3], [60, 50, -2.3]]) {
        const tm = fitH(mkSpaceMesh(S.turretA51.geo, GLB.mats.spaceMetal, true), S.turretA51, 2.0);
        tm.position.set(x, 10.7, z); tm.rotation.y = ry;
        a51Grp.add(tm);
      }
    }

    // Wireless relay & parked rover
    if (S.wirelessA51) {
      const wm = fitH(mkSpaceMesh(S.wirelessA51.geo, GLB.mats.spaceMetal, true), S.wirelessA51, 2.8);
      wm.position.set(24, 0, -28); wm.rotation.y = -0.6; a51Grp.add(wm);
    }
    if (S.roverNasa) {
      const rv = fitH(mkSpaceMesh(S.roverNasa.geo, GLB.mats.spaceMetal, true), S.roverNasa, 2.0);
      rv.position.set(-16, 0, 18); rv.rotation.y = 0.7; a51Grp.add(rv);
    }
  }

  function applyPlanet(id, D) {
    if (D._glbDone) return;
    const R = GLB.baked.raw, S = GLB.baked.space;
    if (!R.crater || !R.craterLarge || !R.rock || !R.rock_largeA || !R.rock_largeB || !R.rocks_smallA) return;
    D._glbDone = true;
    const pal = id === 'moon' ? GLB.PAL.moon : GLB.PAL.mars;

    // Bake craters & rocks tinted specifically for Moon or Mars
    const craterData = [
      GLB.bakeColored(R.crater, pal),
      GLB.bakeColored(R.craterLarge, pal),
    ];
    const rockData = [
      GLB.bakeColored(R.rock, pal),
      GLB.bakeColored(R.rock_largeA, pal),
      GLB.bakeColored(R.rock_largeB, pal),
      GLB.bakeColored(R.rocks_smallA, pal),
    ];

    const addInstBatch = (spots, pool, scaleFn) => {
      if (!spots || !spots.length) return;
      const buckets = pool.map(() => []);
      spots.forEach((sp, i) => buckets[i % pool.length].push(sp));
      buckets.forEach((list, bi) => {
        const d = pool[bi]; if (!d || !list.length) return;
        const im = new THREE.InstancedMesh(d.geo, GLB.mats.vcFlat, list.length);
        im.userData.sharedGeo = true; im.userData.sharedMat = true; im.userData.noShadow = true;
        im.frustumCulled = false;
        list.forEach((sp, i) => {
          scaleFn(sp, d, _p, _q, _s);
          _m4.compose(_p, _q, _s);
          im.setMatrixAt(i, _m4);
        });
        im.instanceMatrix.needsUpdate = true;
        D.grp.add(im);
      });
    };

    // Supplement near the landing pad & dome (24..145m) inside the same InstancedMeshes (0 extra draw calls)
    const cAll = D.craterSpots.slice(), rAll = D.rockSpots.slice(), seed0 = id === 'moon' ? 11 : 73;
    const plAway = (x, z, m) => Math.hypot(x, z) < m && Math.hypot(x, z) > 22 && Math.hypot(x - 28, z + 6) > 19;
    for (let i = 0; i < 16; i++) {
      const a = hash(i, seed0, 1) * 6.283, d = 26 + hash(i, seed0, 2) * 115, r = 3.2 + hash(i, seed0, 3) * 8.5;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (plAway(x, z, 145)) cAll.push([x, z, r, hash(i, seed0, 4) * 6.283]);
    }
    for (let i = 0; i < 32; i++) {
      const a = hash(i, seed0, 5) * 6.283, d = 22 + hash(i, seed0, 6) * 120, r = 0.7 + hash(i, seed0, 7) * 2.1;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (plAway(x, z, 145)) rAll.push([x, z, r, hash(i, seed0, 8), hash(i, seed0, 9) * 6.283]);
    }
    addInstBatch(cAll, craterData, ([x, z, r, ry], d, p, q, s) => {
      const k = (r * 2.15) / Math.max(0.1, d.size.x);
      p.set(x, 0.02, z); q.setFromAxisAngle(_up, ry); s.set(k, Math.min(k * 0.45, 2.2), k);
    });
    addInstBatch(rAll, rockData, ([x, z, r, rx, ry], d, p, q, s) => {
      const k = (r * 2.2) / Math.max(0.1, Math.max(d.size.x, d.size.z));
      p.set(x, -0.05, z); _eul.set(rx * 0.15, ry, 0); q.setFromEuler(_eul); s.set(k, k * 1.15, k);
    });
    if (D.primDecor) D.primDecor.visible = false;

    // Lander rocket
    if (S.rocketLander && D.landerShell) {
      D.landerShell.visible = false;
      const lm = mkSpaceMesh(S.rocketLander.geo, GLB.mats.spaceMetal, true);
      D.grp.add(lm);
    }

    // Collectible crystal formations (rock base + glowing crystal mesh, reusing 2 shared geometries)
    if (R.rock_crystals && R.rock_crystalsLargeA && D.nodes) {
      const cSets = [R.rock_crystals, R.rock_crystalsLargeA].map(r => {
        r.updateMatrixWorld(true);
        const bb = new THREE.Box3().setFromObject(r), ct = bb.getCenter(new THREE.Vector3());
        const rock = GLB.bakeColored(r, pal, { skipMat: 'crystal', centerXZ: false, groundY: false });
        const crys = GLB.bakeColored(r, pal, { onlyMat: 'crystal', centerXZ: false, groundY: false });
        if (rock) { rock.geo.translate(-ct.x, -bb.min.y, -ct.z); rock.geo.computeBoundingSphere(); }
        if (crys) { crys.geo.translate(-ct.x, -bb.min.y, -ct.z); crys.geo.computeBoundingSphere(); }
        return { rock, crys };
      });
      const cMat = GLB.crystalMat(D.rock);
      D.nodes.forEach((o, i) => {
        const cs = cSets[i % cSets.length];
        if (!cs.rock && !cs.crys) return;
        const pos = o.m.position.clone(), vis = o.m.visible;
        D.grp.remove(o.m);
        if (o.m.geometry && !o.m.userData.sharedGeo) o.m.geometry.dispose();
        const grp = new THREE.Group();
        grp.position.set(pos.x, 0, pos.z);
        grp.rotation.y = (i * 1.7) % 6.28;
        const sc = 2.6;
        if (cs.rock) { const rm = mkSpaceMesh(cs.rock.geo, GLB.mats.vcFlat, true); rm.scale.setScalar(sc); grp.add(rm); }
        if (cs.crys) { const cm = mkSpaceMesh(cs.crys.geo, cMat, true); cm.scale.setScalar(sc); grp.add(cm); }
        grp.visible = vis;
        D.grp.add(grp);
        o.m = grp;
      });
    }

    // Base dome rover, satellite dish, and astronaut statues
    if (S.roverNasa) {
      const rv = fitH(mkSpaceMesh(S.roverNasa.geo, GLB.mats.spaceMetal, true), S.roverNasa, 2.1);
      rv.position.set(14.5, 0, -5.5); rv.rotation.y = -0.9; D.grp.add(rv);
    }
    if (S.dishDetNasa) {
      const pv = new THREE.Group(); pv.position.set(28, 0, -22.2);
      pv.add(fitH(mkSpaceMesh(S.dishDetNasa.geo, GLB.mats.spaceMetal, true), S.dishDetNasa, 4.2));
      D.grp.add(pv); spinDishes.push({ o: pv, sp: 0.3 });
    }
    if (S.astroNasa) {
      const a1 = fitH(mkSpaceMesh(S.astroNasa.geo, GLB.mats.spaceMetal, true), S.astroNasa, 1.8);
      a1.position.set(-4.2, 0, 3.2); a1.rotation.y = 0.7; D.grp.add(a1);
      const a2 = fitH(mkSpaceMesh(S.astroNasa.geo, GLB.mats.spaceMetal, true), S.astroNasa, 1.8);
      a2.position.set(26.2, 0, -4.4); a2.rotation.y = -1.2; D.grp.add(a2);
    }
  }

  /* ================================================================
   *  6. ASYNC LOADING PIPELINE (non-blocking, instant first frame)
   * ================================================================ */
  function startLoading() {
    initBuildingMeta();
    planStreetProps();
    rebuildProps(true); // immediately renders the procedural park benches

    // Load city buildings first so spawn looks awesome right away
    Promise.all(BLD_DEFS.map(([k, rotY]) =>
      GLB.loadUrl(GLB.url(_cityUrls, './assets/city/', k)).then((g) => {
        if (!g) return;
        const b = GLB.bakeTextured(g.scene, GLB.mats.city, { rotY, makeEmissive: true });
        if (b) { GLB.baked.bld[k] = b; bldDirty = true; }
      })
    )).then(() => rebuildBuildings(true));

    // Load vehicles
    Object.keys(VEH_SPECS).forEach((k) => {
      const sp = VEH_SPECS[k];
      GLB.loadUrl(GLB.url(_vehUrls, './assets/vehicles/', sp.file)).then((g) => {
        if (!g) return;
        const b = GLB.bakeVehicle(g.scene, sp.len, sp.col, sp.slim);
        if (b) { GLB.baked.veh[k] = b; upgradeAllCars(); }
      });
    });

    // Load trees & street props
    TREE_KEYS.forEach((k) => {
      GLB.loadUrl(GLB.url(_cityUrls, './assets/city/', k)).then((g) => {
        if (!g) return;
        const b = GLB.bakeColored(g.scene, GLB.PAL.nature, { dispose: true });
        if (b) { GLB.baked.prop[k] = { ...b, mat: GLB.mats.vcFlat }; propsDirty = true; upgradeResourceNodes(); }
      });
    });
    PROP_KEYS.forEach(([k, palName]) => {
      GLB.loadUrl(GLB.url(_cityUrls, './assets/city/', k)).then((g) => {
        if (!g) return;
        const b = GLB.bakeColored(g.scene, GLB.PAL[palName] || GLB.PAL.prop, { dispose: true });
        if (b) { GLB.baked.prop[k] = { ...b, mat: GLB.mats.vcFlat }; propsDirty = true; upgradeResourceNodes(); }
      });
    });


    // Load Kenney Space Kit (NASA, Area 51, Moon, Mars)
    const spaceFiles = [
      'rocket_baseA', 'rocket_baseB', 'rocket_fuelA', 'rocket_fuelB',
      'rocket_sidesA', 'rocket_sidesB', 'rocket_topB',
      'hangar_largeA', 'hangar_smallA', 'hangar_roundA',
      'satelliteDish_detailed', 'satelliteDish_large',
      'rock', 'rock_largeA', 'rock_largeB', 'rocks_smallA',
      'rock_crystals', 'rock_crystalsLargeA',
      'crater', 'craterLarge',
      'rover', 'astronautB',
      'turret_double', 'machine_wireless', 'machine_generatorLarge', 'gate_complex',
    ];
    Promise.all(spaceFiles.map((k) =>
      GLB.loadUrl(GLB.url(_spaceUrls, './assets/space/', k)).then((g) => {
        if (g) GLB.baked.raw[k] = g.scene;
      })
    )).then(() => {
      buildSpaceDerived();
      upgradeNasaRoof();
      upgradeArea51();
      pendingNasaInner.forEach(applyNasaInner);
      pendingPlanets.forEach(([id, D]) => applyPlanet(id, D));
    });
  }

  startLoading();

  return {
    rebuildBuildings,
    rebuildProps,
    checkNearDoors,
    syncInteriorVis,
    updateVehicleLod,
    spinDishes,
    upgradeCar,
    registerNasaInner(root, holder, G) {
      const it = { root, holder, G, done: false };
      pendingNasaInner.push(it);
      applyNasaInner(it);
    },
    registerPlanet(id, D) {
      pendingPlanets.push([id, D]);
      applyPlanet(id, D);
    },
    markDirty() { bldDirty = true; propsDirty = true; },
  };
})();

function glbSyncBldInt(b) { if (typeof GLBW !== 'undefined') GLBW.syncInteriorVis(b); }
function glbCityRebuild(force) { if (typeof GLBW !== 'undefined') { GLBW.rebuildBuildings(!!force); GLBW.rebuildProps(!!force); } }
function glbSkyTick(day) {
  if (typeof GLB !== 'undefined' && GLB.mats && GLB.mats.city && GLB.mats.city.emissiveMap) {
    GLB.mats.city.emissiveIntensity = (1 - day) * 0.95;
  }
}
function glbUpgradeNasaInner(root, holder, G) { if (typeof GLBW !== 'undefined') GLBW.registerNasaInner(root, holder, G); }
function glbUpgradePlanet(id, D) { if (typeof GLBW !== 'undefined') GLBW.registerPlanet(id, D); }
function glbFrameTick(dt) {
  if (typeof GLBW === 'undefined') return;
  GLBW.checkNearDoors();
  GLBW.rebuildBuildings(false);
  GLBW.rebuildProps(false);
  GLBW.updateVehicleLod();
  for (let i = 0; i < GLBW.spinDishes.length; i++) {
    const s = GLBW.spinDishes[i];
    if (s.o && s.o.parent) s.o.rotation.y += dt * s.sp;
  }
}

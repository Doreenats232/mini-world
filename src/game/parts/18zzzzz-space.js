// ---------- SPACE: fly the UFO up out of the atmosphere, see the round Earth and the Moon, fly to the Moon and land (no NASA needed) ----------
// Units are metres. The Earth globe is scaled down (radius 40 km) so you can really fly out to see it.
const SP = { R: 40000, moonR: 5000, moonD: 220000, ceil: 400000, k: 0, kS: 0, alt: 0, on: 0, earth: null, clouds: null, atmo: null, moon: null, earthTex: null, hud: null, home: null, ufoHome: null, landing: 0, tip: 0, near: 0.1, far: 320, hudT: 0 };
SP.moonDir = new V3(0.62, 0.52, -0.58).normalize();
SP.moonC = SP.moonDir.clone().multiplyScalar(SP.moonD);
const _spm = new V3(), _spw = new THREE.Color(), spS = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// 3D value noise for the procedural planets
const _nh = (x, y, z) => { let q = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
function spN3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(_nh(xi, yi, zi), _nh(xi + 1, yi, zi), u), L(_nh(xi, yi + 1, zi), _nh(xi + 1, yi + 1, zi), u), v), L(L(_nh(xi, yi, zi + 1), _nh(xi + 1, yi, zi + 1), u), L(_nh(xi, yi + 1, zi + 1), _nh(xi + 1, yi + 1, zi + 1), u), v), w);
}
function spFbm(x, y, z, o) { let a = 0.5, s = 0, f = 1; for (let i = 0; i < o; i++) { s += a * spN3(x * f, y * f, z * f); f *= 2.03; a *= 0.5; } return s; }
const _sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, _mx = (a, b, t) => a + (b - a) * t;
function spTexture(w, h, fn) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); if (!c) return null; const im = c.createImageData(w, h), px = im.data, out = [0, 0, 0, 255];
  for (let j = 0; j < h; j++) { const th = (j + 0.5) / h * Math.PI, st = Math.sin(th), dy = Math.cos(th);
    for (let i = 0; i < w; i++) { const ph = (i + 0.5) / w * 6.28318, dx = -Math.cos(ph) * st, dz = Math.sin(ph) * st; out[3] = 255; fn(dx, dy, dz, out); const k = (j * w + i) * 4; px[k] = out[0]; px[k + 1] = out[1]; px[k + 2] = out[2]; px[k + 3] = out[3]; } }
  c.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function spaceEarthTexture() {
  if (SP.earthTex) return SP.earthTex;
  const big = GQ.cur !== 'low';
  SP.earthTex = spTexture(big ? 1024 : 512, big ? 512 : 256, (dx, dy, dz, o) => {
    const e = spFbm(dx * 2.3 + 11, dy * 2.3 + 5, dz * 2.3 + 3, big ? 5 : 4) + 0.22 * Math.max(0, (dy - 0.6) / 0.4);
    const lat = Math.abs(dx * 0.28 + dy * 0.2 + dz * 0.94), moist = spFbm(dx * 3.1 + 40, dy * 3.1 + 40, dz * 3.1 + 40, 3);
    let r, g, b;
    if (e < 0.5) { const dep = Math.min(1, (0.5 - e) / 0.2); r = 8 + 36 * (1 - dep); g = 38 + 88 * (1 - dep); b = 96 + 76 * (1 - dep); }
    else {
      const dry = _sm(0.52, 0.4, moist) * (1 - _sm(0.55, 0.8, lat)), hi = _sm(0.62, 0.74, e);
      r = _mx(_mx(52, 168, dry), 124, hi); g = _mx(_mx(112, 142, dry), 112, hi); b = _mx(_mx(54, 88, dry), 98, hi);
    }
    const ice = _sm(0.8, 0.9, lat + (e >= 0.5 ? 0.03 : 0) + spN3(dx * 9, dy * 9, dz * 9) * 0.05);
    o[0] = _mx(r, 240, ice); o[1] = _mx(g, 245, ice); o[2] = _mx(b, 250, ice);
  });
  return SP.earthTex;
}
function buildSpace() {
  if (SP.earth) return;
  const R = SP.R, tex = spaceEarthTexture();
  SP.earth = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.MeshLambertMaterial({ map: tex }));
  SP.earth.position.set(0, -R - 60, -400);
  const ct = spTexture(512, 256, (dx, dy, dz, o) => { const a = _sm(0.52, 0.74, spFbm(dx * 3.2 + 90, dy * 3.2 + 90, dz * 3.2 + 90, 5)); o[0] = o[1] = o[2] = 255; o[3] = Math.round(a * 235); });
  SP.clouds = new THREE.Mesh(new THREE.SphereGeometry(R + 700, 64, 48), new THREE.MeshLambertMaterial({ map: ct, transparent: true, depthWrite: false }));
  SP.clouds.position.copy(SP.earth.position);
  SP.atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.03, 64, 48), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { sunDir: { value: new V3(0, 1, 0) }, k: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: 'uniform vec3 sunDir; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = pow(clamp(f / 0.78, 0.0, 1.0), 6.0) * (1.0 - smoothstep(0.78, 1.0, f)); float lit = 0.06 + 0.94 * smoothstep(-0.25, 0.35, dot(normalize(vN), normalize(sunDir))); vec3 col = mix(vec3(0.35, 0.62, 1.0), vec3(0.8, 0.9, 1.0), a * a); gl_FragColor = vec4(col * 1.6, a * lit * k); }'
  }));
  SP.atmo.position.copy(SP.earth.position);
  const mt = spTexture(512, 256, (dx, dy, dz, o) => {
    const m = spFbm(dx * 1.7 + 3, dy * 1.7 + 3, dz * 1.7 + 3, 4), c = spN3(dx * 14, dy * 14, dz * 14), pit = 1 - 0.28 * _sm(0.78, 1.0, 1 - Math.abs(c - 0.5) * 2);
    const v = (m < 0.45 ? 0.36 : 0.62) * (0.8 + 0.4 * spFbm(dx * 8, dy * 8, dz * 8, 3)) * pit; o[0] = o[1] = Math.min(255, v * 255); o[2] = Math.min(255, v * 255 * 1.02);
  });
  SP.moon = new THREE.Mesh(new THREE.SphereGeometry(SP.moonR, 64, 48), new THREE.MeshLambertMaterial({ map: mt, emissive: 0x0a0a0c }));
  SP.moon.position.copy(SP.moonC);
  for (const m of [SP.earth, SP.clouds, SP.atmo, SP.moon]) { m.userData.noCull = true; m.userData.noShadow = true; m.frustumCulled = false; m.visible = false; scene.add(m); }
  SP.atmo.renderOrder = 5; SP.clouds.renderOrder = 4;
  const el = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;top:62px;transform:translateX(-50%);z-index:40;padding:6px 16px;border-radius:999px;background:rgba(0,0,0,.5);color:#fff;font:600 13px system-ui,sans-serif;display:none;pointer-events:none;white-space:nowrap';
  el.id = 'spacehud'; document.body.appendChild(el); SP.hud = el;
}
// the UFO gets faster the higher it goes, and slows down again near the ground and near the Moon
function ufoBoost(alt, W) {
  let b = 1 + Math.max(0, alt - 250) / 150;
  const dm = W.distanceTo(SP.moonC) - SP.moonR; b = Math.min(b, 1 + Math.max(0, dm) / 250);
  return Math.max(1, Math.min(400, b));
}
function spaceOff() {
  SP.on = 0; for (const m of [SP.earth, SP.clouds, SP.atmo, SP.moon]) if (m) m.visible = false;
  SP.near = 0.1; SP.far = 320; cam.near = 0.1; cam.far = 320; cam.updateProjectionMatrix();
  const low = GQ.cur === 'low'; scene.fog.near = low ? 50 : 60; scene.fog.far = low ? 195 : 260;
  if (SP.hud) SP.hud.style.display = 'none';
}
function ufoMoonLand() {
  if (PL.launch || PL.on || SP.landing) return; SP.landing = 1;
  PL.launch = { t: 0, done: 0, a: '🛸 Entering lunar orbit…', b: 'Landing on THE MOON', go: () => {
    A51.fly = 0; const u = A51.ufo.position; if (SP.ufoHome) u.copy(SP.ufoHome); A51.uy = Math.max(2.6, u.y); A51.lastP = null; A51.ufo.rotation.set(0, A51.ufo.rotation.y, 0);
    if (SP.home) P.pos.copy(SP.home); P.vel.set(0, 0, 0); SP.landing = 0; planetGo('moon'); } };
}
function spaceTick(dt) {
  const sd = skyUni.sunDir.value;
  if (PL.on) { skyUni.space.value = PL.id === 'moon' ? 1 : 0; if (PL.id === 'harbor') skyUni.moonDir.value.set(-sd.x, -(sd.y - 0.05), -sd.z + 0.35).normalize(); else skyUni.moonDir.value.set(0, -1, 0); if (SP.on) spaceOff(); return; }
  const alt = Math.max(0, cam.position.y); SP.alt = alt;
  const kE = spS(500, 3500, alt), kS = spS(9000, 70000, alt); SP.k = kE; SP.kS = kS;
  _spm.set(-sd.x, -(sd.y - 0.05), -sd.z + 0.35).normalize(); if (kE > 0) _spm.lerp(SP.moonDir, kE).normalize();
  skyUni.moonDir.value.copy(_spm); skyUni.space.value = kS;
  if (kE <= 0) { if (SP.on) spaceOff(); return; }
  if (!SP.earth) buildSpace();
  SP.on = 1; SP.earth.visible = true; SP.moon.visible = kE > 0.04; SP.clouds.visible = true; SP.atmo.visible = alt > 2600;
  SP.clouds.rotation.y += dt * 0.004; SP.atmo.material.uniforms.k.value = spS(2600, 6000, alt); SP.atmo.material.uniforms.sunDir.value.copy(sd);
  if (kS > 0) { skyUni.sunCol.value.lerp(_spw.setRGB(1, 0.97, 0.9), kS); sun.intensity += (1.25 - sun.intensity) * kS; hemi.intensity += (0.55 - hemi.intensity) * kS; }
  const near = Math.min(8, Math.max(0.1, alt * 0.002)), far = 320 + kE * 900000;
  if (Math.abs(near - SP.near) > SP.near * 0.05 || Math.abs(far - SP.far) > SP.far * 0.05) { SP.near = near; SP.far = far; cam.near = near; cam.far = far; cam.updateProjectionMatrix(); }
  const low = GQ.cur === 'low', fn = low ? 50 : 60, ff = low ? 195 : 260; scene.fog.near = fn + alt * 2 * kE; scene.fog.far = ff + alt * 30 * kE + 4e6 * kS * kS;
  if (A51.fly) {
    const dm = cam.position.distanceTo(SP.moonC) - SP.moonR;
    if (dm < SP.moonR * 0.35) ufoMoonLand();
    if (!SP.tip && alt > 1500) { SP.tip = 1; msg('🌍 You left the atmosphere. Fly to the 🌙 to land on it', 5000); }
    SP.hudT -= dt; if (SP.hudT <= 0) { SP.hudT = 0.1; const sp = A51.fv ? A51.fv.length() : 0;
      SP.hud.textContent = '🛸 ALT ' + (alt / 1000).toFixed(1) + ' km · ' + (sp / 1000).toFixed(1) + ' km/s' + (kE > 0.3 ? ' · 🌙 Moon ' + (Math.max(0, dm) / 1000).toFixed(0) + ' km' : ''); SP.hud.style.display = alt > 200 ? 'block' : 'none'; }
  } else if (SP.hud) SP.hud.style.display = 'none';
}
// build the Earth texture in the background so the first trip into space doesn't stutter
if (window.requestIdleCallback) requestIdleCallback(() => { try { buildSpace(); } catch (e) {} }, { timeout: 40000 }); else setTimeout(() => { try { buildSpace(); } catch (e) {} }, 12000);

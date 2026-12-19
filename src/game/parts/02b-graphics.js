// ---------- graphics: quality levels (Low/Med/High), sky dome with clouds + stars, sun shadows ----------
const GQ = { cur: isTouch ? 'low' : 'med', t: 0, flag: 0 };
try { const q = localStorage.getItem('mw_q'); if (q === 'low' || q === 'med' || q === 'high') GQ.cur = q; } catch (e) {}
// Auto-adjust is OFF by default: your choice (Low / Medium / High) stays exactly as you set it.
GQ.auto = 0; try { GQ.auto = localStorage.getItem('mw_qauto') === '1' ? 1 : 0; } catch (e) {}
// Render resolution follows the quality you picked (Low 1x, Medium up to 1.5x, High up to 2x of your screen)
function qualityPixelRatio(first) {
  const base = Math.min(devicePixelRatio || 1, GQ.cur === 'high' ? (isTouch ? 1.5 : 2) : GQ.cur === 'med' ? 1.5 : 1);
  return (!first && GQ.auto && PERF.pr) ? Math.min(base, PERF.pr) : base;
}
const INT = { dim: 0, tgt: 0, it: 0 };
const sunOff = new THREE.Vector3(60, 100, 30), _c1 = new THREE.Color(), _c2 = new THREE.Color();
const SKYTOP = { n: new THREE.Color(0x02040c), d: new THREE.Color(0x2f6fc4), k: new THREE.Color(0x3a3f78) };
const skyUni = { top: { value: new THREE.Color(0x2f6fc4) }, hor: { value: new THREE.Color(0x87ceeb) }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color(1, 0.9, 0.6) }, moonDir: { value: new THREE.Vector3(0, -1, 0) }, night: { value: 0 }, t: { value: 0 }, clouds: { value: 1 }, cover: { value: 0 }, flash: { value: 0 }, space: { value: 0 } };
// ---- realistic sky colours: horizon + zenith follow the sun's height (sy = sin of sun elevation) ----
const SKYRAMP = [
  [-1.00, 0x03040a, 0x01020a], [-0.22, 0x05070f, 0x02040c], [-0.10, 0x1a1c3a, 0x070b22], [-0.04, 0x4a3b5e, 0x131c45],
  [0.00, 0xe0865a, 0x24386f], [0.06, 0xf0b98a, 0x3b64a8], [0.18, 0xb6cfe6, 0x3f77c8], [0.50, 0xa9cdf0, 0x2f6fc4], [1.00, 0xa4cbf2, 0x2a69c0],
];
const SKYTOPC = new THREE.Color(0x2f6fc4), _rB = new THREE.Color(), _skyWhite = new THREE.Color(1, 1, 1);
function skyRamp(sy, hor, top) {
  let i = 0; while (i < SKYRAMP.length - 2 && sy > SKYRAMP[i + 1][0]) i++;
  const a = SKYRAMP[i], b = SKYRAMP[i + 1], f = Math.min(1, Math.max(0, (sy - a[0]) / (b[0] - a[0])));
  hor.setHex(a[1]).lerp(_rB.setHex(b[1]), f); top.setHex(a[2]).lerp(_rB.setHex(b[2]), f);
}
// sunlight colour: deep orange at the horizon, warm white high up
function sunColorAt(sy, out) { const t = Math.min(1, Math.max(0, sy / 0.45)); out.setRGB(1, 0.42 + 0.56 * Math.pow(t, 0.6), 0.16 + 0.76 * Math.pow(t, 0.8)); }
const skyMat = new THREE.ShaderMaterial({
  uniforms: skyUni, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }',
  fragmentShader: `uniform vec3 top, hor, sunDir, sunCol, moonDir; uniform float night, t, clouds, cover, flash, space; varying vec3 vD;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 0.0)), h3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(h3(i + vec3(0.0, 0.0, 1.0)), h3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 1.0)), h3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }
void main(){
  vec3 d = normalize(vD); float y = d.y;
  float se = sunDir.y, air = 1.0 - space, sd = max(dot(d, sunDir), 0.0);
  float yy = clamp(y, 0.0, 1.0);
  vec3 c = y > 0.0 ? mix(hor, top, pow(yy, 0.42)) : hor;
  c *= mix(1.0, 0.02, space);
  float tw = 1.0 - smoothstep(0.0, 0.5, abs(se));
  float low = exp(-max(y, 0.0) * 4.5);
  c += sunCol * (pow(sd, 6.0) * (0.16 + 0.55 * tw) * low + pow(sd, 2.0) * 0.2 * tw * low) * air;
  c += sunCol * pow(sd, 36.0) * 0.45 * air;
  if (y > -0.08 || space > 0.5) c += sunCol * (smoothstep(0.9995, 0.9999, sd) * 7.0 + pow(sd, 500.0) * 1.5 + pow(sd, 90.0) * 0.18 * air);
  if (clouds > 0.5 && y > 0.02 && space < 0.95) {
    vec2 p = d.xz / (y + 0.3) * 1.5 + vec2(t * 0.012, 0.0);
    float f = n(p) * 0.55 + n(p * 2.1) * 0.3 + n(p * 4.3) * 0.15;
    float m = smoothstep(0.5 - 0.35 * cover, 0.78 - 0.3 * cover, f) * smoothstep(0.02, 0.18, y) * air;
    vec3 under = mix(vec3(0.55, 0.62, 0.76), vec3(1.0), f);
    vec3 cc = under * mix(vec3(1.0), sunCol * 0.85 + 0.25, 0.6) * (1.0 - night * 0.9) * (1.0 - 0.45 * cover);
    cc += sunCol * (0.2 * pow(sd, 5.0) + 0.5 * pow(sd, 14.0) * (1.0 - f));
    c = mix(c, cc, m * 0.92);
  }
  float sv = max(night, space);
  if (sv > 0.02) {
    vec3 sp = d * 140.0, id = floor(sp), fr = fract(sp) - 0.5;
    float r = h3(id), star = step(0.985, r);
    vec3 off = vec3(h3(id + 1.7), h3(id + 3.1), h3(id + 5.3)) - 0.5;
    float dd = length(fr - off * 0.6), br = pow(h3(id + 9.9), 3.0) * 1.6 + 0.25, tl = 0.78 + 0.22 * sin(t * 2.0 + r * 60.0);
    vec3 stc = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.9, 0.75), h3(id + 2.2));
    c += stc * star * (1.0 - smoothstep(0.0, 0.17, dd)) * br * tl * sv * clamp(smoothstep(-0.02, 0.1, y) + space, 0.0, 1.0);
    vec3 mwAxis = normalize(vec3(0.3, 0.9, 0.35));
    float bq = dot(d, mwAxis) * 3.2, band = exp(-bq * bq), mw = n3(d * 7.0) * 0.6 + n3(d * 17.0) * 0.4;
    c += vec3(0.55, 0.6, 0.82) * band * mw * 0.2 * sv * clamp(smoothstep(0.0, 0.15, y) + space, 0.0, 1.0);
  }
  float md = dot(d, moonDir);
  if (md > 0.97) {
    float mr = 0.0227;
    vec3 tx = normalize(cross(moonDir, vec3(0.0, 1.0, 0.0001))), ty = cross(tx, moonDir);
    vec2 o = vec2(dot(d, tx), dot(d, ty)) / sin(mr);
    float rr = length(o), disc = 1.0 - smoothstep(0.96, 1.0, rr);
    vec3 nrm = tx * o.x + ty * o.y - moonDir * sqrt(max(0.0, 1.0 - rr * rr));
    float lit = clamp(dot(nrm, sunDir) * 1.25, 0.0, 1.0);
    float m = n3(vec3(o * 2.4, 1.7)) * 0.62 + n3(vec3(o * 7.0, 4.1)) * 0.38;
    vec3 mc = mix(vec3(0.5), vec3(0.93), smoothstep(0.38, 0.62, m)) * (0.9 + 0.2 * n3(vec3(o * 15.0, 9.0)));
    float vis = max(smoothstep(-0.04, 0.03, y), space);
    c = mix(c, mc * (0.035 + lit), disc * vis * (0.6 + 0.4 * max(night, space)));
    c += vec3(0.7, 0.78, 1.0) * pow(max(md, 0.0), 220.0) * 0.35 * lit * max(night, space) * vis;
  }
  c += vec3(0.75, 0.8, 1.0) * flash * 0.8; c = mix(c, hor, cover * 0.35 * step(0.0, y) * air);
  gl_FragColor = vec4(c, 1.0);
}`
});
const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(50, 20, 14), skyMat);
skyMesh.frustumCulled = false; skyMesh.renderOrder = -1000; scene.add(skyMesh);
scene.add(sun.target);
sun.shadow.camera.left = -60; sun.shadow.camera.right = 60; sun.shadow.camera.top = 60; sun.shadow.camera.bottom = -60; sun.shadow.camera.near = 1; sun.shadow.camera.far = 400;
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
function applyQuality(first) {
  const q = GQ.cur, sh = q !== 'low', sz = q === 'high' ? 2048 : 1024;
  if (!ren.shadowMap) ren.shadowMap = {};
  ren.shadowMap.enabled = sh; ren.shadowMap.type = (+THREE.REVISION >= 182 ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap); sun.castShadow = sh;
  if (sun.shadow.mapSize.x !== sz) { sun.shadow.mapSize.set(sz, sz); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  ren.toneMapping = q === 'low' ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping; ren.toneMappingExposure = q === 'high' ? 1.1 : 1.2;
  skyUni.clouds.value = q === 'low' ? 0 : 1;
  if (!first) scene.traverse(o => { const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.needsUpdate = true; }); });
  GQ.flag = 0; GQ.t = 0;
  ren.setPixelRatio(qualityPixelRatio(first)); ren.setSize(innerWidth, innerHeight);
  if (!GQ.autoChange) { try { localStorage.setItem('mw_q', q); } catch (e) {} }
  if (GQ.btn) GQ.btn.textContent = '🎨' + ({ low: 'L', med: 'M', high: 'H' })[q];
}
function setupGfxButton() {
  try {
    const b = document.createElement('button'); b.id = 'gfx'; b.title = 'Graphics quality'; b.className = 'tbtn';
    b.addEventListener('click', () => { GQ.cur = GQ.cur === 'low' ? 'med' : GQ.cur === 'med' ? 'high' : 'low'; PERF.pr = 0; applyQuality(false); if (typeof msg === 'function') msg('Graphics: ' + GQ.cur.toUpperCase(), 1200); });
    (document.getElementById('toolbar') || document.body).appendChild(b); GQ.btn = b;
  } catch (e) {}
}
setupGfxButton(); applyQuality(true);
// called every frame from updateSky: dome colours, sun follows the player, flag shadow casters
function skyTick(dt, day, dusk, sy, a) {
  const px = (typeof P !== 'undefined' && P.pos) ? P.pos.x : 0, pz = (typeof P !== 'undefined' && P.pos) ? P.pos.z : 0, step = 120 / sun.shadow.mapSize.x, cx = Math.round(px / step) * step, cz = Math.round(pz / step) * step;
  sunOff.set(Math.sin(a) * 100, sy * 100 + 5, 30); sun.target.position.set(cx, 0, cz); sun.position.set(cx + sunOff.x, sunOff.y, cz + sunOff.z); sun.target.updateMatrixWorld();
  skyUni.hor.value.copy(scene.fog.color);
  skyUni.top.value.copy(SKYTOPC);
  skyUni.sunDir.value.set(Math.sin(a), sy + 0.05, 0.3).normalize();
  sunColorAt(sy, skyUni.sunCol.value); skyUni.sunCol.value.multiplyScalar(Math.min(1, Math.max(0, (sy + 0.07) / 0.07)));
  { const nt = Math.min(1, Math.max(0, (0.02 - sy) / 0.22)); skyUni.night.value = nt * nt * (3 - 2 * nt); }
  skyUni.t.value += dt;
  sunColorAt(sy, sun.color);
  skyMesh.position.copy(cam.position);
  weatherTick(dt, day);
  if (INT.dim > 0.001) { sun.intensity *= 1 - 0.88 * INT.dim; hemi.intensity *= 1 - 0.5 * INT.dim; }
  if (GQ.cur !== 'low') { GQ.t -= dt; if (GQ.t <= 0) { GQ.t = 1.2; flagShadows(); } }
}
function flagShadows() {
  scene.traverse(o => {
    if (!o.isMesh || o === skyMesh || o.userData.noShadow) return; const m = o.material; if (!m || (Array.isArray(m) ? m[0] : m).transparent) return;
    if (!o.receiveShadow) o.receiveShadow = true;
    if (!o.castShadow && o.geometry && o.geometry.type !== 'PlaneGeometry') o.castShadow = true;
  });
}

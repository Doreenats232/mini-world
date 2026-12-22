// ---------- blocks ----------
let sel = 0;
const boxGeo = new THREE.BoxGeometry(2, 2, 2);
const hot = $('hot');
BTEX.forEach((t, bi) => { const d = document.createElement('div'); d.dataset.k = bi + 1; d.style.backgroundImage = 'url(' + t._c.toDataURL() + ')'; d.style.backgroundSize = 'cover'; hot.appendChild(d); });
function selBlock(i) { sel = (i + BLOCKS.length) % BLOCKS.length; [...hot.children].forEach((d, k) => d.classList.toggle('on', k === sel)); if (typeof hud === 'function') hud(); }
const grow = [];
let saveT = 0;
// Blocks are rendered as ONE InstancedMesh per block type (1 draw call per type instead of 1 per block). Each block keeps a light proxy object (position/userData/scale) so saving, minimap and multiplayer work unchanged. Picking uses a grid ray march (blockRay).
const IB = [], _ibM = new THREE.Matrix4(), _ibP = new V3(), _ibQ = new THREE.Quaternion(), _ibS = new V3();
function ibGet(t) {
  let b = IB[t]; if (b && b.n < b.cap) return b;
  const cap = b ? b.cap * 2 : 256, mesh = new THREE.InstancedMesh(boxGeo, bmats[t], cap); mesh.frustumCulled = false; mesh.count = 0; mesh.userData.noShadow = t === 3;
  mesh.castShadow = t !== 3; mesh.receiveShadow = true;
  if (b) { mesh.instanceMatrix.array.set(b.mesh.instanceMatrix.array); mesh.count = b.n; scene.remove(b.mesh); b.mesh.dispose(); }
  scene.add(mesh); const nb = { mesh, cap, n: b ? b.n : 0, keys: b ? b.keys : [] }; IB[t] = nb; return nb;
}
function ibWrite(p, s) { const b = IB[p.userData.c]; _ibP.copy(p.position); _ibS.setScalar(s); _ibM.compose(_ibP, _ibQ, _ibS); b.mesh.setMatrixAt(p.idx, _ibM); b.mesh.instanceMatrix.needsUpdate = true; }
function addBlock(cx, cy, cz, t, doSave = true, anim = false) {
  const k = cx + ',' + cy + ',' + cz;
  if (blockMeshes.has(k) || furn.has(k)) return false;
  const b = ibGet(t), m = { isBlockProxy: true, userData: { k, cx, cy, cz, c: t }, position: new V3(cx * 2 + 1, cy * 2 + 1, cz * 2 + 1), matrixWorld: new THREE.Matrix4(), idx: b.n, scl: 1 };
  m.scale = { setScalar(s) { m.scl = s; ibWrite(m, s); } };
  b.keys[b.n] = k; b.n++; b.mesh.count = b.n; ibWrite(m, 1);
  solids.set(k, new THREE.Box3(new V3(cx * 2, cy * 2, cz * 2), new V3(cx * 2 + 2, cy * 2 + 2, cz * 2 + 2)));
  blockMeshes.set(k, m);
  if (anim) { m.scale.setScalar(0.2); grow.push({ m, t: 0 }); }
  if (net.on && !net.applying) netSend({ t: 'b+', a: [cx, cy, cz, t] });
  if (doSave) queueSave();
  return true;
}
function delBlock(k) {
  const m = blockMeshes.get(k); if (!m) return; const b = IB[m.userData.c], last = b.n - 1;
  if (m.idx !== last) { const lk = b.keys[last], lm = blockMeshes.get(lk); lm.idx = m.idx; b.keys[m.idx] = lk; ibWrite(lm, lm.scl); }
  b.keys.length = last; b.n = last; b.mesh.count = last; b.mesh.instanceMatrix.needsUpdate = true;
  blockMeshes.delete(k); solids.delete(k); if (net.on && !net.applying) netSend({ t: 'b-', k }); queueSave();
}
// grid ray march through the 2 m block cells; returns a three.js-style hit {distance, point, face:{normal}, object: proxy} or null
function blockRay(o, d, far) {
  if (!blockMeshes.size) return null;
  let cx = Math.floor(o.x / 2), cy = Math.floor(o.y / 2), cz = Math.floor(o.z / 2);
  const sx = d.x > 0 ? 1 : -1, sy = d.y > 0 ? 1 : -1, sz = d.z > 0 ? 1 : -1;
  const tdx = d.x ? Math.abs(2 / d.x) : 1e9, tdy = d.y ? Math.abs(2 / d.y) : 1e9, tdz = d.z ? Math.abs(2 / d.z) : 1e9;
  let tx = d.x ? ((sx > 0 ? (cx + 1) * 2 : cx * 2) - o.x) / d.x : 1e9, ty = d.y ? ((sy > 0 ? (cy + 1) * 2 : cy * 2) - o.y) / d.y : 1e9, tz = d.z ? ((sz > 0 ? (cz + 1) * 2 : cz * 2) - o.z) / d.z : 1e9;
  for (let i = 0; i < 64; i++) {
    let t, nx = 0, ny = 0, nz = 0;
    if (tx < ty && tx < tz) { t = tx; cx += sx; tx += tdx; nx = -sx; } else if (ty < tz) { t = ty; cy += sy; ty += tdy; ny = -sy; } else { t = tz; cz += sz; tz += tdz; nz = -sz; }
    if (t > far) return null;
    const m = blockMeshes.get(cx + ',' + cy + ',' + cz);
    if (m) return { distance: t, point: o.clone().addScaledVector(d, t), face: { normal: new V3(nx, ny, nz) }, object: m };
  }
  return null;
}
function queueSave() { clearTimeout(saveT); saveT = setTimeout(save, 400); }
function save() { if (net.noSave || PL.on) return; try { localStorage.setItem('mw_save', JSON.stringify({ b: [...blockMeshes.values()].map(m => [m.userData.cx, m.userData.cy, m.userData.cz, m.userData.c]), p: (A51.fly && P.pos.y > 30) ? [AX, 0, AZ + 10, P.yaw] : [P.pos.x, P.pos.y, P.pos.z, P.yaw], k: kills, m: (typeof ADMIN !== 'undefined' && ADMIN && ADMIN.on) ? ADMIN.money : money, u: up, bg: (typeof BAG !== 'undefined' ? BAG : null), sg: hasShotgun, f: [...furn.values()].map(o => [o.cx, o.cy, o.cz, o.f, o.rot]) })); } catch (e) {} }
setInterval(() => save(), 10000); addEventListener('beforeunload', save);

// ---------- player ----------
const P = mkEnt(25, 1, 25, 0.35, 1.7); P.yaw = 0; P.pitch = 0; P.hp = 100;
let kills = 0, mode = 'fight', inCar = null, lastHurt = -99, flashV = 0, clock = 0;
let wanted = 0, lastCrime = -99, calmT = 0, copT = 0, copLeaveT = 5; const crimeCD = {};
let money = 0, up = { dmg: 0, hp: 0, spd: 0 }, hasShotgun = false, weapon = 'pistol', shopOpen = false;
const maxHp = () => 100 + 25 * up.hp - AGE.pen;
let pendingFurn = null;
try {
  const s = JSON.parse(localStorage.getItem('mw_save') || 'null');
  if (s) { s.b.forEach(b => addBlock(b[0], b[1], b[2], b[3], false)); P.pos.set(s.p[0], s.p[1], s.p[2]); P.yaw = s.p[3]; kills = s.k || 0; money = s.m || 0; if (s.u) up = { dmg: s.u.dmg || 0, hp: s.u.hp || 0, spd: s.u.spd || 0 }; hasShotgun = !!s.sg; pendingFurn = s.f || []; }
} catch (e) {}
const keys = {}; const joy = { x: 0, y: 0 };
function hud() {
  $('hp').firstElementChild.style.width = Math.max(0, P.hp / maxHp() * 100) + '%';
  $('info').textContent = '$' + money + '  ·  Kills ' + kills + '  ·  ' + (mode === 'fight' ? 'FIGHT: ' + weapon : 'BUILD: ' + BLOCKS[sel][0]) + ' (Q)';
  { const hm = $('h-money'); if (hm) { hm.textContent = '$' + money.toLocaleString('en-US'); $('h-kills').textContent = kills; $('h-mode').textContent = mode === 'fight' ? '⚔ ' + weapon : '🧱 ' + BLOCKS[sel][0]; $('hpnum').textContent = Math.max(0, Math.round(P.hp)) + ' / ' + maxHp(); document.body.dataset.mode = mode; } }
  $('col').textContent = mode === 'fight' ? 'GUN' : 'BLOCK';
  $('place').textContent = mode === 'fight' ? 'SHOOT' : 'PLACE';
  $('brk').textContent = mode === 'fight' ? 'PUNCH' : 'BREAK';
}
selBlock(0);
let msgT = 0;
function msg(t, ms = 1800) { const m = $('msg'); m.textContent = t; m.style.display = 'block'; clearTimeout(msgT); msgT = setTimeout(() => m.style.display = 'none', ms); }
function hurt(n, force) {
  if (typeof ADMIN !== 'undefined' && ADMIN && ADMIN.on) return;
  if ((inCar && !force) || shopOpen) return;
  P.hp -= n; lastHurt = clock; flashV = 0.45; sfx('hurt');
  if (P.hp <= 0) { wanted = 0; clearCops(); hudStars(); P.hp = maxHp(); P.pos.set(25, 1, 25); P.vel.set(0, 0, 0); msg('YOU DIED'); sfx('die'); flashV = 0.8; }
  hud();
}
function jump() { if (P.ground) { P.vel.y = PL.jv; P.ground = false; } }
function playerStep(dt) {
  if (typeof RIDE !== 'undefined' && RIDE.on) { rideStep(dt); return; }
  if (typeof SOFA !== 'undefined' && SOFA.on) { sofaStep(dt); return; }
  if (A51.fly) { ufoStep(dt); return; }
  const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) - joy.y, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
  const sin = Math.sin(P.yaw), cos = Math.cos(P.yaw);
  let mx = -sin * f + cos * s, mz = -cos * f - sin * s;
  const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  const sp = (keys.ShiftLeft ? 12 : 7) * (1 + 0.15 * up.spd);
  phys(P, mx * sp, mz * sp, dt);
  if (P.ground && (mx || mz)) { stepT -= dt; if (stepT <= 0) { sfx('step'); stepT = keys.ShiftLeft ? 0.28 : 0.42; } }
  if (P.pos.y < -50) P.pos.set(25, 3, 25);
  if (tpv) tpCamera(); else { cam.position.set(P.pos.x, P.pos.y + 1.55, P.pos.z); cam.rotation.set(P.pitch, P.yaw, 0); }
  if (P.hp < maxHp() && clock - lastHurt > 5) { P.hp = Math.min(maxHp(), P.hp + 3 * dt); hud(); }
}


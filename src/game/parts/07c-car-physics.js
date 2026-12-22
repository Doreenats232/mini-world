// ---------- car physics: velocity-based grip/drift, handbrake slide, body lean, bounce, skid marks, tyre smoke ----------
const SKID_N = 180, SMOKE_N = 28, skids = [], puffs = [];
let skidI = 0, smokeI = 0, skidMat = null, skidGeo = null;
const _wp = new V3(), nowS = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
function fxInit() {
  if (skidMat) return;
  skidMat = new THREE.MeshBasicMaterial({ color: 0x0b0b0b, transparent: true, opacity: 0.55, depthWrite: false });
  skidGeo = new THREE.PlaneGeometry(0.3, 1.0); skidGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < SKID_N; i++) { const m = new THREE.Mesh(skidGeo, skidMat); m.visible = false; m.position.y = 0.06; scene.add(m); skids.push(m); }
  const sg = new THREE.SphereGeometry(0.5, 6, 5);
  for (let i = 0; i < SMOKE_N; i++) { const m = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0xcfcfcf, transparent: true, opacity: 0, depthWrite: false })); m.visible = false; scene.add(m); puffs.push({ m, t: 0, life: 0 }); }
}
function skidAt(x, z, h) { fxInit(); const m = skids[skidI++ % SKID_N]; m.position.set(x, 0.06, z); m.rotation.y = h; m.visible = true; }
function smokeAt(x, z, col = 0xcfcfcf) { fxInit(); const p = puffs[smokeI++ % SMOKE_N]; p.t = 0; p.life = 0.9 + Math.random() * 0.4; p.m.position.set(x + (Math.random() - 0.5) * 0.4, 0.3, z + (Math.random() - 0.5) * 0.4); p.m.scale.setScalar(0.5); p.m.visible = true; p.m.material.opacity = 0.45; p.m.material.color.setHex(col); }
function carFxTick(dt) {
  for (const p of puffs) { if (!p.m.visible) continue; p.t += dt; if (p.t >= p.life) { p.m.visible = false; continue; } const k = p.t / p.life; p.m.position.y += dt * 1.1; p.m.scale.setScalar(0.5 + k * 1.8); p.m.material.opacity = 0.45 * (1 - k); }
}
function carPhys(c, dt, thr, steer) {
  const now = nowS(), dm = carDims(c); ensureCockpit(c);
  if (c.vt === undefined || now - c.vt > 0.4) { c.vx = Math.sin(c.h) * (c.speed || 0); c.vz = Math.cos(c.h) * (c.speed || 0); c.camA = c.h; c.by = 0; c.bv = 0; c.yawV = 0; c.sk = 0; c.gas = 0; c.brk = 0; c.steerA = 0; c.ws = 0; }
  c.vt = now;
  const fx = Math.sin(c.h), fz = Math.cos(c.h), rx = Math.cos(c.h), rz = -Math.sin(c.h);
  let vf = c.vx * fx + c.vz * fz, vl = c.vx * rx + c.vz * rz;
  const hb = !!keys.Space || !!c.hold, flat = 1 - 0.2 * (c.flats || 0), vA = Math.abs(vf), eps = 1 / Math.max(dt, 1e-3), sgn = Math.sign(vf) || 0;
  const surf = onRoad(c.pos.x, c.pos.z, 7.5) ? 1 : 0.62;            // tarmac grips, grass and dirt do not
  // pedals: your foot needs a moment to press the throttle, the brake bites faster
  const fwd = vf > 0.6, back = vf < -0.6;
  const gasT = (thr > 0.1 && !back) ? thr : (thr < -0.1 && !fwd) ? -thr : 0, brkT = ((thr > 0.1 && back) || (thr < -0.1 && fwd)) ? Math.min(1, Math.abs(thr)) : 0;
  if (gasT > 0) c.gasDir = thr > 0 ? 1 : -1;
  c.gas += (gasT - c.gas) * Math.min(1, dt * (gasT > c.gas ? 4.2 : 9)); c.brk += (brkT - c.brk) * Math.min(1, dt * (brkT > c.brk ? 10 : 12));
  const pw = (c.type === 'sport' || c.type === 'race') ? 1.3 : (c.type === 'suv' || c.type === 'delivery' || c.type === 'firetruck' || c.type === 'ambulance') ? 0.88 : 1;
  let a = 0;
  // engine: strong from a standstill, fading as the revs climb
  if (c.gas > 0.01) { const d = c.gasDir || 1, pm = carPowerMul(c), V = TUNE.top / 3.6, avail = (d > 0 ? Math.max(0, 0.45 + 0.0115 * vA * vA + 11 * (TUNE.pick / 100) * pw * (1 - (vA / V) * (vA / V))) : 7 * (1 - Math.min(1, vA / 14))) * pm; a += d * c.gas * avail * flat * (0.75 + 0.25 * surf); }
  // friction: rolling resistance (much worse on grass), air drag, engine braking when you lift off, brake pedal, handbrake
  a -= sgn * Math.min(vA * eps, (surf === 1 ? 0.45 : 1.7) + 0.0115 * vA * vA + (c.gas < 0.05 ? 0.9 + 0.025 * vA : 0));
  a -= sgn * Math.min(vA * eps, c.brk * 10.5 * surf);
  if (hb) a -= sgn * Math.min(vA * eps, 7);
  vf += a * dt; vf = Math.max(-8, vf);
  // grip: sideways velocity is killed fast, less so on the handbrake, on dirt, or when braking hard in a corner
  const grip = (hb ? 1.3 : 9 - 4.5 * Math.min(1, Math.abs(steer) * vA / 24)) * surf * (1 - 0.3 * c.brk);
  const vlOld = vl; vl *= Math.exp(-grip * dt);
  const latAcc = (vl - vlOld) / Math.max(dt, 1e-3);
  // steering: the wheel angle follows your keys, the lock gets smaller with speed, the car turns like a real one (speed / wheelbase * tan(angle)) and the tyres limit how hard it can turn
  const T = TUNE.turn / 100, lock = 0.58 / (1 + (vA / 13) * (vA / 13)) * (0.4 + 0.6 * T), stT = steer * lock, stR = (Math.abs(stT) > Math.abs(c.steerA) ? 3.0 : 4.4) * T;
  c.steerA += Math.max(-stR * dt, Math.min(stR * dt, stT - c.steerA)); c.steerAUse = true;
  const dir = vf >= 0 ? 1 : -1, hbk = hb && vA > 5 ? 1.5 : 1;
  let rate = dir * vA / dm.wb * Math.tan(c.steerA) * hbk * (1 - 0.15 * (c.flats || 0)) * Math.min(1, vA / 1.5);
  const cap = 9.8 * (0.4 + 0.6 * T) * surf * hbk / Math.max(5, vA); rate = Math.max(-cap, Math.min(cap, rate));
  c.yawV += (rate - c.yawV) * Math.min(1, dt * (2 + 8 * T));
  c.h += c.yawV * dt + (c.pull || 0) * 0.14 * dt * Math.min(1, vA / 8);
  // rebuild world velocity from the NEW heading so the car keeps sliding in the old direction
  const nfx = Math.sin(c.h), nfz = Math.cos(c.h), nrx = Math.cos(c.h), nrz = -Math.sin(c.h);
  c.vx = nfx * vf + nrx * vl; c.vz = nfz * vf + nrz * vl;
  // collisions (slide along walls, bounce, damage)
  let rammed = null;
  const blk = (x, z) => { const t = { pos: new V3(x, 0, z), R: 1.3, H: 1.2 }; for (const b of solids.values()) if (hit(t, b)) return true; for (const o of cars) if (o !== c && dist2(o.pos, t.pos) < 2.8) { rammed = o; return true; } return false; };
  let nx = c.pos.x + c.vx * dt, nz = c.pos.z + c.vz * dt, impact = 0;
  if (blk(nx, nz)) {
    const bxk = blk(nx, c.pos.z), bzk = blk(c.pos.x, nz); impact = Math.hypot(c.vx, c.vz);
    if (!bxk) { nz = c.pos.z; c.vz *= -0.3; c.vx *= 0.85; } else if (!bzk) { nx = c.pos.x; c.vx *= -0.3; c.vz *= 0.85; } else { nx = c.pos.x; nz = c.pos.z; c.vx *= -0.3; c.vz *= -0.3; }
    c.yawV += (Math.random() - 0.5) * Math.min(2.5, impact * 0.12);
    if (impact > 8) { damageCar(c, impact * 1.4); if (rammed) damageCar(rammed, impact * 2.2, true); }
    if (impact > 12) crime(1, 'reckless driving', 'crash', 1);
    if (impact > 4) sfx('crash');
    if (impact > 5) c.bv = Math.min(3.2, impact * 0.18);
  }
  c.pos.x = nx; c.pos.z = nz;
  c.speed = c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h); engine(Math.abs(c.speed));
  // body: lean in corners, nose dip/lift, spring bounce
  c.bv += (-70 * c.by - 7 * c.bv) * dt; c.by += c.bv * dt;
  const rollT = Math.max(-0.12, Math.min(0.12, -(latAcc * 0.006) - c.yawV * vf * 0.0032)), pitchT = Math.max(-0.075, Math.min(0.075, -a * 0.0055));
  c.ws = ((c.ws || 0) + ((c.gas > 0.7 && vA < 7 && pw >= 1) ? (7 - vA) * 2.0 * c.gas * (c.gasDir || 1) : 0) * dt) % 6.2832;
  c.mesh.position.copy(c.pos); c.mesh.rotation.y = c.h; animCar(c, dt, steer, thr, pitchT, rollT, hb);
  c.body.position.y = c.by; carLights(c, dt, hb, vf); engineStep(c, dt, hb, vA);
  if (c.brk > 0.8 && vA > 10 && now - (c.sq || 0) > 0.3) { c.sq = now; sfx('brk', 0.35); }
  // skid marks + tyre smoke
  const slide = Math.abs(vl) > 3.2 || (hb && Math.abs(vf) > 5) || (thr > 0.1 && vf < 0 && vf > -0.5) || (c.brk > 0.85 && vf > 14) || (c.gas > 0.9 && vA < 6 && vA > 0.5 && pw > 1.2);
  c.sk -= dt; c.skid = slide;
  c.dt2 = (c.dt2 || 0) - dt;
  if (!slide && Math.abs(c.speed) > 7 && !onRoad(c.pos.x, c.pos.z, 7.5) && c.dt2 <= 0) { c.dt2 = 0.07; c.mesh.updateMatrixWorld(true); for (const w of c.wheels) if (!w.front) { w.pivot.getWorldPosition(_wp); smokeAt(_wp.x, _wp.z, 0x8a7a5a); } }
  if (slide && c.sk <= 0) {
    c.sk = 0.05; c.mesh.updateMatrixWorld(true);
    for (const w of c.wheels) { if (w.front && !(c.brk > 0.85 && vf > 14)) continue; w.pivot.getWorldPosition(_wp); skidAt(_wp.x, _wp.z, Math.atan2(c.vx, c.vz)); if (Math.random() < 0.5) smokeAt(_wp.x, _wp.z); }
  }
}

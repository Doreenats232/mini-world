// ---------- CAR REALISM: pedals, real steering, grip and friction, brake/reverse lights, a steering wheel that turns, and a driver who walks to the door, pulls it open, climbs in and shuts it (and does the same to get out) ----------
let leaving = null;
const _qa = new THREE.Quaternion(), _AXX = new V3(1, 0, 0), WHEELMAT = new THREE.MeshLambertMaterial({ color: 0x202226 });
const CGLOW = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); if (!x) return null; const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
const _sst = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

// ----- car measurements (works for the box cars and the real 3D cars) -----
function carDims(c) {
  if (c.dim) return c.dim;
  const m = c.mesh, rp = m.position.clone(), rr = m.rotation.y, br = c.body.rotation.clone(), bp = c.body.position.clone();
  m.position.set(0, 0, 0); m.rotation.y = 0; c.body.rotation.set(0, 0, 0); c.body.position.set(0, 0, 0); m.updateMatrixWorld(true);
  const box = new THREE.Box3(), tb = new THREE.Box3();
  m.traverse(o => { if (!o.isMesh || o.material === CARBEAM || o.material === CARSHADOW || !o.geometry) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); if (isFinite(tb.min.x) && isFinite(tb.max.x)) box.union(tb); });
  m.position.copy(rp); m.rotation.y = rr; c.body.rotation.copy(br); c.body.position.copy(bp); m.updateMatrixWorld(true);
  if (box.isEmpty()) { box.min.set(-0.95, 0, -2.2); box.max.set(0.95, 1.4, 2.2); }
  const avg = (a, f) => a.length ? a.reduce((s, w) => s + f(w), 0) / a.length : 0, fw = c.wheels.filter(w => w.front), rw = c.wheels.filter(w => !w.front);
  const fz = fw.length ? avg(fw, w => w.pivot.position.z) : box.max.z - 0.9, rz = rw.length ? avg(rw, w => w.pivot.position.z) : box.min.z + 0.9;
  const wx = c.wheels.reduce((s, w) => Math.max(s, Math.abs(w.pivot.position.x)), 0), maxY = c._glbH || box.max.y;
  const sideX = Math.min(box.max.x, (wx || box.max.x - 0.1) + 0.12), wb = Math.max(1.8, fz - rz);
  return (c.dim = { minZ: box.min.z, maxZ: box.max.z, maxX: box.max.x, maxY, L: box.max.z - box.min.z, wb, fz, rz, sideX, seatX: Math.max(0.3, sideX * 0.5), seatZ: rz + wb * 0.46, seatY: 0.55 });
}
function ensureCockpit(c) {
  if (c.cp) return c.cp;
  if (c.steerA === undefined) c.steerA = 0;
  const dm = carDims(c), cp = (c.cp = { red: [], white: [], br: 0.1, rv: 0, wheel: null });
  const mk = (col, x, y, z, sz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz * 0.6), new THREE.MeshBasicMaterial({ map: CGLOW, color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); m.rotation.y = Math.PI; m.userData.noShadow = true; m.frustumCulled = false; c.body.add(m); return m; };
  const ty = Math.min(0.85, dm.maxY * 0.55), tx = Math.max(0.5, dm.sideX * 0.72);
  for (const sx of [-1, 1]) { cp.red.push(mk(0xff2418, sx * tx, ty, dm.minZ - 0.05, 0.55)); cp.white.push(mk(0xfff4dc, sx * (tx * 0.55), ty - 0.04, dm.minZ - 0.05, 0.32)); }
  if (!(typeof FERRARI !== 'undefined' && FERRARI && c.type === 'sport')) {
    const g = new THREE.Group(), inner = new THREE.Group();
    inner.add(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 8, 20), WHEELMAT), new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.024, 0.024), WHEELMAT), new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 10).rotateX(Math.PI / 2), WHEELMAT));
    g.add(inner); g.position.set(dm.seatX, dm.seatY + 0.30, dm.seatZ + 0.40); g.rotation.x = 0.45; g.traverse(o => { o.userData.noShadow = true; }); c.body.add(g); cp.wheel = inner;
  }
  return cp;
}
function carLights(c, dt, hb, vf) {
  const cp = ensureCockpit(c), on = (c.brk > 0.15 || hb) ? 1 : 0, rev = vf < -0.4 ? 1 : 0;
  cp.br += ((on ? 0.95 : 0.1) - cp.br) * Math.min(1, dt * 18); cp.rv += ((rev ? 0.85 : 0) - cp.rv) * Math.min(1, dt * 12);
  for (const m of cp.red) m.material.opacity = cp.br; for (const m of cp.white) m.material.opacity = cp.rv;
  if (cp.wheel) cp.wheel.rotation.z = -c.steerA * 4.2;
}

// ----- the driver-side door (real hinged door on box cars; a painted door panel + dark opening on the 3D cars) -----
function doorInfo(c) {
  if (c._dinfo) return c._dinfo;
  const dm = carDims(c); let pivot, mesh, proxy = false, dl, dh;
  if (c.doors && c.doors.length) { const d = c.doors.find(d => d.sx > 0) || c.doors[0]; pivot = d.pivot; mesh = pivot.children[0]; }
  else {
    proxy = true; dl = Math.min(1.15, dm.L * 0.27); dh = Math.min(0.72, dm.maxY * 0.48);
    pivot = new THREE.Group(); pivot.position.set(dm.sideX + 0.012, 0.36 + dh / 2, dm.seatZ + dl * 0.45); pivot.visible = false;
    mesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, dh, dl).translate(0, 0, -dl / 2), new THREE.MeshStandardMaterial({ color: c.col != null ? c.col : 0x888888, roughness: 0.4, metalness: 0.3 }));
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.045, dh * 0.34, dl * 0.84).translate(0, dh * 0.3, -dl / 2), CARGLASS); win.userData.noShadow = true; pivot.add(mesh, win); c.body.add(pivot);
  }
  mesh.userData.noShadow = true; mesh.geometry.computeBoundingBox(); const bb = mesh.geometry.boundingBox; dl = bb.max.z - bb.min.z; dh = bb.max.y - bb.min.y;
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(dl * 0.92, dh * 0.95).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x14171c })); hole.position.set(dm.sideX - 0.004, pivot.position.y, pivot.position.z - dl / 2); hole.visible = false; hole.userData.noShadow = true; c.body.add(hole);
  return (c._dinfo = { pivot, proxy, hole, handle: new V3(bb.max.x, bb.min.y + dh * 0.72, bb.min.z + 0.12), inner: new V3(bb.min.x - 0.05, bb.min.y + dh * 0.72, bb.min.z + 0.14) });
}
function carDoorSet(c, ang) {
  const di = doorInfo(c);
  if (ang == null) { c.doorOv = null; di.pivot.rotation.y = 0; if (di.proxy) di.pivot.visible = false; di.hole.visible = false; return; }
  c.doorOv = ang; di.pivot.rotation.y = -ang; if (di.proxy) di.pivot.visible = ang > 0.02; di.hole.visible = ang > 0.04;
}
function doorPoint(c, inner) { const di = doorInfo(c); di.pivot.updateWorldMatrix(true, false); return (inner ? di.inner : di.handle).clone().applyMatrix4(di.pivot.matrixWorld); }
const carLocal = (c, x, y, z) => { c.body.updateWorldMatrix(true, false); return new V3(x, y, z).applyMatrix4(c.body.matrixWorld); };
const carGround = (c, x, z) => new V3(c.pos.x + x * Math.cos(c.h) + z * Math.sin(c.h), 0, c.pos.z - x * Math.sin(c.h) + z * Math.cos(c.h));

// ----- rig: two-bone IK for arms and legs on the soldier skeleton -----
function rigBones(s) {
  if (s.rig !== undefined) return s.rig;
  const r = s.root, g = n => r.getObjectByName('mixamorig' + n) || r.getObjectByName('mixamorig:' + n), B = {};
  for (const n of ['Hips', 'Spine', 'Spine1', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot']) { B[n] = g(n); if (!B[n]) return (s.rig = null); }
  r.updateMatrixWorld(true); const hp = new V3(), rp = new V3(); B.Hips.getWorldPosition(hp); r.getWorldPosition(rp); B.hipsH = Math.max(0.6, hp.y - rp.y); return (s.rig = B);
}
function ik2(up, lo, end, tgt, pole, w) {
  if (w <= 0.001) return;
  const S = new V3(), K = new V3(), E = new V3(); up.updateWorldMatrix(true, false); up.getWorldPosition(S); lo.updateWorldMatrix(true, false); lo.getWorldPosition(K); end.updateWorldMatrix(true, false); end.getWorldPosition(E);
  const l1 = S.distanceTo(K), l2 = K.distanceTo(E), d = tgt.clone().sub(S), d0 = d.length(); if (d0 < 1e-4 || l1 < 1e-4 || l2 < 1e-4) return;
  const dir = d.multiplyScalar(1 / d0), dist = Math.max(Math.abs(l1 - l2) + 0.01, Math.min(l1 + l2 - 0.005, d0));
  const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const pp = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (pp.lengthSq() < 1e-6) pp.set(0, 1, 0); pp.normalize();
  const elbow = S.clone().addScaledVector(dir, a).addScaledVector(pp, h), end2 = S.clone().addScaledVector(dir, dist), qa = up.quaternion.clone(), qb = lo.quaternion.clone();
  aimBone(up, elbow.clone().sub(S).normalize()); aimBone(lo, end2.sub(elbow).normalize());
  if (w < 0.999) { const qu = up.quaternion.clone(), ql = lo.quaternion.clone(); up.quaternion.copy(qa).slerp(qu, w); lo.quaternion.copy(qb).slerp(ql, w); up.updateMatrixWorld(true); }
}
// k = { sit 0..1 (legs in the seat), lean (bend forward), grip 0..1 (hands on the wheel), reach: { hand: 'L'|'R', target, w } }. Call AFTER mixer.update.
function carPose(s, c, k) {
  const B = rigBones(s); if (!B) return; const dm = carDims(c); c.body.updateWorldMatrix(true, false);
  const L2W = (x, y, z) => new V3(x, y, z).applyMatrix4(c.body.matrixWorld), D2W = (x, y, z) => new V3(x, y, z).transformDirection(c.body.matrixWorld);
  if (k.lean) { _qa.setFromAxisAngle(_AXX, k.lean * 0.5); B.Spine.quaternion.multiply(_qa); B.Spine1.quaternion.multiply(_qa); B.Spine.updateMatrixWorld(true); }
  if (k.sit > 0.001) { const sx = dm.seatX, sz = dm.seatZ, kp = D2W(0, 0.45, 1); ik2(B.LeftUpLeg, B.LeftLeg, B.LeftFoot, L2W(sx + 0.10, 0.17, sz + 0.50), kp, k.sit); ik2(B.RightUpLeg, B.RightLeg, B.RightFoot, L2W(sx - 0.10, 0.12, sz + 0.53), kp, k.sit); }
  const phi = c.steerA * 4.2, cx = dm.seatX, cy = dm.seatY + 0.30, cz = dm.seatZ + 0.40, T = 0.45, r = 0.19, cT = Math.cos(T), sT = Math.sin(T);
  const rim = th => L2W(cx + r * Math.cos(th), cy + r * Math.sin(th) * cT, cz + r * Math.sin(th) * sT), pL = D2W(0.7, -0.6, 0.1), pR = D2W(-0.7, -0.6, 0.1), rc = k.reach;
  if (k.grip > 0.001) {
    ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, rim(0.12 - phi), pL, k.grip * (rc && rc.hand === 'L' ? 1 - rc.w : 1));
    ik2(B.RightArm, B.RightForeArm, B.RightHand, rim(Math.PI - 0.12 - phi), pR, k.grip * (rc && rc.hand === 'R' ? 1 - rc.w : 1));
  }
  if (rc && rc.w > 0.001) { if (rc.hand === 'L') ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, rc.target, pL, rc.w); else ik2(B.RightArm, B.RightForeArm, B.RightHand, rc.target, pR, rc.w); }
}
const carDriverShown = c => carDims(c).maxY >= 1.15;
const carSc = c => Math.max(0.72, Math.min(1, (carDims(c).maxY - 0.2 - 0.58) / 0.82));
function seatLocal(c) { const dm = carDims(c), B = pmod && rigBones(pmod), sc = carSc(c); return new V3(dm.seatX, dm.seatY - (B ? B.hipsH : 0.93) * sc, dm.seatZ); }

// ----- who is sitting in a car right now, for the player model -----
function carSeatState() {
  const e = enter; if (e && !e.c.bike) {
    if (e.ph < 2) return { c: e.c, k: e.k, attached: false, visible: true };
    return { c: e.c, k: e.k, attached: true, visible: true, lp: e.lp, ly: e.ly, sc: carSc(e.c) };
  }
  if (leaving) { const l = leaving; return { c: l.c, k: l.k, attached: l.ph < 2, visible: true, lp: l.lp, ly: l.ly, sc: carSc(l.c) }; }
  if (inCar && !inCar.bike) return { c: inCar, k: { sit: 1, lean: 0, grip: 1, reach: null }, attached: true, visible: (tpv || RIDERS.inside) && !shopOpen && !A51.fly && carDriverShown(inCar), lp: seatLocal(inCar), ly: 0, sc: carSc(inCar) };
  return null;
}
function carAttachPmod(c) { if (pmod.root.parent !== c.body) c.body.add(pmod.root); }
function carDetachPmod() { if (pmod && pmod.root.parent !== scene) { pmod.root.parent && pmod.root.parent.updateWorldMatrix(true, false); const w = new V3(); pmod.root.getWorldPosition(w); scene.add(pmod.root); pmod.root.position.copy(w); pmod.root.scale.setScalar(1); } }

// ----- getting IN: walk to the door, bend, pull it open, step in, sit, pull it shut -----
function carEnterStep(e, dt) {
  const c = e.c, dm = carDims(c); ensureCockpit(c); doorInfo(c);
  const stand = d => carGround(c, dm.sideX + d, dm.seatZ + 0.02), seat = seatLocal(c), OPEN = 1.05;
  if (!e.k) e.k = { sit: 0, lean: 0, grip: 0, reach: null };
  if (e.ph === 0) {
    const tg = stand(0.5), dx = tg.x - P.pos.x, dz = tg.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.3 || e.t > 3) { e.ph = 1; e.t = 0; e.p0 = P.pos.clone(); e.face = c.h - Math.PI / 2; }
    else { const s = Math.min(d, 5 * dt); P.pos.x += dx / d * s; P.pos.z += dz / d * s; e.face = Math.atan2(dx, dz); }
  } else if (e.ph === 1) {                                   // reach for the handle and pull the door open
    const T = 1.0, u = Math.min(1, e.t / T), g = stand(0.5 - 0.2 * _sst(u / 0.35)); P.pos.x = g.x; P.pos.z = g.z; e.face = c.h - Math.PI / 2;
    const ang = OPEN * _sst((u - 0.3) / 0.7); if (ang > 0.02 && !e.s1) { e.s1 = 1; sfx('dooropen'); } carDoorSet(c, ang);
    e.k.lean = 0.45 * _sst(u / 0.4) * (1 - 0.4 * _sst((u - 0.7) / 0.3)); e.k.reach = { hand: 'R', target: doorPoint(c, false), w: _sst(u / 0.3) };
    if (e.t > T) { e.ph = 2; e.t = 0; carAttachPmod(c); e.lp = c.body.worldToLocal(new V3(P.pos.x, 0, P.pos.z)); e.ly = -Math.PI / 2; e.p0 = e.lp.clone(); }
  } else if (e.ph === 2) {                                   // step over the sill and sit down
    const T = 0.9, u = Math.min(1, e.t / T), s = _sst(u), m = new V3(dm.sideX + 0.02, 0, dm.seatZ);
    e.lp.set((1 - s) * (1 - s) * e.p0.x + 2 * s * (1 - s) * m.x + s * s * seat.x, seat.y * _sst(u * 1.15), (1 - s) * (1 - s) * e.p0.z + 2 * s * (1 - s) * m.z + s * s * seat.z);
    e.ly = -Math.PI / 2 * (1 - s); carDoorSet(c, OPEN);
    e.k.sit = _sst((u - 0.15) / 0.7); e.k.lean = 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.05)); e.k.grip = _sst((u - 0.55) / 0.45);
    e.k.reach = { hand: 'R', target: doorPoint(c, false), w: 1 - _sst(u / 0.4) };
    const w = new V3(e.lp.x, e.lp.y, e.lp.z).applyMatrix4(c.body.matrixWorld); P.pos.x = w.x; P.pos.z = w.z;
    if (e.t > T) { e.ph = 3; e.t = 0; }
  } else {                                                   // pull the door shut
    const T = 0.6, u = Math.min(1, e.t / T); carDoorSet(c, OPEN * (1 - u * u)); e.lp.copy(seat); e.ly = 0;
    e.k.sit = 1; e.k.lean = 0; e.k.grip = 1; e.k.reach = { hand: 'L', target: doorPoint(c, true), w: _sst(u / 0.25) * (1 - _sst((u - 0.75) / 0.25)) };
    if (e.t > T) { sfx('door'); carDoorSet(c, null); const w = new V3(seat.x, 0, seat.z).applyMatrix4(c.body.matrixWorld); P.pos.set(w.x, 0, w.z); enter = null; enterGo = true; toggleCar(); enterGo = false; c.doorT = 0; return; }
  }
}
function carEnterAbort(e) { const c = e.c; if (e.ph >= 2) { const w = carGround(c, carDims(c).sideX + 0.6, carDims(c).seatZ); carDetachPmod(); P.pos.set(w.x, 0, w.z); } carDoorSet(c, null); enter = null; }

// ----- getting OUT: door opens, step out, turn round and close it -----
function startLeave(c) {
  if (Math.abs(c.speed) > 7) { msg('Slow down to get out (S or Space)', 1600); return; }
  carDims(c); ensureCockpit(c); doorInfo(c); leaving = { c, t: 0, ph: 0, k: { sit: 1, lean: 0, grip: 1, reach: null }, lp: seatLocal(c), ly: 0, face: null }; c.hold = 1;
}
function updateLeave(dt) {
  const l = leaving, c = l.c, dm = carDims(c), seat = seatLocal(c), OPEN = 1.05; l.t += dt;
  if (c.dead && l.ph < 2) { l.ph = 2; l.t = 0; }
  if (l.ph === 0) {                                          // open the door from the inside
    const T = 0.5, u = Math.min(1, l.t / T); if (u > 0.2 && !l.s1) { l.s1 = 1; sfx('dooropen'); }
    carDoorSet(c, OPEN * _sst(u)); l.k.reach = { hand: 'L', target: doorPoint(c, true), w: _sst(u / 0.5) * (1 - _sst((u - 0.8) / 0.2)) }; l.lp.copy(seat); l.ly = 0;
    if (l.t > T) { l.ph = 1; l.t = 0; l.p0 = seat.clone(); }
  } else if (l.ph === 1) {                                   // swing out of the seat
    const T = 0.85, u = Math.min(1, l.t / T), s = _sst(u), m = new V3(dm.sideX + 0.02, 0, dm.seatZ), e1 = new V3(dm.sideX + 0.3, 0, dm.seatZ + 0.02);
    l.lp.set((1 - s) * (1 - s) * l.p0.x + 2 * s * (1 - s) * m.x + s * s * e1.x, l.p0.y * (1 - _sst(u * 1.2)), (1 - s) * (1 - s) * l.p0.z + 2 * s * (1 - s) * m.z + s * s * e1.z); l.ly = -Math.PI / 2 * s;
    l.k.sit = 1 - _sst((u - 0.2) / 0.7); l.k.lean = 0.5 * Math.sin(Math.PI * u); l.k.grip = 1 - _sst(u / 0.4); l.k.reach = null; carDoorSet(c, OPEN);
    if (l.t > T) { const g = carGround(c, dm.sideX + 0.3, dm.seatZ + 0.02); carDetachPmod(); pmod.root.position.set(g.x, 0, g.z); pmod.face = c.h - Math.PI / 2; l.face = c.h - Math.PI / 2; P.pos.set(g.x, 0, g.z); l.ph = 2; l.t = 0; l.k = { sit: 0, lean: 0, grip: 0, reach: null }; }
  } else {                                                   // step back and push the door shut
    const T = 0.7, u = Math.min(1, l.t / T), g = carGround(c, dm.sideX + 0.3 + 0.2 * _sst(u / 0.4), dm.seatZ + 0.02); P.pos.set(g.x, 0, g.z); l.face = c.h - Math.PI / 2;
    l.k.lean = 0.3 * _sst(u / 0.3) * (1 - _sst((u - 0.6) / 0.4)); l.k.reach = { hand: 'R', target: doorPoint(c, false), w: _sst(u / 0.3) * (1 - _sst((u - 0.8) / 0.2)) }; carDoorSet(c, OPEN * (1 - _sst((u - 0.25) / 0.6)));
    if (l.t > T) { sfx('door'); carDoorSet(c, null); c.speed = 0; c.hold = 0; c.doorT = 0; inCar = null; leaving = null; if (c.rider) c.rider.visible = false; stopEngine(); P.vel.set(0, 0, 0); P.yaw = c.h + Math.PI; P.pitch = 0; }
  }
}

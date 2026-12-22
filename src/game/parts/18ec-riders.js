// ---------- people inside cars, the driver's-eye camera and a working rear-view mirror ----------
function seatedPerson(seed, name, driver) {
  const o = genes(seed, WOMEN.has(name)), P0 = [], add = (w, h, d, x, y, z, c) => P0.push(cbox(w, h, d, x, y, z, c));
  add(0.44, 0.55, 0.26, 0, 0.92, -0.14, o.shirt); add(0.34, 0.34, 0.32, 0, 1.39, -0.12, o.skin); add(0.38, 0.1, 0.36, 0, 1.59, -0.13, o.hair);
  add(0.38, ['long', 'braids', 'ponytail'].includes(o.style) ? 0.55 : 0.28, 0.08, 0, ['long', 'braids', 'ponytail'].includes(o.style) ? 1.3 : 1.44, -0.3, o.hair);
  for (const x of [-0.08, 0.08]) add(0.05, 0.05, 0.02, x, 1.42, 0.05, 0x111111);
  for (const x of [-0.12, 0.12]) { add(0.17, 0.17, 0.5, x, 0.68, 0.14, o.pants); add(0.15, 0.4, 0.16, x, 0.5, 0.42, o.pants); }
  for (const x of [-0.27, 0.27]) { add(0.1, 0.12, 0.3, x, 0.98, 0, o.shirt); add(0.09, 0.09, 0.3, x * (driver ? 0.7 : 0.8), driver ? 0.95 : 0.82, 0.26, o.skin); }
  return new THREE.Mesh(mergeGeometries(P0, false), CITMAT);
}
function setOccupants(c, list) { // list: [{ seat: 0 driver | 1 front passenger | 2,3 sofa, seed, name }]
  if (c.occ) { c.body.remove(c.occ); c.occ.children.forEach(m => m.geometry.dispose()); c.occ = null; }
  if (!list.length || c.bike) return; const d = carDims(c), grp = (c.occ = new THREE.Group()), x = d.seatX;
  for (const p of list) { const m = seatedPerson(p.seed, p.name, p.seat === 0); m.position.set([x, -x, x, -x][p.seat], 0, d.seatZ - (p.seat > 1 ? 0.95 : 0)); grp.add(m); }
  c.body.add(grp);
}
const stranger = seat => { const name = pick(NAMES); return { seat, name, seed: name + Math.random() }; };
const RIDERS = { inside: false, look: 0, t: 0 };
const camBtn = document.createElement('button'); camBtn.textContent = '🎥 Inside view (I)';
camBtn.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:30;display:none;padding:8px 14px;border:0;border-radius:18px;background:#111c;color:#fff;font:600 13px sans-serif';
document.body.appendChild(camBtn);
const flipView = () => { RIDERS.inside = !RIDERS.inside; RIDERS.look = 0; };
camBtn.addEventListener('click', flipView);
addEventListener('keydown', e => { if (e.code === 'KeyI' && inCar && !/INPUT|TEXTAREA/.test(e.target.tagName)) flipView(); });
addEventListener('pointermove', e => { if (RIDERS.inside && inCar && (document.pointerLockElement || e.buttons)) RIDERS.look = Math.max(-2.4, Math.min(2.4, RIDERS.look - e.movementX * 0.005)); });
const mirrorRT = new THREE.WebGLRenderTarget(256, 80), mirrorCam = new THREE.PerspectiveCamera(32, 3.2, 0.5, 120);
const mirrorMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.13), new THREE.MeshBasicMaterial({ map: mirrorRT.texture, side: THREE.DoubleSide }));
mirrorMesh.scale.x = -1; mirrorMesh.rotation.y = Math.PI;
function ridersTick() {
  const c = inCar && !inCar.bike ? inCar : null;
  camBtn.style.display = c ? 'block' : 'none';
  if (c && c.occ && !c.keepOcc) setOccupants(c, []); // you took the wheel: the old driver gets out
  const on = !!c && RIDERS.inside && !leaving;
  const B = pmod && rigBones(pmod); if (B) B.Head.scale.setScalar(on ? 0.001 : 1);
  if (!on) { if (mirrorMesh.parent) mirrorMesh.parent.remove(mirrorMesh); return; }
  const d = carDims(c), h = c.h + RIDERS.look;
  const eye = carLocal(c, d.seatX, 1.52, d.seatZ - 0.04); cam.position.copy(eye); cam.lookAt(eye.x + Math.sin(h) * 5, eye.y - 0.7, eye.z + Math.cos(h) * 5);
  if (cam.fov !== 78) { cam.fov = 78; cam.updateProjectionMatrix(); }
  if (mirrorMesh.parent !== c.body) c.body.add(mirrorMesh); mirrorMesh.position.set(0.05, 1.68, d.seatZ + 0.6);
  if (++RIDERS.t % 4) return;
  const from = carLocal(c, 0, 1.6, d.seatZ - 1.7); mirrorCam.position.copy(from); mirrorCam.lookAt(from.x - Math.sin(c.h) * 8, 1.2, from.z - Math.cos(c.h) * 8);
  const old = ren.getRenderTarget(); ren.setRenderTarget(mirrorRT); ren.render(scene, mirrorCam); ren.setRenderTarget(old);
}

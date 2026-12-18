// ---------- distance culling: hides whole top-level scene objects that are far away (small props sooner than big buildings), so draw calls stay low ----------
const _cBox = new THREE.Box3(), _cSph = new THREE.Sphere(), CULL = { t: 0, n: 0, hid: 0 };
function cullInfo(c) {
  let u = c.userData._cu;
  if (u && u.k === c.children.length && (u.age++ < 600 || c.isMesh)) return u;
  _cBox.makeEmpty(); c.updateWorldMatrix(true, false);
  if (c.isMesh && c.geometry) { if (!c.geometry.boundingSphere) c.geometry.computeBoundingSphere(); _cSph.copy(c.geometry.boundingSphere).applyMatrix4(c.matrixWorld); }
  else { _cBox.setFromObject(c); if (_cBox.isEmpty()) return (c.userData._cu = { k: c.children.length, age: 0, skip: true }); _cBox.getBoundingSphere(_cSph); }
  return (c.userData._cu = { k: c.children.length, age: 0, cx: _cSph.center.x, cz: _cSph.center.z, r: Math.min(_cSph.radius, 500), px: c.position.x, pz: c.position.z });
}
function cullTick(dt) {
  CULL.t -= dt; if (CULL.t > 0) return; CULL.t = 0.25;
  const cx = cam.position.x, cz = cam.position.z, ch = scene.children; let hid = 0;
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i]; if (c.isLight || c === skyMesh || c.isInstancedMesh || c.userData.noCull || c.userData._glbHid || c.userData._vehLod || c.isCamera) continue;
    if (!c.visible && !c.userData._cul) continue;
    const u = cullInfo(c); if (u.skip) continue;
    const dx = cx - (u.cx + c.position.x - u.px), dz = cz - (u.cz + c.position.z - u.pz), d = Math.sqrt(dx * dx + dz * dz) - u.r;
    const lim = u.r > 40 ? 310 : u.r > 12 ? 250 : u.r > 3 ? 170 : 115;
    if (d > lim) { if (c.visible) { c.visible = false; c.userData._cul = 1; } hid++; }
    else if (c.userData._cul && d < lim - 8) { c.visible = true; c.userData._cul = 0; }
  }
  CULL.hid = hid;
}

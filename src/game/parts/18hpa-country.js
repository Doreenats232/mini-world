// ---------- NEW HARBOR: a second country you reach by plane (Quaternius Downtown City MegaKit, CC0). Airport in the NE corner of the home city.
// Own map far away (like the Moon/Mars), loaded only on the first trip. Instanced MegaKit buildings, walkers, traffic + police patrols, courier jobs.
const AIR = { x: 900, z: -900 }, FLIGHT_PRICE = 250;
const CY = { x: 0, z: 9000, pitch: 80, R: 2, half: 33, lim: 188, ready: 0, grp: null, keys: [], inst: [], types: null, walkers: [], cars: [], parked: [], job: null, t: 0, hudT: 0, refT: 0, jobs: 0, lx: 1e9, lz: 1e9, mk: null, doors: [], rooms: [], in: null };
PLN.harbor = { x: CY.x, z: CY.z, name: 'NEW HARBOR', country: 1, grp: null };
USEN.plair = 'buy a flight ticket to NEW HARBOR ($' + FLIGHT_PRICE + ')'; USEN.plcyret = 'fly home'; USEN.plcyjob = 'take a courier job'; USEN.plcydoor = 'enter the building'; USEN.plcyexit = 'leave the building';
let cyRngS = 99; const cyRng = () => { cyRngS = (cyRngS * 16807) % 2147483647; return cyRngS / 2147483647; };
function cySign(txt, w, h, x, y, z, ry, bg, fg, par, fs) {
  const t = mkTex(512, Math.round(512 * h / w), (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.font = 'bold ' + (fs || 56) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, W / 2, H / 2 + 3); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); m.rotation.y = ry; m.userData.noShadow = true; par.add(m); return m;
}
// MegaKit footprints measured from the source models (front = +z, origin baked to front-centre): w, depth d, height h, centre offset cx, front z zf
const CYT = [
  { f: 'Building_Large_2', w: 20.6, d: 16.6, h: 28, cx: 1.0, zf: 0.3 },
  { f: 'Building_Medium_2_001', w: 15, d: 13.1, h: 25, cx: 0, zf: 0.6 },
  { f: 'Building_Small_1', w: 12.4, d: 14.5, h: 17, cx: -1.0, zf: 2.3 },
];
const cyMatCache = new Map();
function cyMat(m) {
  if (cyMatCache.has(m)) return cyMatCache.get(m);
  const n = new THREE.MeshLambertMaterial({ map: m.map || null, color: m.color ? m.color.clone() : 0xffffff, transparent: !!m.transparent, opacity: m.opacity === undefined ? 1 : m.opacity, alphaTest: m.alphaTest || 0 });
  n.userData = { sharedMat: true }; cyMatCache.set(m, n); return n;
}
function cyLoadModel(file, cb) {
  const u = URL_CY['./assets/country/' + file + '.glb']; if (!u) return;
  const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
  gl.load(u, gltf => { try { gltf.scene.updateMatrixWorld(true); cb(gltf.scene); } catch (e) { console.warn('country model', file, e); } }, undefined, () => {});
}
function cyBake(scene0, par, cap, tweak) { // one InstancedMesh per sub-mesh, shared across every copy
  const parts = [];
  scene0.traverse(o => {
    if (!o.isMesh) return; const geo = o.geometry.clone(); for (const an of ['position', 'normal', 'uv']) { const at = geo.attributes[an]; if (at && !(at.array instanceof Float32Array)) { const f = new Float32Array(at.count * at.itemSize); for (let q = 0; q < at.count; q++) for (let c = 0; c < at.itemSize; c++) f[q * at.itemSize + c] = [at.getX, at.getY, at.getZ, at.getW][c].call(at, q); geo.setAttribute(an, new THREE.BufferAttribute(f, at.itemSize)); } } geo.applyMatrix4(o.matrixWorld); if (tweak) tweak(geo);
    const im = new THREE.InstancedMesh(geo, cyMat(o.material), cap); im.count = 0; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.userData.noShadow = true; par.add(im); parts.push(im);
  });
  return parts;
}
function cyBuild() {
  if (CY.ready) return; CY.ready = 1;
  const g = new THREE.Group(); g.position.set(CY.x, 0, CY.z); scene.add(g); CY.grp = g; PLN.harbor.grp = g;
  const P0 = CY.pitch, R = CY.R, span = R * P0 + 40;
  // ground, roads, sidewalk slabs
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), new THREE.MeshLambertMaterial({ color: 0x6f7a68 })); gm.rotation.x = -Math.PI / 2; gm.position.y = -0.02; gm.userData.noShadow = true; g.add(gm);
  const rg = [], sg = [];
  for (let k = -R; k <= R; k++) {
    const a = new THREE.PlaneGeometry(14, span * 2); a.rotateX(-Math.PI / 2); a.translate(k * P0, 0.03, 0); rg.push(a);
    const b = new THREE.PlaneGeometry(14, span * 2); b.rotateX(-Math.PI / 2); b.rotateY(Math.PI / 2); b.translate(0, 0.035, k * P0); rg.push(b);
  }
  const roads = new THREE.Mesh(mergeGeometries(rg, false), roadMat); roads.userData.noShadow = true; roads.receiveShadow = true; g.add(roads);
  for (let i = -R; i < R; i++) for (let j = -R; j < R; j++) { const s = new THREE.BoxGeometry(CY.half * 2, 0.16, CY.half * 2); s.translate(i * P0 + P0 / 2, 0.08, j * P0 + P0 / 2); sg.push(s); }
  const slabs = new THREE.Mesh(mergeGeometries(sg, false), new THREE.MeshLambertMaterial({ color: 0x9b9b98 })); slabs.userData.noShadow = true; slabs.receiveShadow = true; g.add(slabs);
  // street lamps at block corners (one instanced mesh)
  { const pole = new THREE.CylinderGeometry(0.09, 0.12, 6, 6); pole.translate(0, 3, 0); const head = new THREE.BoxGeometry(0.9, 0.18, 0.4); head.translate(0.35, 6.05, 0); const lg = mergeGeometries([pole, head], false);
    const spots = []; for (let i = -R; i < R; i++) for (let j = -R; j < R; j++) { const cx = i * P0 + P0 / 2, cz = j * P0 + P0 / 2; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) spots.push([cx + sx * 31.8, cz + sz * 31.8]); }
    const lm = new THREE.InstancedMesh(lg, new THREE.MeshLambertMaterial({ color: 0x2c3036 }), spots.length); const mm = new THREE.Matrix4();
    spots.forEach((p, i) => { mm.makeRotationY(0); mm.setPosition(p[0], 0.1, p[1]); lm.setMatrixAt(i, mm); }); lm.frustumCulled = false; lm.userData.noShadow = true; g.add(lm); }
  // buildings: 3 along the N and S edge of every block, one on each of the E and W edges, a small plaza in the middle
  CY.types = CYT.map(t => Object.assign({ parts: [] }, t)); CY.inst = [];
  const place = (ti, ox, oz, rot, bx, bz) => {
    const t = CYT[ti], m = new THREE.Matrix4().makeRotationY(rot); m.setPosition(ox, 0, oz);
    let x0, x1, z0, z1; const hw = t.w / 2;
    if (rot === 0) { x0 = ox - hw; x1 = ox + hw; z0 = oz - t.d; z1 = oz; } else if (rot > 3) { x0 = ox - hw; x1 = ox + hw; z0 = oz; z1 = oz + t.d; }
    else if (rot > 0) { x0 = ox - t.d; x1 = ox; z0 = oz - hw; z1 = oz + hw; } else { x0 = ox; x1 = ox + t.d; z0 = oz - hw; z1 = oz + hw; }
    const k = 'cyb' + CY.inst.length; solids.set(k, new THREE.Box3(new V3(CY.x + x0, 0, CY.z + z0), new V3(CY.x + x1, t.h, CY.z + z1))); CY.keys.push(k);
    CY.inst.push({ ti, m, x: ox, z: oz }); CY.doors.push({ kind: ti, ox, oz, fx: rot === 0 ? 0 : rot > 3 ? 0 : rot > 0 ? 1 : -1, fz: rot === 0 ? 1 : rot > 3 ? -1 : 0 });
  };
  const fill = (len, mins) => { const out = []; let rem = len; for (let n = 0; n < 6; n++) { const opts = CYT.map((t, i) => i).filter(i => CYT[i].w <= rem && CYT[i].w <= mins); if (!opts.length) break; const i = opts[Math.floor(cyRng() * opts.length)]; out.push(i); rem -= CYT[i].w + 0.3; } return out; };
  for (let i = -R; i < R; i++) for (let j = -R; j < R; j++) {
    const bx = i * P0 + P0 / 2, bz = j * P0 + P0 / 2, e = 28.5;
    for (const side of [1, -1]) { // S (+z) front faces +z, N (-z) rotated
      const list = fill(CY.half * 2 - 2, 99); const tot = list.reduce((s, q) => s + CYT[q].w + 0.3, 0); let cx = bx - tot / 2;
      for (const ti of list) { const t = CYT[ti]; place(ti, cx + t.w / 2, bz + side * e, side > 0 ? 0 : Math.PI, bx, bz); cx += t.w + 0.3; }
    }
    for (const side of [1, -1]) { const ti = cyRng() < 0.5 ? 1 : 2; place(ti, bx + side * e, bz, side > 0 ? Math.PI / 2 : -Math.PI / 2, bx, bz); }
    // plaza planters
    CY.mk = CY.mk || []; CY.mk.push([bx, bz]);
  }
  CYT.forEach((t, ti) => cyLoadModel(t.f, sc => { CY.types[ti].parts = cyBake(sc, g, CY.inst.filter(q => q.ti === ti).length + 1, geo => geo.translate(-t.cx, 0, -t.zf)); CY.lx = 1e9; }));
  // planters in the plaza of every block
  cyLoadModel('Prop_Planter_Single', sc => { const parts = cyBake(sc, g, CY.mk.length * 4, null); const mm = new THREE.Matrix4(); let n = 0; for (const [bx, bz] of CY.mk) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { mm.makeTranslation(bx + sx * 7, 0.16, bz + sz * 7); parts.forEach(p => p.setMatrixAt(n, mm)); n++; } parts.forEach(p => { p.count = n; p.instanceMatrix.needsUpdate = true; }); });
  // arrival plaza: airport kiosk with return flight desk + courier job board (block 0,0 -> centre 40,40)
  { const px = P0 / 2, pz = P0 / 2;
    const kb = new THREE.Mesh(new THREE.BoxGeometry(7, 3, 2.6), new THREE.MeshLambertMaterial({ color: 0x1f4e8c })); kb.position.set(px - 4.2, 1.5, pz - 1); g.add(kb); const kt = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.3, 3), new THREE.MeshLambertMaterial({ color: 0xe8eef5 })); kt.position.set(px - 4.2, 3.1, pz - 1); g.add(kt);
    cySign('✈ AIRPORT · FLY HOME', 6.4, 1.3, px - 4.2, 2.1, pz + 0.32, 0, '#0b2a52', '#ffffff', g, 44);
    const jb = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 2.2), new THREE.MeshLambertMaterial({ color: 0x8a5a1f })); jb.position.set(px + 4.4, 1.5, pz - 1); g.add(jb); const jt = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.3, 2.6), new THREE.MeshLambertMaterial({ color: 0xe8eef5 })); jt.position.set(px + 4.4, 3.1, pz - 1); g.add(jt);
    cySign('📦 COURIER JOBS', 4.6, 1.3, px + 4.4, 2.1, pz + 0.12, 0, '#4a2c0c', '#ffd27a', g, 40);
    solids.set('cyk1', new THREE.Box3(new V3(CY.x + px - 7.7, 0, CY.z + pz - 2.3), new V3(CY.x + px - 0.7, 3.2, CY.z + pz + 0.3))); solids.set('cyk2', new THREE.Box3(new V3(CY.x + px + 1.9, 0, CY.z + pz - 2.1), new V3(CY.x + px + 6.9, 3.2, CY.z + pz + 0.1))); CY.keys.push('cyk1', 'cyk2');
    const g1 = new THREE.Group(); g1.position.set(CY.x + px - 4.2, 0, CY.z + pz + 1.4); scene.add(g1); regUse(g1, 'plcyret', {}); CY.use1 = g1;
    const g2 = new THREE.Group(); g2.position.set(CY.x + px + 4.4, 0, CY.z + pz + 1.2); scene.add(g2); regUse(g2, 'plcyjob', {}); CY.use2 = g2; }
  cyBuildDoors(g); cyBuildRooms();
  g.visible = false;
}
// ----- enterable buildings: a door on every façade, three shared interiors (office / apartment / shop) -----
function cyBuildDoors(g) {
  const wood = [], frame = [];
  for (const d of CY.doors) {
    const a = Math.atan2(d.fx, d.fz);
    const w = new THREE.BoxGeometry(2, 2.8, 0.3); w.rotateY(a); w.translate(d.ox + d.fx * 0.25, 1.4, d.oz + d.fz * 0.25); wood.push(w);
    const f = new THREE.BoxGeometry(2.5, 3.2, 0.2); f.rotateY(a); f.translate(d.ox + d.fx * 0.1, 1.6, d.oz + d.fz * 0.1); frame.push(f);
    const ug = new THREE.Group(); ug.position.set(CY.x + d.ox + d.fx * 1.5, 0, CY.z + d.oz + d.fz * 1.5); scene.add(ug); regUse(ug, 'plcydoor', d); d.ug = ug;
  }
  const wm = new THREE.Mesh(mergeGeometries(wood, false), new THREE.MeshLambertMaterial({ color: 0x5a3a1f })), fm = new THREE.Mesh(mergeGeometries(frame, false), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
  for (const m of [wm, fm]) { m.userData.noShadow = true; g.add(m); }
}
function cyBuildRooms() {
  const W = 7, D = 6, H = 3.4, kinds = [
    { name: 'OFFICE', wall: 0xdfe3e8, floor: 0x62718a }, { name: 'APARTMENT', wall: 0xf1e5d1, floor: 0x9c7a52 }, { name: 'SHOP', wall: 0xe8d8c4, floor: 0x4f5560 }];
  kinds.forEach((k, ki) => {
    const rx = CY.x + 400 + ki * 30, rz = CY.z, r = new THREE.Group(); r.position.set(rx, 0, rz); scene.add(r);
    const B = (w, h, d, x, y, z, col) => { const m = bx(r, w, h, d, x, y, z, col); m.userData.noShadow = true; return m; };
    B(2 * W, 0.2, 2 * D, 0, -0.1, 0, k.floor); B(2 * W, 0.2, 2 * D, 0, H + 0.1, 0, 0xf4f4f4);
    B(2 * W, H, 0.3, 0, H / 2, -D, k.wall); B(2 * W, H, 0.3, 0, H / 2, D, k.wall); B(0.3, H, 2 * D, -W, H / 2, 0, k.wall); B(0.3, H, 2 * D, W, H / 2, 0, k.wall);
    B(2 * W, 0.15, 0.32, 0, 0.08, -D + 0.02, 0x8a8f98); B(2 * W, 0.15, 0.32, 0, 0.08, D - 0.02, 0x8a8f98);
    for (const lx of [-4, 0, 4]) { const pn = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 1), new THREE.MeshBasicMaterial({ color: 0xfffbe8 })); pn.position.set(lx, H - 0.05, 0); pn.userData.noShadow = true; r.add(pn); }
    for (const [x0, x1, z0, z1] of [[-W - 0.2, W + 0.2, -D - 0.2, -D + 0.2], [-W - 0.2, W + 0.2, D - 0.2, D + 0.2], [-W - 0.2, -W + 0.2, -D, D], [W - 0.2, W + 0.2, -D, D]]) { const key = 'cyr' + ki + '_' + CY.keys.length; solids.set(key, new THREE.Box3(new V3(rx + x0, 0, rz + z0), new V3(rx + x1, H, rz + z1))); CY.keys.push(key); }
    const put = (type, x, z, rot) => { const f = new THREE.Group(); mkFurn(type, f); f.position.set(x, 0, z); f.rotation.y = rot; f.traverse(o => { o.userData.noShadow = true; }); r.add(f); return f; };
    const PI = Math.PI, desk = (x, z) => { put('table', x, z, 0); put('chair', x, z + 1.2, PI); };
    if (ki === 0) { put('rug', 0, 0, 0); for (const x of [-4.5, 0, 4.5]) { desk(x, -1.5); desk(x, 2.2); } for (const x of [-5.2, -2.6, 0, 2.6, 5.2]) put('shelf', x, -D + 0.95, 0); put('plant', -6.2, -4.8, 0); put('plant', 6.2, -4.8, 0); put('plant', 6.2, 3.5, 0); put('lamp', -6.2, 3.5, 0); }
    else if (ki === 1) { put('rug', 0, 0.5, 0); const bd = put('bed', -5, -D + 1.05, 0); const bu = new THREE.Group(); bu.position.set(rx - 5, 0, rz - D + 2.4); scene.add(bu); regUse(bu, 'bed', {}); put('lamp', -3.6, -D + 0.7, 0); put('table', 2, 1.5, 0); put('chair', 0.7, 1.5, PI / 2); put('chair', 3.3, 1.5, -PI / 2); put('fridge', 3.2, -D + 0.7, 0); put('stove', 4.6, -D + 0.7, 0); put('sink', 6, -D + 0.7, 0); put('plant', -6.2, 4.5, 0); put('plant', 6.2, 4.5, 0); put('shelf', -6.2, 1, PI / 2); }
    else { for (const x of [-5.6, -3.4, -1.2, 1.2, 3.4, 5.6]) put('shelf', x, -D + 0.95, 0); put('shelf', -6.3, -1, PI / 2); put('shelf', -6.3, 2.2, PI / 2); put('table', 3, 1.2, 0); put('table', 4.8, 1.2, 0); put('chair', 3.9, 2.5, PI); put('plant', 6.2, -4.6, 0); put('plant', 6.2, 4.6, 0); put('rug', 0, 1.5, 0); }
    // exit door in the south wall
    B(1.7, 2.7, 0.12, 0, 1.35, D - 0.2, 0x5a3a1f); const fr = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3, 0.1), new THREE.MeshBasicMaterial({ color: 0xffd27a })); fr.position.set(0, 1.5, D - 0.12); fr.userData.noShadow = true; r.add(fr);
    cySign('EXIT · ' + k.name, 3.2, 0.5, 0, 3.05, D - 0.3, Math.PI, '#222b3a', '#ffd27a', r, 36);
    const eg = new THREE.Group(); eg.position.set(rx, 0, rz + D - 1.2); scene.add(eg); regUse(eg, 'plcyexit', {});
    CY.rooms[ki] = { x: rx, z: rz };
  });
}
function cyRefresh() { // show only the buildings near the player (draws stay low, triangles bounded)
  if (!CY.types) return; const rad = GQ.cur === 'low' ? 88 : 112, px = P.pos.x - CY.x, pz = P.pos.z - CY.z, r2 = rad * rad;
  CY.types.forEach((t, ti) => { if (!t.parts.length) return; let n = 0; const cap = t.parts[0].instanceMatrix.count;
    for (const q of CY.inst) { if (q.ti !== ti) continue; const dx = q.x - px, dz = q.z - pz; if (dx * dx + dz * dz > r2 || n >= cap) continue; for (const p of t.parts) p.setMatrixAt(n, q.m); n++; }
    for (const p of t.parts) { p.count = n; p.instanceMatrix.needsUpdate = true; } });
  CY.lx = P.pos.x; CY.lz = P.pos.z;
}
// ----- people, traffic, police -----
function cyPerim(s, half) { const L = half * 8; s = ((s % L) + L) % L; const q = Math.floor(s / (half * 2)), u = s - q * half * 2; if (q === 0) return [-half + u, -half]; if (q === 1) return [half, -half + u]; if (q === 2) return [half - u, half]; return [-half, half - u]; }
function cySpawn() {
  cyClean(); const P0 = CY.pitch, R = CY.R;
  const blocks = []; for (let i = -R; i < R; i++) for (let j = -R; j < R; j++) blocks.push([i * P0 + P0 / 2, j * P0 + P0 / 2]);
  for (let n = 0; n < 16; n++) { const b = blocks[Math.floor(cyRng() * blocks.length)], o = outfit(['shopper', 'jogger', 'vendor', 'worker', 'citizen'][n % 5]), M = mkCitizenModel(o); M.g.position.set(CY.x + b[0], 0, CY.z + b[1]); scene.add(M.g); CY.walkers.push({ M, bx: b[0], bz: b[1], s: cyRng() * 248, dir: cyRng() < 0.5 ? 1 : -1, sp: o.shirt && n % 5 === 1 ? 3.2 : 1.3 + cyRng() * 0.5, ph: cyRng() * 6, half: 30.6 }); }
  const cols = [0xd62828, 0x2a9d8f, 0xf4a261, 0x264653, 0xe9c46a, 0x6d597a, 0xffffff];
  const lanes = [['sedan_sports', 0], ['suv', 1], ['taxi', 2], ['delivery', 3], ['hatch', 4], ['police', 5], ['police', 6]];
  lanes.forEach(([type, n]) => { const b = blocks[(n * 5 + 3) % blocks.length], s = n * 37 % 280, c = mkCar(CY.x + b[0], CY.z + b[1], 0, cols[n % cols.length], false, type, false); c.cy = { bx: b[0], bz: b[1], s, sp: type === 'police' ? 9 : 7 + n % 3, half: 36.5, pol: type === 'police' }; CY.cars.push(c); });
  for (let n = 0; n < 6; n++) { const b = blocks[(n * 7 + 1) % blocks.length], side = n % 2 ? 1 : -1, c = mkCar(CY.x + b[0] + side * 34.6, CY.z + b[1] - 10 + n * 4, side > 0 ? 0 : Math.PI, cols[(n + 2) % cols.length], false, ['sedan', 'suv', 'hatch', 'sedan_sports'][n % 4], false); CY.parked.push(c); }
}
function cyClean() {
  CY.in = null;
  for (const w of CY.walkers) scene.remove(w.M.g); CY.walkers.length = 0;
  for (const c of CY.cars.concat(CY.parked)) { if (inCar === c) continue; try { removeCar(c); } catch (e) { scene.remove(c.mesh); } } CY.cars.length = 0; CY.parked.length = 0;
  if (CY.job && CY.job.m && CY.grp) CY.grp.remove(CY.job.m); CY.job = null;
}
function cyTick(dt) {
  CY.t += dt; const D = PLN.harbor;
  if (Math.hypot(P.pos.x - CY.x, P.pos.z - CY.z) > 600) { planetLeave(true); return; }
  const lim = CY.lim; if (!CY.in && Math.abs(P.pos.x - CY.x) > lim) P.pos.x = CY.x + Math.sign(P.pos.x - CY.x) * lim; if (!CY.in && Math.abs(P.pos.z - CY.z) > lim) P.pos.z = CY.z + Math.sign(P.pos.z - CY.z) * lim;
  scene.fog.near = 55; scene.fog.far = GQ.cur === 'low' ? 130 : 160;
  CY.refT -= dt; if (CY.refT <= 0 || Math.hypot(P.pos.x - CY.lx, P.pos.z - CY.lz) > 8) { CY.refT = 0.5; cyRefresh(); }
  // walkers
  for (const w of CY.walkers) { w.s += w.dir * w.sp * dt; const p = cyPerim(w.s, w.half), q = cyPerim(w.s + w.dir * 1, w.half), x = CY.x + w.bx + p[0], z = CY.z + w.bz + p[1], near = Math.hypot(x - P.pos.x, z - P.pos.z) < 80; w.M.g.visible = near; if (!near) continue;
    w.M.g.position.set(x, 0, z); w.M.g.rotation.y = Math.atan2(q[0] - p[0], q[1] - p[1]); const a = Math.sin(CY.t * w.sp * 4 + w.ph) * 0.6; w.M.aL.rotation.x = a; w.M.aR.rotation.x = -a; w.M.lL.rotation.x = -a; w.M.lR.rotation.x = a; }
  // traffic loops (stop if the player took the wheel)
  for (const c of CY.cars) { const d = c.cy; if (inCar === c) { d.off = 1; continue; } if (d.off) continue; d.s += d.sp * dt; const p = cyPerim(d.s, d.half), q = cyPerim(d.s + 3, d.half), x = CY.x + d.bx + p[0], z = CY.z + d.bz + p[1], h = Math.atan2(q[0] - p[0], q[1] - p[1]);
    let dh = h - c.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); c.h += dh * Math.min(1, dt * 6); c.pos.set(x, 0, z); c.mesh.position.set(x, 0, z); c.mesh.rotation.y = c.h; c.speed = d.sp; }
  // courier job
  const j = CY.job; if (j) { j.left -= dt; const dx = j.x - P.pos.x, dz = j.z - P.pos.z, dist = Math.hypot(dx, dz); j.m.rotation.y += dt; j.m.children[1].scale.setScalar(1 + 0.15 * Math.sin(CY.t * 5));
    if (dist < 4.5) { const bonus = j.left > 0 ? 100 : 0, pay = j.pay + bonus; money += pay; CY.jobs++; hud(); sfx('click'); msg('📦 Delivered! +$' + pay + (bonus ? ' (on-time bonus $100)' : ''), 3200); CY.grp.remove(j.m); CY.job = null; }
    else if (j.left < -90) { msg('📦 Delivery cancelled (too late). Take another job at the board', 3200); CY.grp.remove(j.m); CY.job = null; } }
  CY.hudT -= dt; if (CY.hudT <= 0) { CY.hudT = 0.25; let t = '🏙 NEW HARBOR'; if (CY.job) { const dist = Math.round(Math.hypot(CY.job.x - P.pos.x, CY.job.z - P.pos.z)), l = Math.max(0, Math.ceil(CY.job.left)); t += '   ·   📦 ' + dist + ' m   ·   ⏱ ' + Math.floor(l / 60) + ':' + String(l % 60).padStart(2, '0') + '   ·   $' + CY.job.pay; } else t += '   ·   📦 jobs at the kiosk by the airport desk'; plHud.textContent = t; plHud.style.background = '#1a2430'; }
}
function cyJob() {
  if (CY.job) return msg('📦 You already have a delivery. Follow the green beam', 2500);
  const P0 = CY.pitch, R = CY.R; let x, z, d; for (let n = 0; n < 20; n++) { const i = Math.floor(cyRng() * R * 2) - R, jj = Math.floor(cyRng() * R * 2) - R, bx = i * P0 + P0 / 2, bz = jj * P0 + P0 / 2, p = cyPerim(cyRng() * 248, 30.6); x = CY.x + bx + p[0]; z = CY.z + bz + p[1]; d = Math.hypot(x - P.pos.x, z - P.pos.z); if (d > 90) break; }
  const m = new THREE.Group(), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 60, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0x33ff88, transparent: true, opacity: 0.35, depthWrite: false, fog: false })); beam.position.y = 30; m.add(beam);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshLambertMaterial({ color: 0xc58a3a })); box.position.y = 1.6; m.add(box); m.position.set(x - CY.x, 0, z - CY.z); CY.grp.add(m);
  CY.job = { x, z, m, pay: 150 + Math.round(d * 1.3), left: Math.round(d / 4.2 + 25) }; msg('📦 Delivery accepted: follow the green beam. Run, or grab a car (E)!', 4200);
}
function cyUse(f, o) {
  if (f === 'plair') { if (PL.launch || PL.on) return; if (money < FLIGHT_PRICE) return msg('✈ Ticket to NEW HARBOR costs $' + FLIGHT_PRICE + '. Earn money with jobs first (G / phone)', 3500); money -= FLIGHT_PRICE; hud(); PL.launch = { t: 0, done: 0, go: () => cyGo(), a: '✈ Boarding… takeoff', b: '🛬 Landing in NEW HARBOR' }; msg('🎫 Ticket bought', 1500); }
  else if (f === 'plcyret') { if (PL.launch) return; PL.launch = { t: 0, done: 0, go: () => planetLeave(), a: '✈ Flying home…', b: '🛬 Landing at the home airport' }; }
  else if (f === 'plcyjob') cyJob();
  else if (f === 'plcydoor') cyEnter(o);
  else if (f === 'plcyexit') cyExit();
}
function cyEnter(d) {
  if (inCar) return msg('Get out of the car first', 1800); const R = CY.rooms[d.kind]; if (!R) return;
  CY.in = d; P.pos.set(R.x, 0.5, R.z + 2.2); P.vel.set(0, 0, 0); P.yaw = 0; P.pitch = 0; sfx('click'); msg('🚪 ' + ['Office', 'Apartment', 'Shop'][d.kind] + ' · press E at the exit door to leave', 3200);
}
function cyExit() {
  const d = CY.in; if (!d) return; CY.in = null; P.pos.set(CY.x + d.ox + d.fx * 3.4, 0.5, CY.z + d.oz + d.fz * 3.4); P.vel.set(0, 0, 0); P.yaw = Math.atan2(-d.fx, -d.fz); P.pitch = 0; CY.lx = 1e9; sfx('click'); msg('Back on the street', 1500);
}
function cyGo() {
  cyBuild(); PL.ret = new V3(AIR.x, 0.5, AIR.z - 12); if (wanted) { wanted = 0; clearCops(); hudStars(); } try { setWeather('clear'); } catch (e) {}
  PL.on = 1; PL.id = 'harbor'; GRAV = 28; PL.jv = 11; CY.grp.visible = true; CY.lx = 1e9; cySpawn();
  P.pos.set(CY.x + CY.pitch / 2, 0.5, CY.z + CY.pitch / 2 + 6); P.vel.set(0, 0, 0); P.yaw = Math.PI; P.pitch = 0; $('mini').style.display = 'none'; plHud.style.display = 'block'; CY.hudT = 0;
  msg('🛬 Welcome to NEW HARBOR! Earn money with courier jobs at the kiosk by the airport desk', 5000);
}
// ----- home-city airport (north-east corner) -----
const airGrp = new THREE.Group(); airGrp.position.set(AIR.x, 0, AIR.z); scene.add(airGrp);
{ const mat = c => new THREE.MeshLambertMaterial({ color: c }), box = (w, h, d, x, y, z, c, par) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.userData.noShadow = true; (par || airGrp).add(m); return m; };
  box(150, 0.12, 200, 0, 0.06, 40, 0x3a3d42); for (let i = 0; i < 9; i++) box(1.2, 0.14, 9, 0, 0.1, -40 + i * 20, 0xf2f2f2);
  const tm = box(40, 10, 14, 0, 5, -30, 0xdfe6ee); box(38, 3.4, 0.3, 0, 5.6, -22.9, 0x4a98c9); box(42, 0.6, 16, 0, 10.3, -30, 0x8a96a3);
  cySign('✈ INTERNATIONAL AIRPORT', 20, 2.6, 0, 8.4, -22.85, 0, '#0b2a52', '#ffffff', airGrp, 44);
  box(4, 22, 4, 26, 11, -34, 0xcfd6de); box(8, 4, 8, 26, 24, -34, 0x4a98c9); box(9, 0.6, 9, 26, 26.3, -34, 0x8a96a3);
  const fus = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 40, 12), mat(0xf4f6f8)); fus.rotation.x = Math.PI / 2; fus.position.set(-24, 3.4, 24); fus.userData.noShadow = true; airGrp.add(fus);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(2.3, 6, 12), mat(0xf4f6f8)); nose.rotation.x = Math.PI / 2; nose.position.set(-24, 3.4, 47); airGrp.add(nose);
  box(40, 0.5, 7, -24, 2.6, 26, 0xdde3e9); box(0.6, 8, 6, -24, 8, 5, 0x1a4f9c); box(14, 0.5, 4, -24, 5.5, 6, 0xdde3e9);
  solids.set('airterm', new THREE.Box3(new V3(AIR.x - 20, 0, AIR.z - 37), new V3(AIR.x + 20, 11, AIR.z - 23))); solids.set('airtow', new THREE.Box3(new V3(AIR.x + 24, 0, AIR.z - 36), new V3(AIR.x + 28, 22, AIR.z - 32))); }
const airDesk = new THREE.Group(); airDesk.position.set(AIR.x, 0, AIR.z - 19); scene.add(airDesk); regUse(airDesk, 'plair', {});
{ const m = new THREE.Mesh(new THREE.BoxGeometry(5, 1.2, 1.6), new THREE.MeshLambertMaterial({ color: 0x1f4e8c })); m.position.y = 0.6; airDesk.add(m); cySign('🎫 TICKETS · NEW HARBOR $' + FLIGHT_PRICE, 5.6, 1.2, 0, 2, 0, 0, '#0b2a52', '#ffd27a', airDesk, 32); }
EXTRA_PLACES.push({ x: AIR.x, z: AIR.z - 12, type: 'airport', name: 'AIRPORT ✈ NEW HARBOR', b: null });
function cyAirTick() { const d = Math.hypot(P.pos.x - AIR.x, P.pos.z - AIR.z); airGrp.visible = d < 420 && !PL.on; airDesk.visible = airGrp.visible; }

// ---------- structured cars: hollow body with seats, sofa, dashboard, mirrors, engine bay and boot, sized for people ----------
const CARSEE = new THREE.MeshStandardMaterial({ color: 0x9fc4dd, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
const CARSPEC = { sedan: [4.6, 2.1, 1.85, 0.8], hatch: [4.1, 2.05, 1.88, 0.3], suv: [4.8, 2.2, 2.05, 0.35], sport: [4.5, 2.1, 1.72, 0.8] }; // length, width, roof height, boot
const BIGCAR = ['ambulance', 'firetruck', 'delivery', 'delivery_flat', 'van', 'truck', 'truck_flat', 'garbage'];
function mkStructCar(typeName, col) {
  const big = BIGCAR.includes(typeName), k = typeName === 'sport' || typeName === 'race' ? 'sport' : CARSPEC[typeName] ? typeName : big || /suv|tractor/.test(typeName) ? 'suv' : 'sedan';
  let [L, W, top] = CARSPEC[k]; if (big) { L = 5.6; top = 2.15; }
  const wr = k === 'suv' ? 0.46 : 0.39, fl = 0.4, belt = 1.08, sz = -(L / 2 - 0.85) * 0.08, ws = sz + 0.9, back = big ? sz - 0.75 : Math.max(-L / 2 + CARSPEC[k][3], sz - 1.55);
  const g = new THREE.Group(), bodyG = new THREE.Group(), body = [], glass = [], head = [], tail = [];
  const b = (w, h, d, x, y, z, c, list = body) => list.push(cbox(w, h, d, x, y, z, c));
  const hx = W / 2 - 0.05, cl = 0x2b2d31, seat = 0x6b4a36, mid = (ws + back) / 2, len = ws - back;
  b(W, 0.1, L, 0, fl - 0.05, 0, 0x1c1d20);                                                    // floor
  for (const s of [-1, 1]) {
    b(0.1, belt - fl, L / 2 - ws, s * hx, (belt + fl) / 2, (L / 2 + ws) / 2, col);           // front wing
    b(0.1, belt - fl, sz - 0.5 - (-L / 2), s * hx, (belt + fl) / 2, (sz - 0.5 - L / 2) / 2, col); // rear quarter
    b(0.1, 0.12, len, s * hx, fl + 0.06, mid, col);                                           // sill
    for (const [z, rot] of [[ws, -0.5], [sz - 0.45, 0], [back, 0.25]]) { const p = cbox(0.08, top - belt, 0.09, 0, 0, 0, col); p.rotateX(rot); p.translate(s * (hx - 0.05), (top + belt) / 2, z - (rot < 0 ? 0.2 : rot > 0 ? -0.08 : 0)); body.push(p); }
    b(0.02, top - belt - 0.1, len - 0.5, s * (hx - 0.03), (top + belt) / 2, mid - 0.15, 0x9fc4dd, glass);
    b(0.2, 0.14, 0.1, s * (W / 2 + 0.1), belt + 0.08, ws - 0.15, col); b(0.16, 0.1, 0.02, s * (W / 2 + 0.1), belt + 0.08, ws - 0.21, 0xd8e8f2); // side mirrors
    b(0.44, 0.16, 0.06, s * (W / 2 - 0.32), 0.82, L / 2 + 0.01, 0xfff4c2, head); b(0.44, 0.15, 0.06, s * (W / 2 - 0.32), 0.82, -L / 2 - 0.01, 0xaa2222, tail);
    // front seats: cushion, back, headrest
    const x = s * W * 0.24; b(0.56, 0.14, 0.55, x, 0.56, sz, seat); b(0.56, 0.72, 0.13, x, 0.96, sz - 0.33, seat); b(0.3, 0.2, 0.11, x, 1.43, sz - 0.35, seat);
    b(0.1, 0.14, len - 0.6, s * (hx - 0.1), 0.82, mid - 0.1, 0x3b3d42);                       // armrest
  }
  if (!big) { b(W - 0.25, 0.18, 0.55, 0, 0.56, sz - 0.95, seat); b(W - 0.25, 0.7, 0.16, 0, 0.98, sz - 1.27, seat); for (const x of [-0.5, 0.5]) b(0.3, 0.18, 0.12, x, 1.41, sz - 1.28, seat); } // rear sofa
  b(W - 0.1, 0.09, len - 0.45, 0, top, mid - 0.12, col);                                      // roof
  b(W - 0.2, top - belt, 0.02, 0, (top + belt) / 2, ws - 0.2, 0x9fc4dd, glass);               // windscreen
  b(W - 0.2, top - belt - 0.15, 0.02, 0, (top + belt) / 2, back + 0.05, 0x9fc4dd, glass);
  b(W - 0.15, 0.24, 0.3, 0, belt - 0.14, ws - 0.14, cl); b(0.5, 0.14, 0.02, W * 0.24, belt - 0.1, ws - 0.3, 0x0d2b3a); // dashboard and screen
  b(0.34, 0.14, 0.22, 0, belt - 0.12, ws - 0.33, cl); b(0.22, 0.2, 0.8, 0, 0.5, sz + 0.1, cl); b(0.05, 0.16, 0.05, 0, 0.68, sz + 0.3, 0x999999); // radio, console, gear stick
  for (const x of [0.3, 0.62]) b(0.1, 0.16, 0.04, x, fl + 0.14, ws - 0.2, 0x777777);          // pedals
  // nose and engine bay (under the hinged bonnet)
  b(W, 0.62, 0.1, 0, 0.72, L / 2 - 0.03, col); b(W - 0.2, 0.62, 0.08, 0, 0.72, ws + 0.02, 0x222326);
  const ez = (ws + L / 2) / 2; b(0.75, 0.38, 0.6, 0, 0.66, ez, 0x70757c); for (let i = -1; i <= 1; i++) b(0.55, 0.07, 0.12, 0, 0.89, ez + i * 0.18, 0x35383d);
  b(W - 0.5, 0.45, 0.07, 0, 0.7, L / 2 - 0.16, 0x1b1c1f); b(0.3, 0.26, 0.34, -W / 2 + 0.3, 0.72, ez, 0x14161a); b(0.07, 0.05, 0.07, -W / 2 + 0.24, 0.88, ez, 0xd62828);
  b(0.18, 0.22, 0.18, W / 2 - 0.3, 0.76, ez - 0.2, 0xe8e8e0); b(0.1, 0.05, 0.1, W / 2 - 0.3, 0.9, ez - 0.2, 0x2a6fd6); b(0.09, 0.09, L / 2 - ez - 0.3, 0.22, 0.86, (ez + L / 2) / 2, 0x101010);
  // tail and boot tub (spare tyre, tool box)
  b(W, 0.62, 0.1, 0, 0.72, -L / 2 + 0.03, col);
  if (big) b(W, top - fl, back + L / 2 - 0.1, 0, (top + fl) / 2, (back - L / 2) / 2, typeName === 'firetruck' ? 0xc0261c : typeName === 'garbage' ? 0x3a7d44 : 0xeeeeee);
  else { const bl = back + L / 2; b(W - 0.3, 0.04, bl - 0.1, 0, 0.52, -L / 2 + bl / 2, 0x3a3c40); b(0.4, 0.1, Math.min(0.4, bl - 0.15), -0.4, 0.58, -L / 2 + bl / 2, 0x111111); b(0.3, 0.16, Math.min(0.25, bl - 0.2), 0.45, 0.62, -L / 2 + bl / 2, 0xc0392b); }
  b(W + 0.05, 0.22, 0.16, 0, 0.52, L / 2, 0x222222); b(W + 0.05, 0.22, 0.16, 0, 0.52, -L / 2, 0x222222);
  if (typeName === 'taxi') b(0.55, 0.16, 0.25, 0, top + 0.12, mid, 0xffe14d);
  if (typeName === 'police' || typeName === 'ambulance') { b(0.4, 0.13, 0.22, -0.25, top + 0.1, mid, 0x2563eb); b(0.4, 0.13, 0.22, 0.25, top + 0.1, mid, 0xe11d1d); }
  const mk = (list, mat) => bodyG.add(new THREE.Mesh(mergeGeometries(list, false), mat));
  mk(body, CARBODY); mk(glass, CARSEE); mk(head, CARHEAD); mk(tail, CARTAIL); g.add(bodyG);
  const mkP = (geo, px, py, pz) => { const p = new THREE.Group(); p.position.set(px, py, pz); p.add(new THREE.Mesh(geo, CARBODY)); bodyG.add(p); return p; };
  const hl = L / 2 - ws, hood = mkP(cgeo(new THREE.BoxGeometry(W - 0.06, 0.09, hl), 0, 0, hl / 2, col), 0, belt, ws);
  const tl = big ? 0.2 : back + L / 2, trunk = mkP(cgeo(new THREE.BoxGeometry(W - 0.06, 0.09, tl), 0, 0, -tl / 2, col), 0, belt, -L / 2 + tl);
  const doors = [-1, 1].map(sx => ({ sx, pivot: mkP(cgeo(new THREE.BoxGeometry(0.09, belt - fl - 0.1, 1.15), 0, 0, -0.575, col), sx * (hx + 0.01), (belt + fl + 0.1) / 2, sz + 0.65) }));
  const wheels = [];
  for (const [sx, s2, front] of [[-1, 1, 1], [1, 1, 1], [-1, -1, 0], [1, -1, 0]]) {
    const parts = [[wr, 0.3, 0x151515, 16], [wr * 0.6, 0.32, 0xb8bcc2, 10], [wr * 0.2, 0.34, 0x555a60, 6]].map(([r, t, c, n]) => cgeo(new THREE.CylinderGeometry(r, r, t, n).rotateZ(Math.PI / 2), 0, 0, 0, c));
    const spin = new THREE.Group(), pivot = new THREE.Group(); spin.add(new THREE.Mesh(mergeGeometries(parts, false), CARBODY));
    pivot.position.set(sx * (W / 2 - 0.06), wr, s2 * (L / 2 - 0.85)); pivot.add(spin); g.add(pivot); wheels.push({ pivot, spin, front });
  }
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 6).rotateX(-Math.PI / 2).translate(0, 0.05, L / 2 + 3.3), CARBEAM), new THREE.Mesh(new THREE.PlaneGeometry(W + 0.5, L + 0.5).rotateX(-Math.PI / 2).translate(0, 0.045, 0), CARSHADOW));
  CAR_TYPES[typeName] = { ...(CAR_TYPES[typeName] || CAR_TYPES.sedan), L, W, hoodL: hl };
  return { g, body: bodyG, wheels, wr, hood, trunk, doors };
}

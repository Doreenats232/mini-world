// ---------- walls are solid for people, they path through doorways, and they really live at home ----------
let navList = [], navAt = -1;
function navBoxes() { // walls, closed-off pieces and furniture near the player (doors are left open: people open them)
  const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()); if (now - navAt < 500 && navAt >= 0) return navList; navAt = now; navList = [];
  for (const b of buildings) { if (Math.abs(b.x - P.pos.x) > 170 || Math.abs(b.z - P.pos.z) > 170) continue;
    const L = []; for (const x of b.boxes) if (x.min.y < 1.6 && x.max.y > 0.3) L.push(x);
    if (b.int && b.int.furn) L.push(...b.int.furn);
    navList.push({ x0: b.x - b.w / 2 - 1, x1: b.x + b.w / 2 + 1, z0: b.z - b.d / 2 - 1, z1: b.z + b.d / 2 + 1, L });
  }
  return navList;
}
function navHit(x, z, R = 0.3) {
  for (const g of navBoxes()) { if (x < g.x0 || x > g.x1 || z < g.z0 || z > g.z1) continue; for (const b of g.L) if (x + R > b.min.x && x - R < b.max.x && z + R > b.min.z && z - R < b.max.z) return true; }
  return false;
}
function navPath(a, goal) { // A* on a small grid; far goals are walked in stages
  const S = 0.6; let gx = goal.x, gz = goal.z; const far = Math.hypot(gx - a.x, gz - a.z);
  if (far > 30) { gx = a.x + (gx - a.x) / far * 30; gz = a.z + (gz - a.z) / far * 30; }
  const x0 = Math.min(a.x, gx) - 14, z0 = Math.min(a.z, gz) - 14, W = Math.ceil((Math.max(a.x, gx) + 14 - x0) / S), H = Math.ceil((Math.max(a.z, gz) + 14 - z0) / S);
  const id = (i, j) => j * W + i, si = Math.round((a.x - x0) / S), sj = Math.round((a.z - z0) / S), ti = Math.round((gx - x0) / S), tj = Math.round((gz - z0) / S);
  const cost = new Float32Array(W * H).fill(1e9), from = new Int32Array(W * H).fill(-1), heap = [[0, si, sj]]; cost[id(si, sj)] = 0;
  const push = e => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; };
  const pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[k][0] >= e[0]) break; heap[i] = heap[k]; i = k; } heap[i] = e; } return top; };
  let best = id(si, sj), bh = 1e9, n = 0;
  while (heap.length && n++ < 9000) {
    const [, i, j] = pop(), k = id(i, j), h = Math.hypot(i - ti, j - tj); if (h < bh) { bh = h; best = k; } if (h < 1) break;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const u = i + di, v = j + dj; if (u < 0 || v < 0 || u >= W || v >= H) continue; const q = id(u, v), c = cost[k] + (di && dj ? 1.41 : 1); if (c >= cost[q]) continue;
      if (navHit(x0 + u * S, z0 + v * S) || (di && dj && (navHit(x0 + i * S, z0 + v * S) || navHit(x0 + u * S, z0 + j * S)))) continue;
      cost[q] = c; from[q] = k; push([c + Math.hypot(u - ti, v - tj), u, v]);
    }
  }
  const out = []; for (let k = best; k >= 0 && k !== id(si, sj); k = from[k]) out.unshift({ x: x0 + (k % W) * S, z: z0 + Math.floor(k / W) * S });
  return out;
}
// move pos toward goal around walls; h keeps the path. Returns true on arrival.
function navStep(h, pos, goal, sp, dt, near = 0.35) {
  const d = Math.hypot(goal.x - pos.x, goal.z - pos.z); if (d <= near) { h.path = null; return true; }
  h.pt = (h.pt || 0) - dt;
  if (!h.path || !h.path.length || h.pt <= 0 && Math.hypot(h.gx - goal.x, h.gz - goal.z) > 1.5) { h.path = navPath(pos, goal); h.gx = goal.x; h.gz = goal.z; h.pt = 1; }
  const p = h.path[0] || goal, dx = p.x - pos.x, dz = p.z - pos.z, l = Math.hypot(dx, dz), s = Math.min(l, sp * dt);
  if (l > 0.001 && (h.path.length || !navHit(pos.x + dx / l * s, pos.z + dz / l * s))) { pos.x += dx / l * s; pos.z += dz / l * s; h.h = Math.atan2(dx, dz); }
  if (l - s < 0.1) h.path.shift();
  return false;
}
// ----- life indoors -----
const isHomeB = b => residents.some(r => r.hb === b);
function indoorPlan(c, b) {
  const h = dayT * 24, sp = b.spots || {}, mid = { x: b.x, z: b.z + 1.5, rot: 0 };
  const beside = (s, d) => s ? { x: s.x + Math.sin(s.rot) * d, z: s.z + Math.cos(s.rot) * d } : mid;
  const act = c.res.st !== 'home' ? 'work' : h >= 22 || h < 6 ? 'sleep' : (h >= 6 && h < 7.5) || (h >= 17.5 && h < 19) ? 'cook' : 'tv';
  const at = act === 'sleep' ? beside(sp.bed, 1.15) : act === 'cook' ? beside(sp.stove, 0.8) : act === 'tv' ? beside(sp.sofa, 0.8) : mid;
  return { act, at, yaw: act === 'cook' && sp.stove ? sp.stove.rot + Math.PI : act === 'tv' && sp.sofa ? sp.sofa.rot : 0 };
}
function indoorStep(c, dt) {
  if (!c.res) { c.indoor = null; c.lying = c.sit = false; c.yoff = 0; return; }
  const b = c.indoor, sp = b.spots || {};
  if (c.leaving) { const d = doorPt(b); c.lying = c.sit = false; c.yoff = 0; if (navStep(c.nav, c.pos, d, 2.4, dt)) { c.indoor = null; c.leaving = false; } else { c.yaw = c.nav.h || c.yaw; animWalk(c, 2.4, dt); } return; }
  const plan = indoorPlan(c, b); if (plan.act !== c.act) { c.act = plan.act; c.there = false; c.lying = c.sit = false; c.yoff = 0; }
  if (!c.there) { if (!navStep(c.nav, c.pos, plan.at, 1.8, dt)) { c.yaw = c.nav.h || c.yaw; animWalk(c, 2, dt); return; } c.there = true; }
  animStand(c);
  if (c.act === 'sleep' && sp.bed) { c.lying = true; c.yoff = 0.45; c.yaw = sp.bed.rot; c.pos.x = sp.bed.x; c.pos.z = sp.bed.z; }
  else if (c.act === 'tv' && sp.sofa) { c.sit = true; c.pos.x = sp.sofa.x; c.pos.z = sp.sofa.z; c.yaw = plan.yaw; c.lL.rotation.x = c.lR.rotation.x = -1.5; c.aL.rotation.x = c.aR.rotation.x = -0.4; }
  else { c.yaw = plan.yaw; if (c.act === 'cook') { c.aR.rotation.x = -1.1 + Math.sin(c.t * 9) * 0.35; c.aL.rotation.x = -0.9; } }
}
// called for a resident who is at home or at work: put them inside the building while its inside is loaded
function residentIndoors(r, arrived) {
  const b = r.st === 'work' ? r.wb : r.hb;
  if (r.c && r.c.indoor && (!citizens.includes(r.c) || r.c.indoor.int !== r.c.intRef)) r.c = null; // building unloaded
  if (r.c && r.c.indoor === b) return;
  if (r.car) { if (r.car !== inCar) removeCar(r.car); r.car = null; }
  if (!b.int || b.purpose === 'prison' || b.purpose === 'myhome') { if (r.c) { removeCitizen(r.c); r.c = null; } return; }
  if (!r.c) {
    if (citizens.length > (isTouch ? 44 : 100)) return;
    const p = arrived ? doorPt(b) : indoorPlan({ res: r }, b).at;
    r.c = mkCitizen('commuter', p.x, p.z, 0, { role: r.role, name: r.name, label: r.label, res: r });
  }
  const c = r.c; c.indoor = b; c.intRef = b.int; c.leaving = false; c.nav = {}; c.act = null; b.int.crowd.push(c);
}
function residentLeaving(r) { // walk out through the door before the trip starts
  const c = r.c; if (!c || !c.indoor) return false;
  if (!citizens.includes(c) || !c.indoor.int) { r.c = null; return false; }
  c.leaving = true; return true;
}

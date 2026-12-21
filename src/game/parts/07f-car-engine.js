// ---------- BONNET, BOOT, ENGINE HEAT, WATER AND A BAG FOR YOUR STUFF ----------
// Only cars that really have a bonnet or a boot get one (a cab-over lorry has no bonnet, a tractor has no boot, a mid-engine sports car has its engine at the back).
// The engine warms up while you drive. If it gets too hot: stop, open the bonnet (E at the front), pour water in (or just leave the bonnet open and let it cool).
// Keep driving an overheated car and the engine blows.
const BAG = { water: 0, repair: 0, medkit: 0, cash: 0, groceries: 0, snack: 0 };            // what you carry; cash = $100 bundles
const BAGITEMS = [['water', '💧', 'Water jug'], ['repair', '🔧', 'Repair kit'], ['medkit', '🩹', 'Medkit'], ['cash', '💵', '$100 bundle'], ['groceries', '🧺', 'Groceries'], ['snack', '🥪', 'Snack']];
try { const s0 = JSON.parse(localStorage.getItem('mw_save') || 'null'); if (s0 && s0.bg) for (const k in BAG) BAG[k] = s0.bg[k] | 0; } catch (e) {}
const CARFEAT = {
  sedan: { bonnet: 'front', boot: 'rear', bootName: 'boot', cap: 12 }, hatch: { bonnet: 'front', boot: 'rear', bootName: 'tailgate', cap: 10 },
  suv: { bonnet: 'front', boot: 'rear', bootName: 'tailgate', cap: 20 }, suv_luxury: { bonnet: 'front', boot: 'rear', bootName: 'tailgate', cap: 22 },
  sport: { bonnet: 'rear', boot: 'front', bootName: 'front boot', cap: 3 }, van: { bonnet: 'front', boot: 'rear', bootName: 'cargo doors', cap: 30 },
  delivery: { bonnet: 'front', boot: 'rear', bootName: 'cargo doors', cap: 40 }, delivery_flat: { bonnet: 'front', boot: 'rear', bootName: 'flatbed', cap: 40, flat: true },
  ambulance: { bonnet: 'front', boot: 'rear', bootName: 'rear doors', cap: 25 }, firetruck: { bonnet: null, boot: 'rear', bootName: 'locker', cap: 15 },
  garbage: { bonnet: null, boot: null, cap: 0 }, truck: { bonnet: null, boot: 'rear', bootName: 'cargo doors', cap: 60 },
  truck_flat: { bonnet: null, boot: 'rear', bootName: 'flatbed', cap: 60, flat: true }, tractor: { bonnet: 'front', boot: null, cap: 0 },
};
for (const k of ['taxi', 'police', 'sedan_sports']) CARFEAT[k] = CARFEAT.sedan; CARFEAT.race = CARFEAT.sport;
function carFeat(c) {
  if (c.bike) return { bonnet: null, boot: null, cap: 0 };
  const f = CARFEAT[c.type] || CARFEAT.sedan;
  if (c.hood && f.bonnet === 'rear') return { ...CARFEAT.sedan };           // the plain box model always has its engine at the front
  return f;
}
const carCargo = c => c.cargo || (c.cargo = { water: 0, repair: 0, medkit: 0, cash: 0 });
const carCargoN = c => { const g = carCargo(c); return g.water + g.repair + g.medkit + g.cash; };
const bagTake = k => { if (ADMIN && ADMIN.on) return true; if (BAG[k] > 0) { BAG[k]--; bagHud(); return true; } return false; };
const _bagEl = document.createElement('div'); _bagEl.style.cssText = 'position:fixed;left:14px;top:178px;z-index:49;font:600 12px system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000;pointer-events:none;white-space:nowrap'; document.body.appendChild(_bagEl); _bagEl.id = 'bagchip';
function bagHud() { const s = BAGITEMS.filter(b => b[0] !== 'cash' && BAG[b[0]] > 0).map(b => b[1] + BAG[b[0]]).join('  '); _bagEl.textContent = s ? 'Bag  ' + s + (isTouch ? '' : '   (H = medkit)') : ''; }
bagHud();

// ----- the lids: a real hinged one on the box cars, a painted panel + dark opening on the 3D cars -----
function lidInfo(c, which) {
  c.lidI = c.lidI || {}; if (c.lidI[which] !== undefined) return c.lidI[which];
  const F = carFeat(c), side = F[which]; if (!side) return (c.lidI[which] = null);
  const dm = carDims(c), front = side === 'front', flatbed = which === 'boot' && !!F.flat, flat = which === 'bonnet' || F.bootName === 'boot' || F.bootName === 'front boot', tg = !flat && !flatbed;
  const W = Math.min(1.75, dm.sideX * 2 * 0.84), hy = Math.min(1.1, 0.34 + dm.maxY * 0.30), T = CAR_TYPES[c.type];
  const real = which === 'bonnet' ? (c.hood && front ? c.hood : null) : (c.trunk && !front ? c.trunk : null);
  const hl = which === 'bonnet' ? ((real && T) ? T.hoodL : Math.max(0.8, Math.min(1.5, dm.L * 0.27))) : Math.max(0.6, Math.min(1.0, dm.L * 0.2));
  const th = Math.max(0.5, dm.maxY * 0.86 - 0.55), topY = dm.maxY * 0.86;
  const I = { which, front, flat, tg, flatbed, hl, W, th, topY, real, pivot: null, inside: new THREE.Group(), crates: new THREE.Group(), maxAng: which === 'bonnet' ? 1.05 : tg ? 1.35 : 0.9, n: -1 };
  I.hy = real ? real.position.y : hy; I.hz = real ? real.position.z : (front ? dm.maxZ - hl : dm.minZ + hl);
  const paint = new THREE.MeshStandardMaterial({ color: c.col != null ? c.col : 0x888888, roughness: 0.4, metalness: 0.3 }), dark = new THREE.MeshBasicMaterial({ color: 0x0d0f12, side: THREE.DoubleSide });
  if (!real && !flatbed) {
    const pv = new THREE.Group(); pv.visible = false;
    if (tg) { pv.position.set(0, topY, dm.minZ + 0.02); const pn = new THREE.Mesh(new THREE.BoxGeometry(W, th, 0.05).translate(0, -th / 2, 0), paint), win = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, th * 0.42, 0.045).translate(0, -th * 0.28, 0), CARGLASS); pv.add(pn, win); }
    else { pv.position.set(0, I.hy, I.hz); pv.add(new THREE.Mesh(new THREE.BoxGeometry(W, 0.04, hl).translate(0, 0, front ? hl / 2 : -hl / 2), paint)); }
    pv.traverse(o => { o.userData.noShadow = true; }); c.body.add(pv); I.pivot = pv;
  }
  const ins = I.inside; ins.visible = false;
  if (tg) { const p = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.94, th * 0.9).rotateY(Math.PI), dark); p.position.set(0, topY - th / 2, dm.minZ + 0.03); ins.add(p); }
  else if (!flatbed) {
    const zc = I.hz + (front ? hl / 2 : -hl / 2), p = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.94, hl * 0.96).rotateX(-Math.PI / 2), dark); p.position.set(0, I.hy - 0.05, zc); ins.add(p);
    if (which === 'bonnet') {
      const M = col => new THREE.MeshLambertMaterial({ color: col }), eng = new THREE.Mesh(new THREE.BoxGeometry(W * 0.55, 0.26, hl * 0.55), M(0x3a3d44)); eng.position.set(0, I.hy - 0.17, zc); ins.add(eng);
      const rad = new THREE.Mesh(new THREE.BoxGeometry(W * 0.7, 0.2, 0.05), M(0x22262b)); rad.position.set(0, I.hy - 0.15, zc + (front ? 1 : -1) * hl * 0.42); ins.add(rad);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), M(0xc0392b)); cap.position.set(W * 0.22, I.hy - 0.04, zc + (front ? 1 : -1) * hl * 0.3); ins.add(cap);
      const bat = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.14), M(0x1d4e89)); bat.position.set(-W * 0.3, I.hy - 0.12, zc - (front ? 1 : -1) * hl * 0.25); ins.add(bat);
    }
  }
  ins.add(I.crates); ins.traverse(o => { o.userData.noShadow = true; }); c.body.add(ins);
  return (c.lidI[which] = I);
}
function carCrates(c, I) {
  const g = carCargo(c), total = carCargoN(c), F = carFeat(c), n = Math.min(6, Math.ceil(total / Math.max(1, F.cap) * 6)); if (n === I.n) return; I.n = n;
  while (I.crates.children.length) I.crates.remove(I.crates.children[0]);
  const dm = carDims(c), s = Math.max(0.2, Math.min(0.4, I.W * 0.17)), cols = [0x8b5a2b, 0x3b6ea5, 0xb23a3a, 0x4a8f4a, 0xd6a32b, 0x6f4a8f]; void g;
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshLambertMaterial({ color: cols[i % 6] })), cx = (i % 3 - 1) * s * 1.25, row = Math.floor(i / 3);
    if (I.tg || I.flatbed) m.position.set(cx, (I.flatbed ? 0.9 : 0.62) + row * s, I.flatbed ? dm.minZ + 0.7 + row * 0.1 : dm.minZ - s / 2 + 0.02);
    else m.position.set(cx, I.hy - 0.05 + s / 2, I.hz + (I.front ? 1 : -1) * (I.hl / 2 + (row - 0.5) * s * 1.2));
    I.crates.add(m);
  }
}
function lidTarget(c, which) {
  if (c.dead) return 0; const F = carFeat(c); if (!F[which]) return 0;
  const s = c.lidS && c.lidS[which]; if (s && s.o) return 1;
  if (c.engDead && which === 'bonnet') return 0.9;
  return which === 'bonnet' ? (c.hp < 45 ? 0.9 : 0) : (c.hp < 25 ? 0.9 : 0);
}
const lidOpen = (c, which) => !!(c.lidS && c.lidS[which] && c.lidS[which].o) || (carFeat(c)[which] && carFeat(c).flat && which === 'boot');
function lidSet(c, which, open) { c.lidS = c.lidS || { bonnet: { o: 0, a: 0 }, boot: { o: 0, a: 0 } }; c.lidS[which].o = open ? 1 : 0; lidInfo(c, which); sfx(open ? 'dooropen' : 'door'); }
function carLidTick(dt) {
  const k = Math.min(1, dt * 6);
  for (const c of cars) {
    if (c.bike || c.dead && !c.lidI) continue; if (dist2(c.pos, P.pos) > 45 && c !== inCar) continue;
    for (const which of ['bonnet', 'boot']) {
      const want = lidTarget(c, which); let I = c.lidI && c.lidI[which];
      if (I === undefined || I === null) { if (!want && !(c.lidS && c.lidS[which] && (c.lidS[which].a > 0.01))) continue; I = lidInfo(c, which); if (!I) continue; }
      c.lidS = c.lidS || { bonnet: { o: 0, a: 0 }, boot: { o: 0, a: 0 } }; const S = c.lidS[which];
      S.a += ((c.dead ? 0 : want) - S.a) * k; if (Math.abs(S.a - (c.dead ? 0 : want)) < 0.004) S.a = c.dead ? 0 : want;
      let a = S.a; if (I.real) a = Math.abs(which === 'bonnet' ? c.hoodA || 0 : c.trunkA || 0) / (which === 'bonnet' ? 1.05 : 0.9);
      if (I.pivot) { I.pivot.visible = a > 0.02 && !c.dead; I.pivot.rotation.x = (I.front ? -1 : 1) * I.maxAng * a; }
      I.inside.visible = (a > 0.05 || I.flatbed && false) && !c.dead; if (I.inside.visible && which === 'boot') carCrates(c, I);
    }
  }
}

// ----- engine temperature -----
const T_AMB = 24;
function carPowerMul(c) { if (c.engDead) return 0; const t = c.temp || 0; return t > 108 ? Math.max(0.45, 1 - (t - 108) / 60) : 1; }
function enginePos(c) { const F = carFeat(c), dm = carDims(c), front = F.bonnet !== 'rear'; return carLocal(c, 0, Math.min(1.1, 0.34 + dm.maxY * 0.3) + 0.12, front ? dm.maxZ - 0.5 : dm.minZ + 0.5); }
function steam(c, dt, k) {
  c.steamT = (c.steamT || 0) - dt; if (c.steamT > 0) return; c.steamT = k; const p = enginePos(c), o = c.lidS && c.lidS.bonnet && c.lidS.bonnet.a > 0.5 ? 1.4 : 1;
  puff(p, 0xeeeeee, (1.2 + Math.random()) * o, 0.9 + Math.random() * 0.5, 0.7 + Math.random() * 0.6, 0.5);
}
function engineStep(c, dt, hb, vA) {
  if (c.temp === undefined) { c.temp = T_AMB + 40; c.cool = 1; }
  const gas = c.engDead ? 0 : c.gas || 0, load = Math.min(1.3, gas * (0.45 + vA / 26) + (hb ? 0.1 : 0)) + 0.06, bon = c.lidS && c.lidS.bonnet ? c.lidS.bonnet.a : 0;
  const air = 0.3 + Math.min(1, vA / 14) * 0.7 + bon * 0.5, f = (x => x * x * (3 - 2 * x))(Math.min(1, Math.max(0, (c.temp - 84) / 8)));
  const heat = c.engDead ? 0 : 0.5 + 2.57 * load, rad = 0.0515 * air * (0.15 + 0.85 * c.cool) * (0.1 + 0.9 * f);
  c.temp += (heat - rad * (c.temp - T_AMB)) * dt;
  if (c.hp < 55 && !c.engDead) c.cool = Math.max(0, c.cool - (55 - c.hp) / 55 * 0.0045 * dt);          // a damaged car slowly loses its coolant
  if (ADMIN && ADMIN.on) c.temp = Math.min(c.temp, 95);
  overheatEffects(c, dt, vA, gas, true); engHud(c);
}
function overheatEffects(c, dt, vA, gas, driven) {
  const t = c.temp;
  if (t > 108 && !c.dead) steam(c, dt, t > 118 ? 0.08 : 0.25);
  if (c.fireT > 0) { c.fireT -= dt; c.steamT = 0; const p = enginePos(c); if (Math.random() < dt * 14) puff(p, Math.random() < 0.5 ? 0xff7a1a : 0x222222, 1.5 + Math.random(), 0.7, 0.6 + Math.random() * 0.5, 0.8); if (c.fireT <= 0) { c.fireT = 0; explodeCar(c, false); return; } }
  if (!driven) return;
  if (t > 105 && !c.w1) { c.w1 = 1; msg('🌡 Engine is running hot. Ease off the throttle', 2500); }
  if (t > 118 && !c.w2) { c.w2 = 1; msg('🌡 ENGINE OVERHEATING! Stop, open the bonnet (E at the front) and cool it with water', 4500); }
  if (t < 95) { c.w1 = c.w2 = 0; }
  const moving = vA > 1.5 || gas > 0.15;
  if (t > 128 && moving && !c.engDead) { c.burstT = (c.burstT || 0) + dt; if (!c.w3) { c.w3 = 1; msg('💥 The engine is about to blow! STOP NOW', 3000); } if (c.burstT > 6) burstEngine(c); }
  else if (c.burstT > 0) { c.burstT = Math.max(0, c.burstT - dt * 0.6); if (t < 120) c.w3 = 0; }
}
function burstEngine(c) {
  c.engDead = true; c.hp = Math.min(c.hp, 12); c.fireT = 11; c.burstT = 0; const p = enginePos(c);
  boom(p, 0.8); sfx('crash'); for (const col of [0xff7a1a, 0xffd23a, 0xeeeeee, 0x555555]) spark(p, col);
  for (let i = 0; i < 8; i++) puff(p, i % 2 ? 0xeeeeee : 0x333333, 2 + Math.random() * 2, 1.1, 1.2 + Math.random(), 0.8);
  const I = c.lidI && c.lidI.bonnet; if (c.hood && (!I || I.real)) { throwPart(c.hood, new V3(0, 9, 0).add(new V3(Math.random() - 0.5, 0, Math.random() - 0.5).multiplyScalar(5))); c.hood = null; }
  if (c.lidS) c.lidS.bonnet.o = 1; else { c.lidS = { bonnet: { o: 1, a: 0 }, boot: { o: 0, a: 0 } }; }
  if (inCar === c) { hurt(18, true); } else if (dist2(P.pos, c.pos) < 5) hurt(12, true);
  msg('💥 The engine blew and is on fire! Get out. Water or a repair kit puts it out', 4500); scare(c.pos, 30);
}
function carHeatTick(dt) {
  for (const c of cars) {
    if (c.temp === undefined || c.dead || c.bike) continue;
    if (c === inCar) continue;
    const bon = c.lidS && c.lidS.bonnet ? c.lidS.bonnet.a : 0;
    c.temp += -(c.temp - T_AMB) * 0.012 * (1 + 1.6 * bon) * dt; if (c.temp < T_AMB + 0.2) c.temp = T_AMB; c.burstT = 0;
    overheatEffects(c, dt, 0, 0, false);
  }
}
let _eh = null, _ehT = 0;
function engHud(c) {
  if (!_eh) { _eh = document.createElement('div'); _eh.id = 'engtemp'; _eh.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:40;padding:5px 14px;border-radius:999px;background:rgba(0,0,0,.55);color:#fff;font:700 13px system-ui,sans-serif;pointer-events:none;display:none;white-space:nowrap'; document.body.appendChild(_eh); }
  _ehT -= 1 / 60; if (_ehT > 0) return; _ehT = 0.15; const t = c.temp, col = t > 118 ? '#ff4d3d' : t > 102 ? '#ffb02e' : '#7fe08a';
  _eh.innerHTML = '<span style="color:' + col + '">🌡 ' + Math.round(t) + '°C</span> <span style="display:inline-block;width:80px;height:7px;border-radius:4px;background:#333;vertical-align:middle;overflow:hidden"><span style="display:block;height:100%;width:' + Math.max(4, Math.min(100, (t - 40) / 100 * 100)) + '%;background:' + col + '"></span></span>' + (c.engDead ? ' <span style="color:#ff4d3d">ENGINE DEAD</span>' : t > 118 ? ' <span style="color:#ff4d3d">OVERHEATING</span>' : '');
  _eh.style.display = 'block';
}
function engHudHide() { if (_eh) _eh.style.display = 'none'; }

// ----- standing at the front or back of a car -----
function carServiceTarget() {
  if (inCar || shopOpen || enter || leaving) return null;
  let best = null, bd = 1.7;
  for (const c of cars) {
    if (c.dead && !c.fireT || c.bike || dist2(c.pos, P.pos) > 6) continue; const F = carFeat(c); if (!F.bonnet && !F.boot) continue; const dm = carDims(c);
    for (const which of ['bonnet', 'boot']) { const side = F[which]; if (!side) continue; const g = carGround(c, 0, side === 'front' ? dm.maxZ + 0.75 : dm.minZ - 0.75), d = Math.hypot(g.x - P.pos.x, g.z - P.pos.z); if (d < bd) { bd = d; best = { c, which }; } }
  }
  return best;
}
const needsCooling = c => (c.temp || 0) > 60 || (c.cool !== undefined && c.cool < 0.95);
function carServiceText(sv) {
  const { c, which } = sv, F = carFeat(c), W = (isTouch ? '' : '  ·  G: close ' + (which === 'bonnet' ? 'bonnet' : F.bootName));
  if (which === 'bonnet') {
    if (!lidOpen(c, 'bonnet')) return 'open bonnet' + ((c.temp || 0) > 108 ? ' (hot!)' : '');
    if (c.fireT > 0 && (BAG.water > 0 || ADMIN.on)) return 'put out the fire (💧' + BAG.water + ')' + W;
    if (needsCooling(c) && (BAG.water > 0 || ADMIN.on)) return 'pour water in (💧' + BAG.water + ')' + W;
    if ((c.hp < 100 || c.engDead || (c.cool !== undefined && c.cool < 1)) && (BAG.repair > 0 || ADMIN.on)) return 'repair the engine (🔧' + BAG.repair + ')' + W;
    return 'close bonnet';
  }
  if (F.flat) return 'open storage (' + F.bootName + ')';
  return lidOpen(c, 'boot') ? 'open storage (' + carCargoN(c) + '/' + F.cap + ')' + W : 'open ' + F.bootName;
}
function carServiceAct(sv, closeOnly) {
  const { c, which } = sv, F = carFeat(c); c.lidS = c.lidS || { bonnet: { o: 0, a: 0 }, boot: { o: 0, a: 0 } };
  if (which === 'bonnet') {
    if (!lidOpen(c, 'bonnet')) { if (closeOnly) return; if ((c.temp || 0) > 108) { hurt(8, true); const p = enginePos(c); for (let i = 0; i < 5; i++) puff(p, 0xffffff, 2 + Math.random() * 2, 1, 1 + Math.random(), 0.7); msg('🔥 Scalding steam! Let it cool first next time', 2200); } lidSet(c, 'bonnet', true); return; }
    if (closeOnly) { lidSet(c, 'bonnet', false); return; }
    if (c.fireT > 0 && bagTake('water')) { c.fireT = 0; const p = enginePos(c); for (let i = 0; i < 6; i++) puff(p, 0xffffff, 2, 1, 1.2, 0.7); sfx('click'); msg('🧯 Fire is out. Now repair the engine', 2500); return; }
    if (needsCooling(c) && bagTake('water')) { const hot = c.temp > 115; c.temp = Math.max(T_AMB + 6, c.temp - 28); c.cool = Math.min(1, (c.cool === undefined ? 1 : c.cool) + 0.34); c.burstT = 0; c.w2 = c.w3 = 0; const p = enginePos(c); for (let i = 0; i < (hot ? 5 : 2); i++) puff(p, 0xffffff, 1.5 + Math.random(), 0.9, 0.9, 0.6); sfx('click'); msg('💧 Poured water in: ' + Math.round(c.temp) + '°C', 1800); return; }
    if ((c.hp < 100 || c.engDead || (c.cool !== undefined && c.cool < 1)) && bagTake('repair')) { c.hp = Math.min(c.maxHp || 100, Math.max(c.hp, 60) + 40); c.engDead = false; c.fireT = 0; c.cool = 1; c.temp = Math.min(c.temp, 80); c.hood && 0; c.warned = false; carGlassState(c); sfx('place'); msg('🔧 Engine repaired', 2000); return; }
    lidSet(c, 'bonnet', false); return;
  }
  if (F.flat) { openBoot(c); return; }
  if (!lidOpen(c, 'boot')) { if (closeOnly) return; lidSet(c, 'boot', true); return; }
  if (closeOnly) { lidSet(c, 'boot', false); return; }
  openBoot(c);
}
addEventListener('keydown', e => {
  if (e.repeat || shopOpen || inCar || document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (e.code === 'KeyG') { const sv = carServiceTarget(); if (sv) { carServiceAct(sv, true); e.preventDefault(); } }
  else if (e.code === 'KeyH' && BAG.medkit > 0 && P.hp < maxHp()) { BAG.medkit--; P.hp = Math.min(maxHp(), P.hp + 50); hud(); bagHud(); sfx('place'); msg('🩹 Used a medkit (+50 health)', 1500); }
});

// ----- the boot / storage panel -----
let bootCar = null;
const _bootEl = document.createElement('div');
_bootEl.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;width:min(92vw,460px);padding:16px;border-radius:14px;background:rgba(18,20,28,.96);color:#fff;font:14px system-ui,sans-serif;display:none;box-shadow:0 10px 40px rgba(0,0,0,.6)'; document.body.appendChild(_bootEl);
function renderBoot() {
  const c = bootCar; if (!c) return; const F = carFeat(c), g = carCargo(c), used = carCargoN(c);
  let h = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b style="font-size:16px">🚗 ' + (F.bootName || 'boot') + ' <small style="opacity:.7">' + used + '/' + F.cap + '</small></b><button id="bootx" style="padding:4px 12px;border-radius:8px;border:0;background:#444;color:#fff;cursor:pointer">Close</button></div>';
  h += '<div style="display:grid;grid-template-columns:1fr 70px 70px 1fr;gap:6px 8px;align-items:center"><small style="opacity:.6">YOU</small><span></span><span></span><small style="opacity:.6">IN THE CAR</small>';
  for (const [k, ic, nm] of BAGITEMS) {
    const mine = k === 'cash' ? Math.floor(money / 100) : BAG[k], full = used >= F.cap;
    h += '<div>' + ic + ' ' + nm + ' <b>' + mine + '</b></div><button data-in="' + k + '" ' + (mine < 1 || full ? 'disabled' : '') + ' style="padding:5px;border-radius:8px;border:0;background:#2d6cdf;color:#fff;cursor:pointer;opacity:' + (mine < 1 || full ? .35 : 1) + '">put in ▶</button><button data-out="' + k + '" ' + (g[k] < 1 ? 'disabled' : '') + ' style="padding:5px;border-radius:8px;border:0;background:#3a8f4f;color:#fff;cursor:pointer;opacity:' + (g[k] < 1 ? .35 : 1) + '">◀ take</button><div style="text-align:right"><b>' + g[k] + '</b></div>';
  }
  h += '</div><div style="opacity:.6;margin-top:10px;font-size:12px">Stuff in the car stays with the car. Esc or E closes.</div>';
  _bootEl.innerHTML = h;
  _bootEl.querySelector('#bootx').onclick = () => closeBoot();
  _bootEl.querySelectorAll('[data-in]').forEach(b => b.onclick = () => { const k = b.dataset.in; if (carCargoN(c) >= F.cap) return; if (k === 'cash') { if (money < 100) return; money -= 100; hud(); } else { if (BAG[k] < 1) return; BAG[k]--; } carCargo(c)[k]++; sfx('click'); bagHud(); renderBoot(); });
  _bootEl.querySelectorAll('[data-out]').forEach(b => b.onclick = () => { const k = b.dataset.out; if (carCargo(c)[k] < 1) return; carCargo(c)[k]--; if (k === 'cash') { money += 100; hud(); } else BAG[k] = Math.min(99, BAG[k] + 1); sfx('click'); bagHud(); renderBoot(); });
}
function openBoot(c) { bootCar = c; shopOpen = true; for (const k in keys) keys[k] = false; document.exitPointerLock && document.exitPointerLock(); renderBoot(); _bootEl.style.display = 'block'; }
function closeBoot() { if (!bootCar) return false; const c = bootCar; bootCar = null; _bootEl.style.display = 'none'; shopOpen = false; const I = c.lidI && c.lidI.boot; if (I) I.n = -1; save(); return true; }

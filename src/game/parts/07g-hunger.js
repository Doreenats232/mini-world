// ---------- HUNGER, FOOD SHOPS (Supermarket + Diner) and MY HOME ----------
// Hunger drains slowly (about 12 min from full). At 0 it slowly costs health (never kills). Eat at a diner, buy snacks/groceries at a supermarket, or cook at home from the fridge.
const HUN = { v: 100, warn: 0, hurtT: 0, hudT: 0, saveT: 0 };
try { const s = JSON.parse(localStorage.getItem('mw_hunger') || 'null'); if (s && typeof s.v === 'number') HUN.v = Math.max(15, Math.min(100, s.v)); } catch (e) {}
const myHomeB = () => institutions.find(b => b.purpose === 'myhome') || null;
function hungerHud() { const bar = $('hg'), num = $('hgnum'); if (!bar || !bar.firstElementChild) return; const i = bar.firstElementChild; i.style.width = Math.round(HUN.v) + '%'; i.style.background = HUN.v < 25 ? '#ef4444' : HUN.v < 50 ? '#f59e0b' : ''; if (num) num.textContent = Math.round(HUN.v) + '%'; }
function eatFood(n, hp, label) { HUN.v = Math.min(100, HUN.v + n); if (hp) { P.hp = Math.min(maxHp(), P.hp + hp); hud(); } HUN.warn = 0; sfx('click'); msg(label + ' · +' + n + ' hunger' + (hp ? ', +' + hp + ' HP' : ''), 2400); hungerHud(); }
function eatSnack() { if (HUN.v >= 98) { msg('You are not hungry', 1400); return false; } if (BAG.snack > 0) { BAG.snack--; bagHud(); eatFood(25, 0, '🥪 You ate a snack'); return true; } msg('No snack in your bag. Buy one at a 🧺 Supermarket', 2400); return false; }
function homeFridge() { if (BAG.groceries > 0 && HUN.v < 98) { BAG.groceries--; bagHud(); eatFood(60, 8, '🍳 You cooked a meal from the fridge'); } else if (BAG.groceries <= 0) msg('🧊 The fridge is empty. Buy 🧺 Groceries at a supermarket', 3000); else msg('You are not hungry right now', 1600); }
function goHome() { const b = myHomeB(); if (!b) { msg('No home found', 1500); return; } setWaypoint(b.x, b.z, 'My Home', 'myhome'); msg('📍 GPS is set to your home 🏠 (follow the pink line)', 3000); }
function foodItems(b) {
  const eat = (name, desc, cost, hunger, hp) => ({ name, desc: desc + ' · +' + hunger + ' hunger' + (hp ? ', +' + hp + ' HP' : ''), cost: () => cost, can: () => HUN.v < 98, no: 'FULL', buy: () => { eatFood(hunger, hp, name); } });
  const carry = (name, desc, cost, key, add, cap) => ({ name, desc: () => desc + ' · you carry ' + BAG[key], cost: () => cost, can: () => BAG[key] < cap, no: 'MAX', buy: () => { BAG[key] = Math.min(cap, BAG[key] + add); bagHud(); } });
  if (b.purpose === 'market') return [carry('🧺 Groceries bag', 'Open your home fridge to cook (6 meals)', 45, 'groceries', 6, 18), carry('🥪 Snack pack', 'Eat anywhere with X (+25)', 6, 'snack', 1, 6), eat('🍎 Fruit & yoghurt', 'Eat now', 9, 30, 5), eat('🥤 Cold soda', 'Drink now', 3, 8, 0), carry('💧 Water jug', 'For overheated engines', 10, 'water', 1, 9)];
  return [eat('🍔 Burger', 'Hot and fresh', 10, 40, 0), eat('🍕 Pizza slice', 'Cheesy', 7, 30, 0), eat('🍗 Chicken meal', 'Big plate', 18, 60, 10), eat('🥗 Family feast', 'Fills you right up', 40, 100, 25), eat('☕ Coffee', 'Quick pick-me-up', 4, 5, 0)];
}
function openFood(b) { openShop(foodItems(b), (b.purpose === 'market' ? '🧺 ' : '🍔 ') + (b.pname || 'Food')); }
function hungerTick(dt) {
  if (typeof ADMIN !== 'undefined' && ADMIN.on) HUN.v = 100;
  else if (!shopOpen) {
    HUN.v = Math.max(0, HUN.v - dt * (100 / 720) * (keys.ShiftLeft || keys.ShiftRight ? 1.5 : 1) * (inCar ? 0.6 : 1));
    if (HUN.v < 30 && HUN.warn < 1) { HUN.warn = 1; msg('🍔 You are getting hungry! Buy food at a 🧺 Supermarket or 🍔 Diner, or eat at home (X = snack)', 5200); }
    if (HUN.v < 10 && HUN.warn < 2) { HUN.warn = 2; msg('😵 Starving! Eat something now or you will start losing health', 4500); }
    if (HUN.v > 40) HUN.warn = 0;
    if (HUN.v <= 0) { HUN.hurtT -= dt; if (HUN.hurtT <= 0) { HUN.hurtT = 3; if (P.hp > 6) { P.hp = Math.max(5, P.hp - 2); hud(); } } }
  }
  HUN.hudT -= dt; if (HUN.hudT <= 0) { HUN.hudT = 0.3; hungerHud(); }
  HUN.saveT -= dt; if (HUN.saveT <= 0) { HUN.saveT = 8; try { localStorage.setItem('mw_hunger', JSON.stringify({ v: Math.round(HUN.v) })); } catch (e) {} }
}
{ const b = myHomeB(); if (b) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 46, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0x2ecc71, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(b.x, b.h + 23, b.z); m.userData.noShadow = true; scene.add(m); b.beacon = m; } }
try { if (!localStorage.getItem('mw_homeseen')) { localStorage.setItem('mw_homeseen', '1'); setTimeout(() => { try { msg('🏠 Your own house is marked on the map. Open your phone (P) → Home for GPS.', 7000); } catch (e) {} }, 4000); } } catch (e) {}

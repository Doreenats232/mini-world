// ---------- LIVING TOGETHER: move in / move out (she can refuse), she furnishes the house, cooks at meal times, cleans ----------
const HLIFE = { cookT: 8, actT: 0, acc: 0 };
const DECOR = [['a pot of flowers', 'plant'], ['a big plant by the sofa', 'plant'], ['a bookshelf', 'shelf'], ['a floor lamp', 'lamp'], ['a cosy rug', 'rug'], ['another plant', 'plant'], ['more shelves', 'shelf'], ['a table lamp', 'lamp']];
const mealSlot = () => { const h = dayT * 24; return h >= 7 && h < 9 ? 'b' : h >= 12 && h < 14 ? 'l' : h >= 18 && h < 20 ? 'd' : null; };
const liveR = () => FAM.liveIn != null ? residents.find(x => x.id === FAM.liveIn) : null;
const liveName = () => { const r = liveR(); return r ? r.name : (FAM.liveName || 'She'); };
for (const [k, v] of [['liveIn', null], ['liveName', ''], ['homeLvl', 0], ['pantry', 0], ['clean', 100], ['plate', 0], ['mealDone', ''], ['decorDay', 0], ['mvCd', {}]]) if (FAM[k] === undefined) FAM[k] = v;

function homeAsk(r, k) {
  const say = (t, ms = 900) => setTimeout(() => phoneNotify(r, t), ms), a = FAM.aff[r.id] || 0, c = contactOf(r), log = t => { if (c) c.log.push(t); }, toxic = r.id % 5 === 0, married = !!(FAM.spouse && FAM.spouse.id === r.id);
  if (FAM.spouse && !married) { log('You: ...'); return say('You are married. Please do not ask me that.'); }
  if (k === 'movein') {
    log('You: 🏠 Would you like to move in with me?');
    if (FAM.liveIn === r.id) return say('I already live with you, silly. 💕');
    if (FAM.liveIn != null) return msg('🏠 Someone already lives in your home', 2400);
    if (FAM.mvCd[r.id] === FAM.days) return say(toxic ? 'I said NO. Stop asking me today.' : 'Not today, ask me again tomorrow.');
    const p = married ? 1 : a >= 80 ? 0.85 : a >= 65 ? 0.55 : a >= 50 ? 0.25 : 0;
    if (Math.random() < p) { FAM.liveIn = r.id; FAM.liveName = r.name; FAM.aff[r.id] = Math.min(100, a + 5); FAM.clean = Math.max(FAM.clean, 70); if (!FAM.home) { const b = myHomeB(); if (b) FAM.home = { x: b.x, z: b.z }; } famSave(); say(toxic ? 'Fine. I will move in, but you do things MY way. 😒' : pick(['Yes!! I would love to! I will make it a real home. 🏠💕', 'Of course I will! Let me pack my things. 😍'])); msg('🏠 ' + r.name + ' is moving into your home!', 4000); return true; }
    FAM.mvCd[r.id] = FAM.days; famSave();
    return say(a < 50 ? (toxic ? 'Move in with YOU? Ha. Earn it first.' : 'We barely know each other yet. Let us spend more time together.') : toxic ? 'Not until you buy me something nice. Do not make me ask twice.' : pick(['I love you, but I am not ready to share a home yet.', 'My family would freak out. Maybe later?', 'Let us date a little longer first. 💭']));
  }
  if (k === 'moveout') {
    log('You: 📦 I think you should move out.');
    if (FAM.liveIn !== r.id) return say('But I do not even live with you.');
    if (married && a >= 35) { FAM.aff[r.id] = Math.max(0, a - 5); famSave(); return say(toxic ? 'WE ARE MARRIED. I am not going ANYWHERE. Try again and see what happens. 😡' : 'We are married. I am not going anywhere. Let us talk about it instead.'); }
    FAM.liveIn = null; FAM.homeLvl = 0; FAM.pantry = Math.max(0, FAM.pantry); FAM.plate = 0; FAM.aff[r.id] = Math.max(0, a - (toxic ? 35 : a >= 70 ? 20 : 8)); famSave();
    say(toxic ? 'WOW. After everything?! I am taking my things. You will regret this. 😡' : a >= 70 ? 'You are kicking me out?? I thought we had something... 😢' : 'Okay. I understand. I will pack my things.'); msg('📦 ' + r.name + ' moved out and took her furniture', 4000); return true;
  }
}
function homeDecorAdd(b, k) { // place decor item k (0-based) inside the spawned house
  if (!b.int || !b.int.slots) return; const sl = b.int.slots[10 + k], d = DECOR[k]; if (!sl || !d) return; const g = new THREE.Group(); mkFurn(d[1], g); g.position.set(sl.x, 0, sl.z); g.rotation.y = sl.rot; scene.add(g); b.int.groups.push(g);
}
function homeDecor(b) { if (FAM.liveIn == null) return; for (let k = 0; k < FAM.homeLvl; k++) homeDecorAdd(b, k); }
function homeMeal() {
  const b = myHomeB();
  if (FAM.plate) { FAM.plate = 0; eatFood(70, 10, '🍲 You ate the meal ' + liveName() + ' cooked'); if (FAM.liveIn != null) { FAM.aff[FAM.liveIn] = Math.min(100, (FAM.aff[FAM.liveIn] || 0) + 2); famSave(); } if (b && b.int && b.int.wife) citizenSay(b.int.wife, pick(['Enjoy, love! 💕', 'I hope you like it!', 'Eat up, you work so hard.'])); }
  else if (FAM.liveIn != null) msg('🍽 No meal yet. ' + liveName() + ' cooks at 7:00, 12:00 and 18:00 when the fridge has food (stock it with groceries)', 4200);
  else msg('🍽 Nobody cooks here yet. Open the fridge to cook from your groceries', 3000);
}
function homeFridge() {
  if (FAM.liveIn != null) { if (BAG.groceries > 0) { FAM.pantry += BAG.groceries; msg('🧊 You stocked the fridge with ' + BAG.groceries + ' meals (fridge: ' + FAM.pantry + ')', 3000); BAG.groceries = 0; bagHud(); famSave(); } else msg('🧊 Fridge: ' + FAM.pantry + ' meal' + (FAM.pantry === 1 ? '' : 's') + ' left. Buy 🧺 Groceries and put them in', 3200); return; }
  if (BAG.groceries > 0 && HUN.v < 98) { BAG.groceries--; bagHud(); eatFood(60, 8, '🍳 You cooked a meal from the fridge'); } else if (BAG.groceries <= 0) msg('🧊 The fridge is empty. Buy 🧺 Groceries at a supermarket', 3000); else msg('You are not hungry right now', 1600);
}
// ----- the wife inside the house -----
function homeWifeMake(b) {
  const sp = b.spots || {}, at = sp.sofa || { x: b.x, z: b.z, rot: 0 };
  const c = mkCitizen('homewife', at.x, at.z, 0, { role: 'worker', label: FAM.spouse && FAM.spouse.id === FAM.liveIn ? 'Wife' : 'Partner', name: liveName(), isStatic: true, home: new V3(at.x, 0, at.z), tgt: new V3(at.x, 0, at.z) });
  c.fam = { key: 'wife' }; c.stand = true; c.act = 'idle'; c.actT = 0; c.lieA = 0; b.int.crowd.push(c); b.int.wife = c; return c;
}
function homeWifeStep(c, dt) {
  const b = myHomeB(); if (!b || !b.int) return; const sp = b.spots || {}, h = dayT * 24, slot = mealSlot();
  c.actT -= dt; if (c.act === 'welcome') c.actT = 3; if (c.actT <= 0) { c.actT = 3;
    let a; if (h >= 23 || h < 6) a = 'sleep'; else if (FAM.plate) a = 'serve'; else if (slot && FAM.pantry > 0 && FAM.mealDone !== FAM.days + slot) a = 'cook'; else if (FAM.clean < 85) a = 'clean'; else a = (c.act === 'tv' || c.act === 'idle') && Math.random() < 0.6 ? c.act : pick(['tv', 'idle', 'idle']);
    if (a === 'cook' && c.act !== 'cook') c.cookP = 0; if (a === 'clean' && c.act !== 'clean') { const cx = b.w / 2 - 2.6, cz = b.d / 2 - 2.6; c.wp = [[-cx, -cz], [cx, -cz], [cx, cz], [-cx, cz]].map(([x, z]) => new V3(b.x + x, 0, b.z + z)); c.wi = 0; } if (typeof SOFA !== 'undefined' && SOFA.on && a !== 'sleep') a = 'tvjoin'; c.act = a; if (a === 'cook' || a === 'serve') c.noteT = 0;
    if (!slot) c.hungryNote = 0; else if (slot && FAM.pantry <= 0 && FAM.mealDone !== FAM.days + slot && !c.hungryNote) { c.hungryNote = 1; const r = liveR(); if (r && contactOf(r)) phoneNotify(r, 'There is no food in the fridge! Can you buy groceries? 🛒'); } }
  const front = (s, d) => s ? new V3(s.x + Math.sin(s.rot) * d, 0, s.z + Math.cos(s.rot) * d) : new V3(b.x, 0, b.z), bedP = sp.bed ? new V3(sp.bed.x + Math.sin(sp.bed.rot) * 0.1, 0, sp.bed.z + Math.cos(sp.bed.rot) * 0.1) : new V3(b.x, 0, b.z);
  let moving = false, lie = 0, sit = false;
  const go = (tg, yawTo) => { if (!moveToward(c, tg, 1.9, dt)) { moving = true; c.yaw = Math.atan2(tg.x - c.pos.x, tg.z - c.pos.z); return false; } if (yawTo !== undefined) c.yaw = yawTo; return true; };
  if (c.act === 'welcome') { c.sit = false; c.lieA = 0; const d = Math.hypot(P.pos.x - c.pos.x, P.pos.z - c.pos.z); if (d > 1.15 && (c.wt || 0) < 6) { c.wt = (c.wt || 0) + dt; moveToward(c, new V3(P.pos.x, 0, P.pos.z), 2.8, dt); c.yaw = Math.atan2(P.pos.x - c.pos.x, P.pos.z - c.pos.z); animWalk(c, 4, dt, 0.8); c.stand = false; } else { c.wt = (c.wt || 0) + dt; c.yaw = Math.atan2(P.pos.x - c.pos.x, P.pos.z - c.pos.z); animStand(c); c.aL.rotation.x = c.aR.rotation.x = -1.5; if (!c.hugged) { c.hugged = 1; welcomeEffects(c); c.hugT = 0; } c.hugT += dt; if (c.hugT > 1.6) { c.act = 'idle'; c.hugged = 0; c.wt = 0; c.actT = 0; } } return; }
  if (c.act === 'sleep') { if (go(bedP, sp.bed ? sp.bed.rot + Math.PI / 2 : 0)) lie = 1; }
  else if (c.act === 'cook') { const st = front(sp.stove, 0.95); if (go(st, sp.stove ? sp.stove.rot + Math.PI : 0)) { c.cookP = (c.cookP || 0) + dt; c.aR.rotation.x = -1.1 + Math.sin(c.t * 9) * 0.35; c.aL.rotation.x = -0.9; if (c.cookP >= HLIFE.cookT) { FAM.pantry--; FAM.plate = 1; FAM.mealDone = FAM.days + slot; famSave(); const r = liveR(); if (r && contactOf(r)) phoneNotify(r, pick(['The meal is ready! Come eat 🍲', 'Dinner is on the table, love! 🍽', 'Come and eat before it gets cold!'])); if (dist2(c.pos, P.pos) < 400) msg('🍲 ' + liveName() + ' made a meal. Eat it at the dining table (E)', 4000); c.act = 'serve'; c.actT = 2; } } }
  else if (c.act === 'serve') { if (go(new V3(b.x + 1.1, 0, b.z - 1.0), Math.PI)) { c.aR.rotation.x = 0; c.aL.rotation.x = 0; } }
  else if (c.act === 'clean') { const w = c.wp && c.wp[c.wi % 4]; if (w && go(w)) { c.wi++; } c.aR.rotation.x = -0.9 + Math.sin(c.t * 7) * 0.5; c.aL.rotation.x = -0.7; }
  else if (c.act === 'tv' || c.act === 'tvjoin') { const sf = sp.sofa ? new V3(sp.sofa.x + Math.cos(sp.sofa.rot) * 0.55, 0, sp.sofa.z - Math.sin(sp.sofa.rot) * 0.55) : new V3(b.x, 0, b.z); if (go(sf, sp.sofa ? sp.sofa.rot : 0)) sit = true; }
  else { if (go(front(sp.fridge, 1.6), sp.fridge ? sp.fridge.rot + Math.PI : 0)) { /* standing */ } }
  c.lieA += (lie - (c.lieA || 0)) * Math.min(1, dt * 3); c.sit = sit; c.stand = !moving;
  if (moving) animWalk(c, 3.4, dt, 0.7); else if (c.act !== 'cook' && c.act !== 'clean') animStand(c);
  if (sit) { c.lL.rotation.x = -1.5; c.lR.rotation.x = -1.5; c.aL.rotation.x = -0.5; c.aR.rotation.x = -0.5; }
  if (c.act === 'clean' && c.wp) FAM.clean = Math.min(100, FAM.clean + dt * 6);
}
function homeLifeTick(dt) {
  const b = myHomeB(); if (!b) return;
  if (FAM.liveIn != null) {
    FAM.clean = Math.max(0, FAM.clean - dt * (100 / 400));
    if (!(b.int && b.int.wife)) { // off-screen housekeeping: she cooks and cleans anyway
      HLIFE.acc += dt; if (HLIFE.acc > 2) { HLIFE.acc = 0; const slot = mealSlot(); FAM.clean = Math.min(100, FAM.clean + 2.5); if (slot && FAM.pantry > 0 && !FAM.plate && FAM.mealDone !== FAM.days + slot) { FAM.pantry--; FAM.plate = 1; FAM.mealDone = FAM.days + slot; const r = liveR(); if (r && contactOf(r)) phoneNotify(r, 'The meal is ready! Come home and eat 🍲'); } }
    }
    if (FAM.decorDay !== FAM.days) { FAM.decorDay = FAM.days; if (FAM.homeLvl < DECOR.length) { FAM.homeLvl++; const d = DECOR[FAM.homeLvl - 1]; famSave(); homeDecorAdd(b, FAM.homeLvl - 1); const r = liveR(); if (r && contactOf(r)) phoneNotify(r, 'I bought ' + d[0] + ' for our home! 🛋️'); msg('🛋️ ' + liveName() + ' bought ' + d[0] + ' for the house', 3500); } }
  }
  if (b.int) {
    if (FAM.liveIn != null && !b.int.wife) homeWifeMake(b);
    else if (FAM.liveIn == null && b.int.wife) { removeCitizen(b.int.wife); b.int.wife = null; }
    { const m = Math.min(b.w, b.d) / 2 - 0.4, ins = Math.abs(P.pos.x - b.x) < m && Math.abs(P.pos.z - b.z) < m, w = b.int.wife; if (ins && !HLIFE.inside && w && FAM.liveIn != null && !(typeof SOFA !== 'undefined' && SOFA.on)) { if (w.act === 'sleep') msg('😴 ' + liveName() + ' is asleep. Do not wake her.', 2200); else if (clock - (HLIFE.welcomeT || -999) > 90) { HLIFE.welcomeT = clock; w.act = 'welcome'; w.wt = 0; w.hugged = 0; } } HLIFE.inside = ins; }
    if (b.int.plateM) b.int.plateM.visible = !!FAM.plate;
  }
}

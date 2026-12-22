// ---- phones: get an NPC's number by talking to them, call or message them, and they really travel to your place ----
const contacts = []; let phoneOpen = false, phoneSel = null;
const phoneEl = document.createElement('div'); phoneEl.id = 'phone'; phoneEl.className = 'gtaphone';
const phoneCss = document.createElement('style'); phoneCss.textContent = `
#phone.gtaphone{position:fixed;right:22px;bottom:14px;width:300px;height:min(580px,88vh);z-index:60;display:none;transform:translateY(108%);transition:transform .28s cubic-bezier(.2,.8,.2,1);font-family:system-ui,sans-serif;color:#fff;user-select:none;-webkit-user-select:none}
#phone.gtaphone.open{transform:none}
@media (max-width:640px){#phone.gtaphone{right:calc(50% - 150px);bottom:8px}}
#phone .pp-frame{position:absolute;inset:0;border-radius:38px;background:#0b0c10;padding:10px;box-shadow:0 18px 50px #000b,inset 0 0 0 2px #3a3d46}
#phone .pp-screen{position:relative;width:100%;height:100%;border-radius:30px;overflow:hidden;background:linear-gradient(160deg,#16314f,#0d1726 55%,#1b1230);display:flex;flex-direction:column}
#phone .pp-status{display:flex;justify-content:space-between;padding:9px 20px 2px;font-size:12px;font-weight:700}
#phone .pp-head{display:flex;align-items:center;gap:8px;padding:6px 12px 8px;font-weight:800;font-size:18px;min-height:36px}
#phone .pp-head .bk{background:rgba(255,255,255,.12);border:0;color:#fff;width:30px;height:30px;border-radius:50%;font-size:15px;cursor:pointer}
#phone .pp-body{flex:1;overflow-y:auto;padding:4px 10px 10px;overscroll-behavior:contain;scrollbar-width:thin}
#phone .pp-nav{display:flex;justify-content:space-around;padding:8px 0 10px;background:rgba(0,0,0,.38)}
#phone .pp-nav button{background:none;border:0;color:#fff;font-size:18px;opacity:.85;cursor:pointer;padding:2px 18px}
#phone .pp-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:18px 6px;padding:20px 6px}
#phone .pp-app{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:11px;cursor:pointer;position:relative}
#phone .pp-ico{width:56px;height:56px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:28px;box-shadow:0 4px 10px #0006}
#phone .pp-badge{position:absolute;top:-5px;right:8px;min-width:18px;height:18px;border-radius:9px;background:#ff3b30;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;padding:0 5px}
#phone .pp-row{display:flex;align-items:center;gap:10px;padding:9px 8px;border-radius:12px;cursor:pointer}
#phone .pp-row:hover{background:rgba(255,255,255,.09)}
#phone .pp-av{width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:17px;flex:none}
#phone .pp-name{font-weight:700;font-size:14px}#phone .pp-sub{font-size:11.5px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px}
#phone .pp-dot{margin-left:auto;background:#ff3b30;border-radius:10px;min-width:20px;height:20px;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;padding:0 5px}
#phone .pp-bub{max-width:78%;padding:7px 11px;border-radius:16px;margin:4px 0;font-size:13px;line-height:1.35;word-wrap:break-word;width:fit-content}
#phone .pp-me{margin-left:auto;background:#2e86de;border-bottom-right-radius:4px}
#phone .pp-them{background:#2b3345;border-bottom-left-radius:4px}
#phone .pp-sys{text-align:center;font-size:11px;opacity:.65;margin:8px 0}
#phone .pp-chips{padding:4px 8px 0;background:rgba(0,0,0,.25)}
#phone .pp-chip{display:inline-block;background:#222c40;border-radius:14px;padding:6px 10px;margin:2px 4px 2px 0;font-size:12px;cursor:pointer}
#phone .pp-comp{display:flex;gap:6px;padding:6px 8px;background:rgba(0,0,0,.25)}
#phone .pp-comp input{flex:1;min-width:0;border-radius:18px;border:0;padding:9px 12px;background:#1d2638;color:#fff;font-size:13px;outline:0}
#phone .pp-btn,#phone .pp-body button{background:#2e86de;color:#fff;border:0;border-radius:18px;padding:8px 14px;font-weight:700;font-size:13px;cursor:pointer;margin:3px 4px 3px 0}
#phone .pp-red{background:#e0443e!important}#phone .pp-green{background:#2ea44f!important}
#phone .pp-big{display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 0 6px;text-align:center}
#phone .pp-big .pp-av{width:78px;height:78px;font-size:32px}
#phone .pp-sect{margin-top:8px;padding-top:6px;border-top:1px solid #fff3;font-size:13px}
#ppbanner{position:fixed;top:74px;right:16px;width:250px;z-index:61;background:rgba(14,18,30,.96);color:#fff;border-radius:14px;padding:9px 12px;font:600 13px system-ui,sans-serif;box-shadow:0 8px 24px #0009;display:none;cursor:pointer;border-left:4px solid #2e86de}
`;
document.head.appendChild(phoneCss); document.body.appendChild(phoneEl);
const ppBanner = document.createElement('div'); ppBanner.id = 'ppbanner'; document.body.appendChild(ppBanner);
const phoneBtn = document.createElement('div'); phoneBtn.className = 'b'; phoneBtn.id = 'phonebtn'; phoneBtn.textContent = '📱'; phoneBtn.className = 'b hudbtn'; document.body.appendChild(phoneBtn);
phoneBtn.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); togglePhone(); }, { passive: false });
const resNumber = r => '07' + String(10000000 + (r.id * 7919 * 131 + 4242) % 89999999);
const contactOf = r => contacts.find(c => c.r === r);
addEventListener('keydown', e => { if (e.code === 'KeyP' && !(document.activeElement && document.activeElement.tagName === 'INPUT')) { e.preventDefault(); togglePhone(); } });
function maybeGiveNumber(r, c) {
  if (contactOf(r)) return false;
  if (Math.random() < 0.65) { contacts.push({ r, log: [], last: Date.now() }); const t = 'Sure! My number is ' + resNumber(r) + '.'; if (c) citizenSay(c, t); ppToast('📱 Saved ' + r.name + ' · ' + resNumber(r) + ' (press P for your phone)'); }
  else if (c) citizenSay(c, "Sorry, I don't give my number to strangers.");
  return true;
}
function resStatus(r) {
  if (r.vis) return { cmd: 'doing what you asked', pickup: 'waiting for you to pick me up', riding: 'in the car with you', go: 'on my way to you', toDoor: 'outside your place', wait: 'outside your place', back: 'heading back home' }[r.vis.st];
  return { home: 'at home', work: 'at work at ' + r.workName, toWork: 'on the road to work', toHome: 'on my way home' }[r.st] || 'around';
}
function nearestBld(p, except) { let best = null, bd = 1e9; for (const b of buildings) { if (b === except) continue; const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < bd) { bd = d; best = b; } } return best; }
function phoneMsg(r, kind, txt) {
  const c = contactOf(r); if (!c) return; const say = (t, ms = 900) => setTimeout(() => phoneNotify(r, t), ms);
  if (txt) { c.log.push('You: ' + txt); if (brainTry(r, txt)) { renderPhone(); return; } c.log.pop(); }
  const out = txt || { how: 'How are you?', where: 'Where are you?', come: 'Come to my place', call: '📞 Calling...' }[kind]; c.log.push('You: ' + out); c.last = Date.now(); renderPhone();
  if (kind === 'call') return say('Hello? It\'s ' + r.name + '. I\'m ' + resStatus(r) + '.', 1500);
  if (kind === 'how') { const f = { teacher: 'Busy with my students!', student: 'Exams are stressing me out.', suit: 'Meetings all day...', worker: 'Hard work, but fine.' }[r.role]; return say(pick(['Doing great, thanks! You?', 'Can\'t complain!', 'Tired but fine.', f || 'All good!'])); }
  if (kind === 'where') return say('I\'m ' + resStatus(r) + '.');
  if (kind === 'chat') { const t = (txt || '').toLowerCase(); return say(/(love|miss|kiss|cute|beautiful|handsome|date)/.test(t) ? pick(['Aww, you are sweet! 😊', 'Haha, stop it, you are making me blush!', 'You are too kind 💕']) : /(thank|thx)/.test(t) ? pick(['Anytime!', 'No problem 😊']) : /(^|\s)(hi|hey|hello|yo|sup)(\s|$|!)/.test(t) ? pick(['Hey! 👋', 'Hi there!', 'Hello! What\'s up?']) : pick(['Haha, okay!', 'Sure!', 'Tell me more.', 'Busy right now, talk later?', '👍', 'Sounds good!'])); }
  if (r.vis) return say('I\'m already coming!');
  if (dayLight < 0.25) return say('It\'s too late and dark. Maybe tomorrow?');
  if (r.st === 'toWork' || r.st === 'toHome' || r.out > 0) return say('I\'m on the road right now. Call me when I get there.');
  const from = r.st === 'work' ? r.wb : r.hb, dst = nearestBld(P.pos, from); if (!dst) return say('Sorry, I can\'t find you.');
  const rt = buildRoute(from, dst); if (rt.T > 240) return say('That\'s too far, it would take me forever.');
  unmatRes(r); r.vis = { st: 'go', el: 0, rt, dst, retries: 0, wait: 0 };
  say('On my way! I\'ll be there in about ' + Math.max(10, Math.round(rt.T / 10) * 10) + ' seconds by ' + (rt.mode === 'car' ? 'car' : 'foot') + '.');
}
// ---- an NPC travelling to you: walks or drives the real roads, waits, then goes home ----
function visPlace(r, w, dt, stand) {
  const dd = Math.hypot(w.x - P.pos.x, w.z - P.pos.z);
  if (dd > 130 || (dd > 100 && !r.c && !r.car)) { if (r.c || r.car) unmatRes(r); return; }
  if (w.m === 'car') {
    if (r.c) { removeCitizen(r.c); r.c = null; }
    if (!r.car) { const c = mkCar(w.x, w.z, w.h, r.col, false, null, true); c.ai = null; c.cm = r; r.car = c; setOccupants(c, [{ seat: 0, name: r.name, seed: r.id + r.name }]); }
    const c = r.car, dh = Math.atan2(Math.sin(w.h - c.h), Math.cos(w.h - c.h)); c.pos.set(w.x, 0, w.z); c.h += dh * Math.min(1, dt * 5); c.mesh.position.copy(c.pos); c.mesh.rotation.y = c.h; c.speed = CAR_SP; animCar(c, dt, dh * 1.5, 0);
  } else {
    if (r.car) { if (r.car !== inCar) removeCar(r.car); r.car = null; }
    if (!r.c) r.c = mkCitizen('commuter', w.x, w.z, w.h, { role: r.role, name: r.name, label: r.label, res: r });
    const c = r.c; if (c.faceT > 0) return; c.pos.set(w.x, 0, w.z); c.yaw = w.h; c.stand = !!stand;
  }
}
function updateVisit(r, dt) {
  const v = r.vis;
  if (r.c && r.c.indoor) unmatRes(r); // they get up and leave the house
  if (r.c && (r.c.dead || r.c.fleeT > 0 || r.c.downT > 0) && v.st === 'cmd') { r.vis = null; return; }
  if (v.st === 'cmd') return brainMove(r, dt);
  if (v.st === 'pickup' || v.st === 'riding') return brPickup(r, dt);
  if (r.car && (r.car === inCar || r.car.dead || r.car.stolen)) { r.car = null; r.vis = null; r.out = 40; return; }
  if (r.c && r.c.dead) { r.c = null; r.vis = null; r.out = 60; return; }
  if (r.c && (r.c.fleeT > 0 || r.c.downT > 0)) { r.vis = null; return; }
  const last = v.rt.pts[v.rt.pts.length - 1];
  if (v.st === 'go' || v.st === 'back') {
    v.el += dt; const w = routeAt(v.rt, Math.min(v.el, v.rt.T), false); visPlace(r, w, dt, false);
    if (v.el < v.rt.T) return;
    if (v.st === 'back') { unmatRes(r); r.vis = null; return; }
    if (Math.hypot(last.x - P.pos.x, last.z - P.pos.z) > 70 && v.retries < 2) { const nb = nearestBld(P.pos, v.dst); if (nb) { v.retries++; v.rt = buildRoute(v.dst, nb); v.dst = nb; v.el = 0; phoneNotify(r, 'Where did you go? I\'m coming to you.'); return; } }
    v.st = 'wait'; v.wait = 100; v.pos = new V3(last.x, 0, last.z); v.h = w.h; phoneNotify(r, 'I\'m here! Outside your place.');
  } else if (v.st === 'wait') {
    const d = Math.hypot(P.pos.x - v.pos.x, P.pos.z - v.pos.z); v.wait -= dt * (d > 150 ? 3 : 1); let moving = false;
    if (d < 45 && d > 2.5) { moving = !navStep(v.nav || (v.nav = {}), v.pos, P.pos, 2.2, dt, 2.5); if (v.nav.h !== undefined) v.h = v.nav.h; }
    visPlace(r, { x: v.pos.x, z: v.pos.z, h: v.h, m: 'walk' }, dt, !moving);
    if (v.wait <= 0) { v.st = 'toDoor'; phoneNotify(r, 'I have to go now. See you!'); }
  } else {
    const dx = last.x - v.pos.x, dz = last.z - v.pos.z, d = Math.hypot(dx, dz);
    if (d > 1) { navStep(v.nav || (v.nav = {}), v.pos, last, 2.4, dt, 0.9); if (v.nav.h !== undefined) v.h = v.nav.h; visPlace(r, { x: v.pos.x, z: v.pos.z, h: v.h, m: 'walk' }, dt, false); }
    else { v.st = 'back'; v.el = 0; v.rt = buildRoute(v.dst, r.hb); }
  }
}
// ---------- GTA-style phone: home screen, Contacts, Messages (scrollable chats + typing), Calls, Family, Map ----------
const PP = { scr: 'home', c: null, call: null, calls: [], tm: 0, bt: 0, tick: 0 };
const ppCol = ['#e74c3c', '#e67e22', '#27ae60', '#2980b9', '#8e44ad', '#16a085', '#d35400', '#c0392b'];
const ppEsc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const ppAv = r => '<div class="pp-av" style="background:' + ppCol[r.id % ppCol.length] + '">' + ppEsc(r.name[0] || '?') + '</div>';
const ppTime = () => { const h = Math.floor(dayT * 24) % 24, m = Math.floor((dayT * 24 % 1) * 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };
const ppUnread = () => contacts.reduce((a, c) => a + (c.unread || 0), 0);
function ppBadge() { const n = ppUnread(); phoneBtn.textContent = n ? '📱' + n : '📱'; }
function ppToast(txt, c) { ppBanner.textContent = txt; ppBanner.style.display = 'block'; ppBanner.onclick = () => { ppBanner.style.display = 'none'; if (c) { PP.c = c; PP.scr = 'thread'; } else PP.scr = 'contacts'; if (!phoneOpen) openPhone(); else renderPhone(); }; clearTimeout(PP.bt); PP.bt = setTimeout(() => { ppBanner.style.display = 'none'; }, 4800); }
function openPhone() {
  if (shopOpen) return; phoneOpen = true; shopOpen = true; for (const k in keys) keys[k] = false; document.exitPointerLock && document.exitPointerLock();
  ppBanner.style.display = 'none'; if (PP.scr === 'call' && !PP.call) PP.scr = 'home'; renderPhone(); phoneEl.style.display = 'block'; setTimeout(() => phoneEl.classList.add('open'), 30);
}
function closePhone() { phoneOpen = false; shopOpen = false; if (PP.call) ppEndCall(true); PP.scr = 'home'; PP.c = null; phoneEl.classList.remove('open'); setTimeout(() => { if (!phoneOpen) phoneEl.style.display = 'none'; }, 300); }
function togglePhone() { phoneOpen ? closePhone() : openPhone(); }
function phoneNotify(r, text) {
  const c = contactOf(r); if (!c) return; c.log.push(r.name + ': ' + text); c.last = Date.now();
  if (phoneOpen && PP.scr === 'thread' && PP.c === c) { c.unread = 0; renderPhone(); return; }
  c.unread = (c.unread || 0) + 1; ppBadge(); sfx('click'); if (phoneOpen) renderPhone(); else ppToast('💬 ' + r.name + ': ' + text, c);
}
function ppClassify(t) {
  t = t.toLowerCase();
  if (/(where|location|wya)/.test(t)) return 'where'; if (/(come|visit|my place|meet|over here|pick me|hang out|see you)/.test(t)) return 'come'; if (/(how are|how r u|hows|how's|what's up|whats up|wassup|how you)/.test(t)) return 'how'; return 'chat';
}
function ppSend(c, text) { text = (text || '').trim().slice(0, 120); if (!text) return; c.last = Date.now(); phoneMsg(c.r, ppClassify(text), text); }
function ppStartCall(c) {
  if (PP.call) return; const r = c.r, call = { c, st: 'ring', t0: Date.now(), line: '', n: 0 }; PP.call = call; PP.scr = 'call'; PP.c = c; PP.calls.unshift({ c, t: ppTime() }); if (PP.calls.length > 20) PP.calls.pop(); renderPhone();
  setTimeout(() => { if (PP.call !== call) return; call.st = 'live'; call.t0 = Date.now(); call.line = pick(["Hello? It's " + r.name + '. I\'m ' + resStatus(r) + '.', 'Hey you! I\'m ' + resStatus(r) + '. What\'s up?', 'Hi! I\'m ' + resStatus(r) + '. Everything okay?']); c.log.push('📞 Call with ' + r.name); c.log.push(r.name + ': ' + call.line); c.last = Date.now(); renderPhone(); }, 1400);
}
function ppEndCall(silent) { const call = PP.call; if (!call) return; const secs = Math.round((Date.now() - call.t0) / 1000); if (call.st === 'live') call.c.log.push('📞 Call ended · ' + Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')); PP.call = null; if (!silent) { PP.scr = 'contact'; renderPhone(); } }
function renderPhone() {
  const e = phoneEl, oldB = e.querySelector('.pp-body'), key = PP.scr + (PP.c ? PP.c.r.id : ''), st = oldB && PP._key === key ? oldB.scrollTop : 0, hadInput = !!e.querySelector('input:focus'), inVal = (e.querySelector('.pp-comp input') || {}).value || ''; PP._key = key;
  e.innerHTML = ''; const mk = (tag, cls, html) => { const d = document.createElement(tag); if (cls) d.className = cls; if (html !== undefined) d.innerHTML = html; return d; };
  const fr = mk('div', 'pp-frame'), sc = mk('div', 'pp-screen'); fr.appendChild(sc); e.appendChild(fr);
  sc.appendChild(mk('div', 'pp-status', '<span>' + ppTime() + '</span><span>▂▄▆ 5G 🔋</span>'));
  const titles = { home: '', contacts: 'Contacts', contact: 'Contact', msgs: 'Messages', thread: PP.c ? ppEsc(PP.c.r.name) : '', calls: 'Calls', call: '', family: 'Family' }, head = mk('div', 'pp-head');
  if (PP.scr !== 'home') { const bk = mk('button', 'bk', '◀'); bk.onclick = ppBack; head.appendChild(bk); } head.appendChild(mk('span', '', titles[PP.scr] || (PP.scr === 'home' ? ppTime().length ? 'Phone' : '' : '')));
  if (PP.scr === 'thread' && PP.c) { const cb = mk('button', 'bk', '📞'); cb.style.marginLeft = 'auto'; cb.onclick = () => ppStartCall(PP.c); head.appendChild(cb); }
  sc.appendChild(head); const body = mk('div', 'pp-body'); sc.appendChild(body); const go = (s, c) => { PP.scr = s; if (c !== undefined) PP.c = c; renderPhone(); };
  const rowOf = (c, sub, onclick, dot) => { const r = mk('div', 'pp-row', ppAv(c.r) + '<div><div class="pp-name">' + ppEsc(c.r.name) + '</div><div class="pp-sub">' + sub + '</div></div>' + (dot ? '<div class="pp-dot">' + dot + '</div>' : '')); r.onclick = onclick; return r; };
  const byName = [...contacts].sort((a, b) => a.r.name.localeCompare(b.r.name)), empty = () => mk('p', '', '<div style="opacity:.75;padding:18px 8px;line-height:1.5">No contacts yet.<br>Walk up to someone and press <b>Y</b> to ask for their number.</div>');
  if (PP.scr === 'home') {
    const g = mk('div', 'pp-grid'), apps = [['Contacts', '👤', '#2ea44f', 'contacts', 0], ['Messages', '💬', '#2e86de', 'msgs', ppUnread()], ['Calls', '📞', '#e0443e', 'calls', 0], ['Family', '❤️', '#c2185b', 'family', 0], ['Home', '🏠', '#27ae60', 'home', 0], ['Map', '🗺️', '#f39c12', 'map', 0]];
    for (const [n, ic, col, s, b] of apps) { const a = mk('div', 'pp-app', '<div class="pp-ico" style="background:' + col + '">' + ic + '</div>' + n + (b ? '<div class="pp-badge">' + b + '</div>' : '')); a.onclick = () => { if (s === 'map') { closePhone(); if (typeof openMap === 'function') openMap(); } else if (s === 'home') { closePhone(); goHome(); } else go(s, null); }; g.appendChild(a); }
    body.appendChild(g); body.appendChild(mk('div', 'pp-sub', '<div style="text-align:center;opacity:.6;padding:6px">' + contacts.length + ' contact' + (contacts.length === 1 ? '' : 's') + ' · scroll or use ↑ ↓</div>'));
  } else if (PP.scr === 'contacts') {
    if (!byName.length) body.appendChild(empty()); for (const c of byName) body.appendChild(rowOf(c, ppEsc(c.r.label) + ' · ' + resNumber(c.r), () => go('contact', c)));
  } else if (PP.scr === 'contact' && PP.c && contacts.includes(PP.c)) {
    const c = PP.c, r = c.r; body.appendChild(mk('div', 'pp-big', ppAv(r) + '<div style="font-size:19px;font-weight:800">' + ppEsc(r.name) + '</div><div class="pp-sub" style="max-width:none">' + ppEsc(r.label) + ' · ' + resNumber(r) + '</div><div class="pp-sub" style="max-width:none">' + ppEsc(r.name) + ' is ' + ppEsc(resStatus(r)) + '</div>'));
    const row = mk('div', ''); row.style.textAlign = 'center'; const cb = mk('button', 'pp-green', '📞 Call'), mb = mk('button', '', '💬 Message'); cb.onclick = () => ppStartCall(c); mb.onclick = () => go('thread', c); row.append(cb, mb); body.appendChild(row);
    const rel = mk('div', 'pp-sect'); body.appendChild(rel); famPhone(r, rel);
  } else if (PP.scr === 'msgs') {
    if (!contacts.length) body.appendChild(empty()); const by = [...contacts].sort((a, b) => (b.last || 0) - (a.last || 0) || a.r.name.localeCompare(b.r.name));
    for (const c of by) { const lastL = c.log.filter(t => !t.startsWith('📞')).slice(-1)[0]; body.appendChild(rowOf(c, lastL ? ppEsc(lastL.replace(/^You: /, 'You: ')) : '<i>Tap to send a message</i>', () => { c.unread = 0; ppBadge(); go('thread', c); }, c.unread || 0)); }
  } else if (PP.scr === 'thread' && PP.c && contacts.includes(PP.c)) {
    const c = PP.c; c.unread = 0; ppBadge(); body.style.display = 'flex'; body.style.flexDirection = 'column';
    if (!c.log.length) body.appendChild(mk('div', 'pp-sys', 'No messages yet. Say hi 👋'));
    for (const t of c.log.slice(-60)) { if (t.startsWith('📞')) body.appendChild(mk('div', 'pp-sys', ppEsc(t))); else if (t.startsWith('You: ')) body.appendChild(mk('div', 'pp-bub pp-me', ppEsc(t.slice(5)))); else body.appendChild(mk('div', 'pp-bub pp-them', ppEsc(t.replace(new RegExp('^' + c.r.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ': '), '')))); }
    const chips = mk('div', 'pp-chips'); for (const t of ['How are you?', 'Where are you?', 'Come to my place']) { const ch = mk('span', 'pp-chip', t); ch.onclick = () => ppSend(c, t); chips.appendChild(ch); } sc.appendChild(chips);
    const comp = mk('div', 'pp-comp'), inp = document.createElement('input'); inp.type = 'text'; inp.placeholder = 'Type a message…'; inp.maxLength = 120; inp.value = inVal; for (const ev of ['keydown', 'keyup', 'keypress']) inp.addEventListener(ev, x => { x.stopPropagation(); if (ev === 'keydown' && x.key === 'Enter') { const v = inp.value; inp.value = ''; ppSend(c, v); } });
    const sb = mk('button', 'pp-btn', 'Send'); sb.onclick = () => { const v = inp.value; inp.value = ''; ppSend(c, v); }; comp.append(inp, sb); sc.appendChild(comp); if (hadInput || PP._focus) { setTimeout(() => inp.focus(), 0); PP._focus = 0; }
    setTimeout(() => { body.scrollTop = body.scrollHeight; }, 0);
  } else if (PP.scr === 'calls') {
    if (PP.calls.length) { body.appendChild(mk('div', 'pp-sub', '<b>Recent</b>')); for (const x of PP.calls) body.appendChild(rowOf(x.c, '📞 ' + x.t, () => ppStartCall(x.c))); }
    body.appendChild(mk('div', 'pp-sub', '<div style="margin-top:10px"><b>Contacts</b></div>')); if (!byName.length) body.appendChild(empty()); for (const c of byName) body.appendChild(rowOf(c, 'Tap to call', () => ppStartCall(c)));
  } else if (PP.scr === 'call' && PP.call) {
    const k = PP.call, r = k.c.r, secs = Math.round((Date.now() - k.t0) / 1000);
    body.appendChild(mk('div', 'pp-big', ppAv(r) + '<div style="font-size:20px;font-weight:800">' + ppEsc(r.name) + '</div><div id="ppcs" class="pp-sub" style="max-width:none">' + (k.st === 'ring' ? 'Calling…' : 'Connected · ' + Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')) + '</div>' + (k.line ? '<div class="pp-bub pp-them" style="margin-top:12px;text-align:left">' + ppEsc(k.line) + '</div>' : '')));
    const row = mk('div', ''); row.style.textAlign = 'center'; const eb = mk('button', 'pp-red', '📵 End call'), mb = mk('button', '', '💬 Message'); eb.onclick = () => ppEndCall(); mb.onclick = () => { const c = k.c; ppEndCall(true); go('thread', c); }; row.append(eb, mb); body.appendChild(row);
  } else if (PP.scr === 'family') {
    const f = mk('div', ''); body.appendChild(f); famSection(f); if (!f.children.length) f.innerHTML = '<div style="opacity:.75;padding:18px 8px;line-height:1.5">No family yet. Date someone from your contacts, gain affection, then propose 💍</div>';
  } else { PP.scr = 'home'; return renderPhone(); }
  const nav = mk('div', 'pp-nav'); for (const [t, f] of [['◀', ppBack], ['⬤', () => { if (PP.call) ppEndCall(true); go('home', null); }], ['✕', closePhone]]) { const b = mk('button', '', t); b.onclick = f; nav.appendChild(b); } sc.appendChild(nav);
  if (st && PP.scr !== 'thread') body.scrollTop = st;
}
function ppBack() { if (PP.scr === 'call') return ppEndCall(); const m = { contact: 'contacts', thread: 'msgs', contacts: 'home', msgs: 'home', calls: 'home', family: 'home' }; PP.scr = m[PP.scr] || 'home'; if (PP.scr === 'contacts' || PP.scr === 'home') PP.c = PP.scr === 'home' ? null : PP.c; renderPhone(); }
setInterval(() => { if (phoneOpen && PP.scr === 'call' && PP.call) { const k = PP.call, el = $('ppcs'); if (el && k.st === 'live') { const s = Math.round((Date.now() - k.t0) / 1000); el.textContent = 'Connected · ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); } } }, 500);
addEventListener('keydown', e => { if (!phoneOpen || (document.activeElement && document.activeElement.tagName === 'INPUT')) return; const b = phoneEl.querySelector('.pp-body'); if (e.code === 'ArrowDown' && b) { b.scrollTop += 70; e.preventDefault(); } else if (e.code === 'ArrowUp' && b) { b.scrollTop -= 70; e.preventDefault(); } else if (e.code === 'Backspace' || e.code === 'ArrowLeft') { ppBack(); e.preventDefault(); } });

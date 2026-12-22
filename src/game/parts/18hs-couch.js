// ---------- COUCH + TV (sit down with her, change channels) and the "welcome home" hug ----------
const SOFA = { on: null, t: 0, said: 0, lastAff: 0 };
const TV = { cv: null, ctx: null, mat: null, tex: null, ch: 0, t: 0, acc: 0, noise: 0, dark: null };
const CHANNELS = ['📰 NEWS', '🎨 CARTOONS', '⚽ FOOTBALL', '🎬 MOVIE', '🍳 COOKING', '🌍 LIVE TV'];
function tvEnsure() { if (TV.cv) return !!TV.ctx; TV.cv = document.createElement('canvas'); TV.cv.width = 128; TV.cv.height = 72; TV.ctx = TV.cv.getContext && TV.cv.getContext('2d'); if (!TV.ctx) return false; TV.tex = new THREE.CanvasTexture(TV.cv); TV.mat = new THREE.MeshBasicMaterial({ map: TV.tex }); return true; }
function tvScreen(b) { const s = b && b.spots && b.spots.tv && b.spots.tv.g; return s && s.userData && s.userData.screen; }
function tvDraw(dt) {
  const c = TV.ctx; if (!c) return; TV.t += dt; const t = TV.t, W = 128, H = 72, k = TV.ch, R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, C = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); };
  if (TV.noise > 0) { TV.noise -= dt; for (let i = 0; i < 60; i++) R(Math.random() * W, Math.random() * H, 10, 4, Math.random() < 0.5 ? '#ddd' : '#333'); }
  else if (k === 0) { R(0, 0, W, H, '#143a6b'); R(0, 0, W, 6, '#0d2749'); C(64, 22, 8, '#f1c9a0'); R(52, 30, 24, 20, '#222'); R(30, 50, 68, 8, '#6b4b2a'); R(0, 61, W, 11, '#c0392b'); c.fillStyle = '#fff'; c.font = '8px sans-serif'; c.fillText('BREAKING: LOCAL HERO STOCKS UP ON GROCERIES · WIFE COOKS DINNER · FOOTBALL TONIGHT ·', W - (t * 28) % 420, 69); }
  else if (k === 1) { R(0, 0, W, H, '#ffd54f'); R(0, 56, W, 16, '#43a047'); C(64 + Math.sin(t * 2) * 40, 44 - Math.abs(Math.sin(t * 3)) * 26, 8, '#e53935'); R(20 + Math.sin(t * 1.3) * 6, 40, 14, 16, '#1e88e5'); C(98, 22 + Math.sin(t * 2) * 3, 10, '#fff'); C(95, 20, 2, '#000'); C(101, 20, 2, '#000'); }
  else if (k === 2) { R(0, 0, W, H, '#2e7d32'); c.strokeStyle = '#fff'; c.lineWidth = 1; c.strokeRect(6, 8, W - 12, H - 16); c.beginPath(); c.moveTo(64, 8); c.lineTo(64, H - 8); c.stroke(); for (let i = 0; i < 8; i++) C(64 + Math.sin(t * 1.1 + i * 1.7) * (20 + i * 4), 36 + Math.cos(t * 0.9 + i * 2.3) * 18, 3, i < 4 ? '#e53935' : '#1e88e5'); C(64 + Math.sin(t * 2.1) * 34, 36 + Math.cos(t * 1.7) * 16, 2, '#fff'); R(4, 1, 38, 8, '#000a'); c.fillStyle = '#fff'; c.font = '7px sans-serif'; c.fillText('RED 2 - 1 BLUE', 6, 8); }
  else if (k === 3) { R(0, 0, W, H, '#0b0b12'); C(96, 20, 9, '#e8e4c8'); R(0, 52, W, 20, '#1a1a2a'); R(40 + (t * 20) % 60 - 20, 36, 6, 16, '#000'); C(43 + (t * 20) % 60 - 20, 33, 4, '#000'); R(0, 0, W, 8, '#000'); R(0, 64, W, 8, '#000'); c.fillStyle = '#fff'; c.font = '7px sans-serif'; c.fillText(Math.floor(t / 4) % 2 ? '"Run! Do not look back!"' : '"I will always find you."', 22, 61); }
  else if (k === 5) { R(0, 0, W, H, '#0b2b3a'); for (let i = 0; i < 12; i++) R(8 + i * 9.5, 56 - (Math.abs(Math.sin(t * 3 + i * 1.3)) * 22 + 4), 6, 22 + 4, i % 3 ? '#2ecc71' : '#27ae60'); C(64, 22, 13 + Math.sin(t * 4) * 1.5, '#e74c3c'); c.fillStyle = '#fff'; c.font = '10px sans-serif'; c.fillText('LIVE', 52, 26); c.font = '7px sans-serif'; c.fillText('tvgarden.world · real channels', 14, 68); }
  else { R(0, 0, W, H, '#f5e6c8'); R(40, 40, 48, 22, '#555'); R(36, 36, 56, 6, '#777'); for (let i = 0; i < 4; i++) C(52 + i * 8, 30 - ((t * 14 + i * 9) % 22), 4 + i % 2, 'rgba(255,255,255,.7)'); R(56, 6, 16, 8, '#fff'); C(64, 6, 8, '#fff'); c.fillStyle = '#333'; c.font = '8px sans-serif'; c.fillText('COOK WITH ME', 34, 68); }
  c.fillStyle = '#000a'; c.fillRect(0, 0, 54, 9); c.fillStyle = '#fff'; c.font = '7px sans-serif'; c.fillText('CH ' + (k + 1) + ' ' + CHANNELS[k].slice(3), 2, 7);
  TV.tex.needsUpdate = true;
}
function tvChannel(d) { TV.ch = (TV.ch + d + CHANNELS.length) % CHANNELS.length; TV.noise = 0.25; TV.t = 0; if (SOFA.on && TV.ch === CHANNELS.length - 1) liveOpen(); else liveClose(); }
function sofaSit(b) {
  if (SOFA.on) return; const sp = b && b.spots && b.spots.sofa; if (!sp) { msg('The sofa is not ready yet', 1500); return; }
  const rx = Math.cos(sp.rot), rz = -Math.sin(sp.rot); SOFA.on = { b, sp, yaw0: sp.rot + Math.PI }; SOFA.t = 0; SOFA.said = 0; P.pos.set(sp.x - rx * 0.55, 0, sp.z - rz * 0.55); P.vel.set(0, 0, 0); P.yaw = SOFA.on.yaw0; P.pitch = 0; for (const k in keys) keys[k] = false;
  msg('🛋 You sit down · ◀ ▶ change channel (the last one is 🌍 LIVE TV) · E or move to stand up', 4800); sfx('click'); if (TV.ch === CHANNELS.length - 1) liveOpen();
}
function sofaStand() { const s = SOFA.on; if (!s) return; liveClose(); SOFA.on = null; const sp = s.sp, rx = Math.cos(sp.rot), rz = -Math.sin(sp.rot); P.pos.set(sp.x - rx * 1.9, 0, sp.z - rz * 1.9); P.vel.set(0, 0, 0); P.yaw = sp.rot + Math.PI; cam.position.set(P.pos.x, 1.55, P.pos.z); }
function sofaStep(dt) {
  const s = SOFA.on; if (!s) return; if (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.Space || Math.hypot(joy.x, joy.y) > 0.4) { sofaStand(); return; }
  const sp = s.sp, rx = Math.cos(sp.rot), rz = -Math.sin(sp.rot); P.pos.set(sp.x - rx * 0.55, 0, sp.z - rz * 0.55); P.vel.set(0, 0, 0); P.ground = true;
  let d = ((P.yaw - s.yaw0 + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; d = Math.max(-1.15, Math.min(1.15, d)); P.yaw = s.yaw0 + d; P.pitch = Math.max(-0.6, Math.min(0.45, P.pitch));
  cam.position.set(P.pos.x, 1.12, P.pos.z); cam.rotation.set(P.pitch, P.yaw, 0);
}
function wifeLine() {
  const w = [], r = FAM.liveIn; if (FAM.plate) w.push('Dinner is ready, come and eat! 🍲'); if (HUN.v < 35) w.push(FAM.pantry > 0 ? 'You look hungry. There is food in the fridge.' : 'You look hungry, but we have no food. Can you buy groceries? 🛒');
  if (FAM.clean < 45) w.push('The house is a mess today... I am about to clean.'); if (FAM.homeLvl > 0) w.push('Do you like the ' + DECOR[FAM.homeLvl - 1][0].replace(/^a /, '') + ' I bought? 🛋️'); if (SOFA.on) w.push('This is nice. Just us and the TV. 💕');
  else w.push('Want to sit on the sofa and watch TV with me? 📺'); if ((FAM.aff[r] || 0) >= 90) w.push('I love coming home to you.'); return w.length ? pick(w) : null;
}
function welcomeEffects(c) {
  const hr = dayT * 24; let line = FAM.plate ? 'Welcome home, love! Dinner is ready 🍲' : hr >= 18 || hr < 5 ? pick(['Welcome home, love! 💕 Long day?', 'You are home! I missed you. 🤗']) : pick(['Welcome home! 🤗', 'There you are! I missed you.', 'Hi love, welcome back! 💕']);
  citizenSay(c, line); if (FAM.hug !== FAM.days) { FAM.hug = FAM.days; P.hp = Math.min(maxHp(), P.hp + 30); hud(); msg('🤗 ' + liveName() + ' hugged you: +30 HP', 2600); } else msg('🤗 Welcome home!', 1600);
  if (FAM.liveIn != null) { FAM.aff[FAM.liveIn] = Math.min(100, (FAM.aff[FAM.liveIn] || 0) + 1); famSave(); } sfx('click');
}
let couchUI = null;
function couchTick(dt) {
  const b = myHomeB(); if (!b) return;
  if (!couchUI) { couchUI = document.createElement('div'); couchUI.style.cssText = 'position:fixed;left:50%;bottom:120px;transform:translateX(-50%);z-index:48;display:none;gap:8px;align-items:center;padding:8px 12px;border-radius:14px;background:rgba(0,0,0,.7);color:#fff;font:700 13px system-ui,sans-serif;pointer-events:auto'; const mk = (t, f) => { const x = document.createElement('button'); x.textContent = t; x.style.cssText = 'background:#1d2b3a;color:#fff;border:1px solid #4a6b8a;border-radius:8px;padding:6px 10px;font:700 13px system-ui;cursor:pointer'; x.addEventListener('click', e => { e.stopPropagation(); f(); }); return x; }; couchUI._lab = document.createElement('span'); couchUI.append(mk('◀', () => tvChannel(-1)), couchUI._lab, mk('▶', () => tvChannel(1)), mk('🛋 Stand up', sofaStand)); document.body.appendChild(couchUI); }
  const w = b.int && b.int.wife, watching = !!(SOFA.on || (w && (w.act === 'tv' || w.act === 'tvjoin'))), scr = b.int ? tvScreen(b) : null;
  if (scr) { if (watching && tvEnsure()) { if (scr.material !== TV.mat) { TV.dark = scr.material; scr.material = TV.mat; } TV.acc += dt; if (TV.acc > 0.12) { tvDraw(TV.acc); TV.acc = 0; } } else if (TV.dark && scr.material === TV.mat) scr.material = TV.dark; }
  couchUI.style.display = SOFA.on ? 'flex' : 'none'; if (SOFA.on) { couchUI._lab.textContent = '📺 ' + CHANNELS[TV.ch]; SOFA.t += dt;
    const ww = b.int && b.int.wife; if (ww && ww.act === 'tvjoin' && dist2(ww.pos, P.pos) < 2.5) { if (!SOFA.said) { SOFA.said = 1; citizenSay(ww, pick(['Mind if I join you? 💕', 'Scoot over, I want to watch too!'])); } SOFA.lastAff += dt; if (SOFA.lastAff >= 15) { SOFA.lastAff = 0; if (FAM.liveIn != null) { FAM.aff[FAM.liveIn] = Math.min(100, (FAM.aff[FAM.liveIn] || 0) + 1); famSave(); } P.hp = Math.min(maxHp(), P.hp + 4); hud(); if (!SOFA.qt) { SOFA.qt = 1; msg('💕 Quality time with ' + liveName() + ' (affection up, you relax)', 3500); } } }
    else if (SOFA.t > 4 && !SOFA.said && FAM.liveIn != null && b.int && b.int.wife && b.int.wife.act !== 'sleep') { /* she will join shortly */ } }
}

// ----- 🌍 LIVE TV: real channels from tvgarden.world (their official iframe embed, per-country pages) -----
const LIVE = { el: null, fr: null, cc: null, on: 0, chips: [] };
const LIVE_CC = [['', '🌍 World'], ['ug', '🇺🇬 Uganda'], ['ke', '🇰🇪 Kenya'], ['ng', '🇳🇬 Nigeria'], ['za', '🇿🇦 S. Africa'], ['gb', '🇬🇧 UK'], ['us', '🇺🇸 USA'], ['in', '🇮🇳 India'], ['fr', '🇫🇷 France'], ['br', '🇧🇷 Brazil']];
const liveUrl = cc => 'https://tvgarden.world/' + (cc ? 'tv/' + cc : '');
function liveDefaultCC() { try { const s = localStorage.getItem('mw_tvcc'); if (s !== null) return s; } catch (e) {} let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {} return tz === 'Africa/Kampala' ? 'ug' : 'us'; }
function liveBuild() {
  const el = document.createElement('div'); el.id = 'livetv'; el.style.cssText = 'position:fixed;left:50%;top:6%;transform:translateX(-50%);width:min(95vw,1000px);height:min(76vh,620px);z-index:47;display:none;flex-direction:column;background:#0b0e14;border:7px solid #1b1c21;border-radius:18px;box-shadow:0 20px 60px #000c,inset 0 0 0 2px #3a3d46;overflow:hidden;font-family:system-ui,sans-serif;color:#fff';
  const bar = document.createElement('div'); bar.style.cssText = 'display:flex;gap:6px;align-items:center;padding:6px 8px;background:#12151c;flex:none;overflow-x:auto;white-space:nowrap';
  const mk = (t, f, extra) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'background:#1d2b3a;color:#fff;border:1px solid #4a6b8a;border-radius:14px;padding:5px 10px;font:700 12px system-ui;cursor:pointer;flex:none;' + (extra || ''); b.addEventListener('click', e => { e.stopPropagation(); f(); }); return b; };
  const lab = document.createElement('span'); lab.textContent = '📡 LIVE'; lab.style.cssText = 'font:800 12px system-ui;color:#ff6b6b;flex:none;margin-right:2px'; bar.appendChild(lab);
  for (const [cc, name] of LIVE_CC) { const b = mk(name, () => liveSet(cc)); b.dataset.cc = cc; LIVE.chips.push(b); bar.appendChild(b); }
  bar.appendChild(mk('🛋 Stand', () => { sofaStand(); }, 'margin-left:auto;background:#3a2330;border-color:#8a4a6b')); bar.appendChild(mk('✕ Close TV', () => { TV.ch = 0; TV.noise = 0.25; TV.t = 0; liveClose(); }, 'background:#3a2323;border-color:#8a4a4a'));
  const fr = document.createElement('iframe'); fr.style.cssText = 'flex:1;border:0;width:100%;background:#000'; fr.setAttribute('allow', 'autoplay; fullscreen; encrypted-media; picture-in-picture'); fr.setAttribute('allowfullscreen', ''); fr.setAttribute('referrerpolicy', 'no-referrer-when-downgrade'); fr.setAttribute('title', 'Live TV');
  const note = document.createElement('div'); note.style.cssText = 'flex:none;font:600 10.5px system-ui;opacity:.6;padding:3px 10px;background:#12151c'; note.textContent = 'Real live channels from tvgarden.world (needs internet). Pick a channel inside the TV. They show their own ads.';
  el.append(bar, fr, note); document.body.appendChild(el); LIVE.el = el; LIVE.fr = fr; return el;
}
function liveSet(cc) { LIVE.cc = cc; try { localStorage.setItem('mw_tvcc', cc); } catch (e) {} for (const b of LIVE.chips) b.style.background = b.dataset.cc === cc ? '#2e86de' : '#1d2b3a'; if (LIVE.fr) LIVE.fr.src = liveUrl(cc); }
function liveOpen() { if (!LIVE.el) liveBuild(); LIVE.on = 1; LIVE.el.style.display = 'flex'; try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {} for (const k in keys) keys[k] = false; liveSet(LIVE.cc === null ? liveDefaultCC() : LIVE.cc); }
function liveClose() { if (!LIVE.el || !LIVE.on) return; LIVE.on = 0; LIVE.el.style.display = 'none'; LIVE.fr.src = 'about:blank'; }

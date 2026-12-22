// ---------- ASK FOR A NUMBER: press Y (or the 📱 button) next to a named person. They can say no. Admin mode: always works. ----------
const ASKUI = { el: null, c: null };
const askAdmin = () => typeof ADMIN !== 'undefined' && !!ADMIN.on;
function askResident(c) { // anyone on the street can be asked: a passer-by is matched to one of the town's real residents
  if (c.res) return c.res; if (c._askRes) return c._askRes;
  const free = residents.filter(x => !x.c && !x.vis && !contactOf(x) && !x._adopted), r = free.length ? pick(free) : null;
  if (r) { c._askRes = r; r._adopted = c; c.name = r.name; } return r;
}
function askNumber(c) {
  if (!c || c.dead) return;
  if (c.job === 'kid' || (c.fam && c.fam.kid)) { citizenSay(c, 'I am not allowed to talk about that.'); return; }
  if (c.job === 'guard' || c.job === 'cop') { citizenSay(c, "I'm on duty. I can't give out my number."); return; }
  const r = askResident(c);
  if (!r) { citizenSay(c, 'Sorry, my phone is dead.'); return; }
  if (contactOf(r)) { msg('📱 ' + r.name + ' is already in your phone', 1600); return; }
  const now = performance.now() / 1000, admin = askAdmin();
  if (!admin && c.askBlock && now < c.askBlock) { citizenSay(c, pick(['Stop bothering me!', 'I said no. Go away.', 'Leave me alone.'])); return; }
  c.faceT = 3; sfx('click'); msg(admin ? '🧑 "Give me your number. Now."' : '🧑 "Hey, can I get your number?"', 2200);
  const ok = admin || Math.random() < 0.55;
  if (ok) { contacts.push({ r, log: [], last: Date.now() }); ppToast('📱 Saved ' + r.name + ' · ' + resNumber(r) + (admin ? ' (admin: forced)' : '') + ' (press P for your phone)'); }
  else { c.askFail = (c.askFail || 0) + 1; if (c.askFail >= 2) { c.askFail = 0; c.askBlock = now + 90; } }
  const blocked = !ok && c.askBlock && c.askBlock > now;
  setTimeout(() => { if (c.dead) return; citizenSay(c, ok ? (admin ? 'O-okay, okay! It is ' + resNumber(r) + '.' : pick(['Sure, why not! It is ', "Alright, you seem nice. It's "]) + resNumber(r) + '.') : blocked ? 'Stop asking! I am NOT giving you my number.' : pick(["Sorry, I don't give my number to strangers.", 'Hmm, not today.', 'Maybe if I knew you better.'])); }, 650);
}
function askKey() { if (typeof inCar !== 'undefined' && inCar) return false; if (shopOpen || phoneOpen || mapOpen) return false; const c = nearestCitizen(); if (!c) return false; askNumber(c); return true; }
function askUiTick() {
  if (!ASKUI.el) {
    const el = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;bottom:170px;transform:translateX(-50%);z-index:45;display:none;padding:6px 8px;border-radius:14px;background:rgba(0,0,0,.66);pointer-events:auto';
    const b = document.createElement('button'); b.style.cssText = 'background:#1d3a2b;color:#fff;border:1px solid #4aa87a;border-radius:10px;padding:7px 12px;font:700 13px system-ui,sans-serif;cursor:pointer'; b.addEventListener('click', e => { e.stopPropagation(); askKey(); });
    el.appendChild(b); document.body.appendChild(el); ASKUI.el = el; ASKUI.b = b;
  }
  const c = (typeof inCar !== 'undefined' && inCar) || shopOpen || phoneOpen || mapOpen ? null : nearestCitizen(), show = !!(c && !c.fam && c.job !== 'kid' && c.job !== 'guard' && !(c.res && contactOf(c.res)) && !(c._askRes && contactOf(c._askRes)));
  ASKUI.el.style.display = show ? 'block' : 'none'; if (show) ASKUI.b.textContent = '📱 Ask ' + String((c.res || c._askRes || c).name || 'them').split(' ')[0] + ' for a number (Y)' + (askAdmin() ? ' · ADMIN: always works' : '');
}
setInterval(askUiTick, 150);

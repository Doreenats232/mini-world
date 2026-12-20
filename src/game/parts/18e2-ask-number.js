// ---------- ASK FOR A NUMBER: press Y (or the 📱 button) next to a named person. They can say no. Admin mode: always works. ----------
const ASKUI = { el: null, c: null };
const askAdmin = () => typeof ADMIN !== 'undefined' && !!ADMIN.on;
function askNumber(c) {
  if (!c || c.dead) return; const r = c.res;
  if (!r) { citizenSay(c, pick(["Sorry, I'm in a hurry.", "I don't really have a phone on me.", 'Not now, sorry.'])); return; }
  if (contactOf(r)) { msg('📱 ' + r.name + ' is already in your phone', 1600); return; }
  const now = performance.now() / 1000, admin = askAdmin();
  if (!admin && c.askBlock && now < c.askBlock) { citizenSay(c, pick(['Stop bothering me!', 'I said no. Go away.', 'Leave me alone.'])); return; }
  c.faceT = 3; sfx('click'); msg(admin ? '🧑 "Give me your number. Now."' : '🧑 "Hey, can I get your number?"', 2200);
  const ok = admin || Math.random() < 0.5;
  if (ok) { contacts.push({ r, log: [] }); logLine('📱 Saved ' + r.name + ' ' + resNumber(r) + (admin ? ' (admin: forced)' : '') + ' (press P / tap the phone)', 'me'); }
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
  const c = (typeof inCar !== 'undefined' && inCar) || shopOpen || phoneOpen || mapOpen ? null : nearestCitizen(), show = !!(c && c.res && !contactOf(c.res));
  ASKUI.el.style.display = show ? 'block' : 'none'; if (show) ASKUI.b.textContent = '📱 Ask ' + c.res.name.split(' ')[0] + ' for a number (Y)' + (askAdmin() ? ' · ADMIN: always works' : '');
}
setInterval(askUiTick, 150);

// ---------- ADMIN MODE (toggle: F9 or the button in the gear panel) ----------
// While on: no damage, no wanted level / police, unlimited money, every pass and clearance unlocked.
// Your real money is kept aside and restored when you turn it off.
var ADMIN = { on: 0, money: 0 };
const _adminPill = document.createElement('div');
_adminPill.textContent = 'ADMIN'; _adminPill.id = 'adminpill';
_adminPill.style.cssText = 'position:fixed;left:14px;top:150px;z-index:50;padding:4px 10px;border-radius:999px;background:#d4112e;color:#fff;font:700 12px system-ui,sans-serif;letter-spacing:1px;display:none;pointer-events:none';
document.body.appendChild(_adminPill);
function adminLabel() { const b = $('adminbtn'); if (b) b.textContent = 'Admin mode: ' + (ADMIN.on ? 'ON' : 'OFF'); _adminPill.style.display = ADMIN.on ? 'block' : 'none'; }
function adminSet(on) {
  on = on ? 1 : 0; if (on === ADMIN.on) { adminLabel(); return; }
  if (on) { ADMIN.money = money; ADMIN.on = 1; } else { ADMIN.on = 0; money = ADMIN.money; }
  try { localStorage.setItem('mw_admin', on ? '1' : '0'); } catch (e) {}
  try { hud(); } catch (e) {}
  adminLabel(); msg(on ? 'ADMIN MODE ON: invincible, no police, free everything' : 'Admin mode off', 2200);
}
function adminTick(dt) {
  if (!ADMIN.on) return;
  money = 999999999; BAG.water = Math.max(BAG.water, 5); BAG.repair = Math.max(BAG.repair, 3);
  P.hp = maxHp();
  if (wanted) { wanted = 0; hudStars(); }
  if (cops.length) clearCops();
  try { A51.pass = Math.max(A51.pass, 3600); NASA.badge = 1; if (PL.on) PL.o2 = 100; } catch (e) {}
}
addEventListener('keydown', e => { if (e.key === 'F9') { e.preventDefault(); adminSet(!ADMIN.on); } });
{ const btn = $('adminbtn'); if (btn) btn.addEventListener('click', () => adminSet(!ADMIN.on));
  let was = '0'; try { was = localStorage.getItem('mw_admin') || '0'; } catch (e) {}
  adminLabel(); if (was === '1') setTimeout(() => adminSet(1), 600); }

{ const nb = $('adminnums'); if (nb) nb.addEventListener('click', () => { if (!ADMIN.on) { msg('Turn admin mode on first (F9)', 1800); return; } let n = 0; for (const r of residents) if (!contactOf(r)) { contacts.push({ r, log: [] }); n++; } msg('📱 Admin: ' + n + ' numbers added to your phone', 2400); }); }

// ---------- ADMIN MODE (toggle: F9 or the button in the gear panel) ----------
// While on: no damage, no wanted level / police, unlimited money, every pass and clearance unlocked.
// Your real money is kept aside and restored when you turn it off.
var ADMIN = { on: 0, money: 0 };
(function () {
  const pill = document.createElement('div');
  pill.textContent = 'ADMIN';
  pill.style.cssText = 'position:fixed;left:14px;top:150px;z-index:50;padding:4px 10px;border-radius:999px;background:#d4112e;color:#fff;font:700 12px system-ui,sans-serif;letter-spacing:1px;display:none;pointer-events:none';
  document.body.appendChild(pill);
  const label = () => { const b = $('adminbtn'); if (b) b.textContent = 'Admin mode: ' + (ADMIN.on ? 'ON' : 'OFF'); pill.style.display = ADMIN.on ? 'block' : 'none'; };
  window.adminSet = function (on) {
    on = on ? 1 : 0; if (on === ADMIN.on) { label(); return; }
    if (on) { ADMIN.money = money; ADMIN.on = 1; } else { ADMIN.on = 0; money = ADMIN.money; }
    try { localStorage.setItem('mw_admin', on ? '1' : '0'); } catch (e) {}
    try { hud(); } catch (e) {}
    label(); msg(on ? 'ADMIN MODE ON: invincible, no police, free everything' : 'Admin mode off', 2200);
  };
  window.adminTick = function (dt) {
    if (!ADMIN.on) return;
    money = 999999999;
    P.hp = maxHp();
    if (wanted) { wanted = 0; hudStars(); }
    if (cops.length) clearCops();
    try { A51.pass = Math.max(A51.pass, 3600); NASA.badge = 1; if (PL.on) PL.o2 = 100; } catch (e) {}
  };
  addEventListener('keydown', e => { if (e.key === 'F9') { e.preventDefault(); adminSet(!ADMIN.on); } });
  const btn = $('adminbtn'); if (btn) btn.addEventListener('click', () => adminSet(!ADMIN.on));
  let was = '0'; try { was = localStorage.getItem('mw_admin') || '0'; } catch (e) {}
  label(); if (was === '1') setTimeout(() => adminSet(1), 600);
})();

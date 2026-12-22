// ---------- speedometer and your own driving setup (saved): top speed, pick-up, turning ----------
const TUNE_PRESETS = { Trailer: { top: 60, pick: 40, turn: 30 }, Normal: { top: 120, pick: 100, turn: 60 }, Sports: { top: 220, pick: 160, turn: 120 } };
const TUNE = { ...TUNE_PRESETS.Normal };
try { Object.assign(TUNE, JSON.parse(localStorage.getItem('mw-drive') || '{}')); } catch (e) {}
const spd = document.createElement('div'), tunePanel = document.createElement('div');
spd.style.cssText = 'position:fixed;left:50%;top:104px;transform:translateX(-50%);z-index:30;display:none;padding:6px 16px;border-radius:18px;background:#111c;color:#fff;font:700 18px sans-serif;cursor:pointer;white-space:nowrap';
tunePanel.style.cssText = 'position:fixed;left:50%;top:146px;transform:translateX(-50%);z-index:31;display:none;width:230px;padding:12px;border-radius:14px;background:#111e;color:#fff;font:600 12px sans-serif';
const TUNE_ROWS = [['top', 'Top speed', 30, 260, ' km/h'], ['pick', 'Pick-up', 25, 200, '%'], ['turn', 'Turning', 20, 150, '%']];
tunePanel.innerHTML = TUNE_ROWS.map(([k, n, a, b]) => '<label>' + n + ': <b data-v="' + k + '"></b><input type="range" data-k="' + k + '" min="' + a + '" max="' + b + '" step="5" style="width:100%"></label>').join('') +
  Object.keys(TUNE_PRESETS).map(p => '<button data-p="' + p + '" style="margin:6px 4px 0 0;padding:6px 10px;border:0;border-radius:10px">' + p + '</button>').join('');
document.body.append(spd, tunePanel);
function tuneShow() { for (const [k, , , , u] of TUNE_ROWS) { tunePanel.querySelector('[data-k="' + k + '"]').value = TUNE[k]; tunePanel.querySelector('[data-v="' + k + '"]').textContent = TUNE[k] + u; } try { localStorage.setItem('mw-drive', JSON.stringify(TUNE)); } catch (e) {} }
tunePanel.addEventListener('input', e => { if (e.target.dataset.k) { TUNE[e.target.dataset.k] = +e.target.value; tuneShow(); } });
tunePanel.addEventListener('change', e => e.target.blur());
tunePanel.addEventListener('click', e => { const p = e.target.dataset.p; if (p) { Object.assign(TUNE, TUNE_PRESETS[p]); tuneShow(); e.target.blur(); } });
const tuneToggle = () => { tunePanel.style.display = tunePanel.style.display === 'none' ? 'block' : 'none'; if (document.exitPointerLock) document.exitPointerLock(); tuneShow(); };
spd.addEventListener('click', tuneToggle);
addEventListener('keydown', e => { if (e.code === 'KeyO' && inCar && !/TEXTAREA/.test(e.target.tagName) && e.target.type !== 'text') tuneToggle(); });
function speedoTick() {
  const c = inCar && !inCar.bike ? inCar : null; spd.style.display = c ? 'block' : 'none';
  if (!c) { tunePanel.style.display = 'none'; return; }
  const txt = Math.round(Math.abs(c.speed) * 3.6) + ' km/h  ⚙'; if (spd.textContent !== txt) spd.textContent = txt;
}

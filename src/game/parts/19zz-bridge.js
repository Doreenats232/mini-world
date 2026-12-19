// ---------- bridge for the React UI (title screen, pause menu, settings) ----------
Object.assign(MW, {
  ready: true,
  setQuality(q) { GQ.cur = q; PERF.pr = 0; applyQuality(false); },
  setAutoQuality(v) { GQ.auto = v ? 1 : 0; try { localStorage.setItem('mw_qauto', GQ.auto ? '1' : '0'); } catch (e) {} if (!GQ.auto) { PERF.pr = 0; GQ.cur = (() => { try { const s = localStorage.getItem('mw_q'); return s === 'low' || s === 'med' || s === 'high' ? s : GQ.cur; } catch (e) { return GQ.cur; } })(); applyQuality(false); } },
  get autoQuality() { return !!GQ.auto; },
  get quality() { return GQ.cur; },
  newGame() { try { localStorage.removeItem('mw_save'); } catch (e) {} net.noSave = true; location.reload(); },
  saveNow() { try { save(); } catch (e) {} },
  start() { MW.paused = false; MW.title = false; try { P.yaw = P.yaw || 0; } catch (e) {} },
});

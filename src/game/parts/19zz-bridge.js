// ---------- bridge for the React UI (title screen, pause menu, settings) ----------
Object.assign(MW, {
  ready: true,
  setQuality(q) { GQ.cur = q; applyQuality(false); },
  get quality() { return GQ.cur; },
  newGame() { try { localStorage.removeItem('mw_save'); } catch (e) {} net.noSave = true; location.reload(); },
  saveNow() { try { save(); } catch (e) {} },
  start() { MW.paused = false; MW.title = false; try { P.yaw = P.yaw || 0; } catch (e) {} },
});

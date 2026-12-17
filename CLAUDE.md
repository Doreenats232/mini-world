# MiniWorld (React + Vite shell around the Three.js game)

- `src/game/parts/*.js` are joined into `src/game/game.js` by `scripts/build-game.sh` (edit parts, not game.js; if `parts/` is empty, edit `game.js` directly).
- `src/App.tsx` is the React shell (title screen, HUD). `npm run build` -> `dist/` (relative base `./`, works on GitHub Pages, Capacitor APK and Electron).
- CI (`.github/workflows/build.yml`) builds the Windows EXE, the standalone Android APK (game bundled inside) and GitHub Pages on every push to `main`.
- Android icon files live in `resources/android-res/`; Capacitor config in `capacitor.config.json`.

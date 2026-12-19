# MiniWorld (React + Vite shell around the Three.js game)

- `src/game/parts/*.js` are joined into `src/game/game.js` by `scripts/build-game.sh` (edit parts, not game.js; if `parts/` is empty, edit `game.js` directly).
- `src/App.tsx` is the React shell (title screen, HUD). `npm run build` -> `dist/` (relative base `./`, works on GitHub Pages, Capacitor APK and Electron).
- CI (`.github/workflows/pages.yml`) builds and publishes GitHub Pages on every push to `main`. The old EXE/APK/release workflow is parked in `.github/workflows-disabled/build-release.yml` (it needs a `dist` npm script and a `debug.keystore` file that are not in the repo yet).
- Android icon files live in `resources/android-res/`; Capacitor config in `capacitor.config.json`.
- NEW HARBOR (2nd country): `src/game/parts/18hpa-country.js`. Airport in the NE corner of the home city (x 900, z -900), ticket $250, flight fades like the NASA rocket. The country is its own map at z=9000 (hooks: `PLN.harbor`, `plTick`/`planetLeave`/`updateSky` check `PL.id === 'harbor'`). Buildings are 3 Quaternius Downtown MegaKit GLBs (CC0, `assets/country`, simplified + texture-shrunk with gltf-transform) drawn with InstancedMesh and culled by distance. Courier jobs at the kiosk next to the return desk. Saves are off while abroad (same as planets).

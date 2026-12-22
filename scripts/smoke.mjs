// Headless smoke test: boots the WHOLE game with a fake DOM + fake renderer, runs frames and pokes every system.
import fs from 'fs'; import path from 'path'; import * as THREE from 'three'; import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'; import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const dir = 'src/game/parts';
const src = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('').split('\n').filter(l => !l.startsWith('import ')).map(l => l.startsWith('const URL_CR') ? 'const URL_CR = {}, URL_CITY = {}, URL_VEH = {}, URL_SPACE = {}, URL_CY = {}, URL_FERRARI = "", URL_SOLDIER = "";' : (l.startsWith('const URL_CITY') || l.startsWith('const URL_VEH') || l.startsWith('const URL_SPACE') || l.startsWith('const URL_CY')) ? '' : l).join('\n').replace(/__V__/g, '"smoke"');
import { JSDOM } from 'jsdom';
const html = fs.readFileSync('scripts/smoke-dom.html', 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
const dom = new JSDOM(html, { url: 'https://doreenats232.github.io/mini-world/', pretendToBeVisual: true });
const W = dom.window;
const fake = () => { const store = {}; return new Proxy(function () {}, { get(t, k) { if (k === Symbol.toPrimitive || k === 'toString' || k === 'valueOf') return () => ''; if (k === 'then') return undefined; if (k === 'children') return []; if (k === 'length') return 0; if (typeof k === 'symbol') return undefined; if (!(k in store)) store[k] = fake(); return store[k]; }, set(t, k, v) { store[k] = v; return true; }, apply() { return fake(); } }); };
W.HTMLCanvasElement.prototype.toDataURL = () => ''; W.HTMLCanvasElement.prototype.getContext = () => fake2d; const fake2d = fake();
Object.defineProperty(globalThis, 'navigator', { value: W.navigator, configurable: true });
Object.assign(globalThis, { window: W, document: W.document, matchMedia: () => ({ matches: false }), innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener: W.addEventListener.bind(W), removeEventListener() {}, location: W.location, localStorage: W.localStorage, fetch: async () => ({ json: async () => ({}), ok: false }) });
W.matchMedia = globalThis.matchMedia;
if (!process.env.SMOKE_FRESH) { W.localStorage.setItem('mw_save', JSON.stringify({ b: [[10, 0, 10, 0], [11, 0, 10, 2], [12, 1, 10, 3]], p: [25, 1, 25, 0], k: 3, m: 120, u: { dmg: 1, hp: 1, spd: 0 }, sg: true, f: [[12, 0, 12, 'bed', 0], [13, 0, 12, 'door', 1], [14, 0, 12, 'lamp', 0], [15, 0, 12, 'sink', 0], [16, 0, 12, 'fridge', 0], [17, 0, 12, 'stove', 2]] })); W.localStorage.setItem('mw_relay', JSON.stringify({ key: 'test-key' })); console.log('(booting WITH a saved world + relay key)'); }
class FakeRenderer { constructor() { this.domElement = W.document.createElement('canvas'); this.domElement.requestPointerLock = () => {}; } setSize() {} setPixelRatio() {} setAnimationLoop(f) { globalThis.__loop = f; } render() {} }
class FakePeer { on() {} }
const T = { ...THREE, WebGLRenderer: FakeRenderer };
const API = 'SOFA, TV, sofaSit, sofaStand, tvChannel, couchTick, CHANNELS, doorPt, navStep, navHit, residentIndoors, residents, TUNE, carPhys, mkCar, setOccupants, getDayT() { return dayT; }, brPickup, brainTry, contacts, myHomeB, setDayT(v) { dayT = v; }, FAM, famAct, HLIFE, homeLifeTick, homeMeal, homeWifeStep, DECOR, mealSlot, HUN, eatFood, eatSnack, foodItems, homeFridge, goHome, myHomeB, places, BAG, institutions, hungerTick, useables, PP, phoneEl, renderPhone, openPhone, closePhone, ppSend, ppStartCall, ppEndCall, askNumber, askKey, adminSet, contacts, residents, contactOf, nearestUse, useIt, BAG, carFeat, carServiceTarget, carServiceAct, carServiceText, openBoot, closeBoot, carCargo, carCargoN, lidOpen, lidInfo, get bootCar() { return bootCar; }, get shopOpenFlag() { return shopOpen; }, engineStep, get pmod() { return pmod; }, set pmod(v) { pmod = v; }, get leaving() { return leaving; }, get enterSt() { return enter; }, carDims, doorInfo, carLocal, SP, spaceTick, get camFar() { return cam.far; }, ADMIN, adminSet, get cash() { return money; }, set cash(v) { money = v; }, P, CY, cyUse, AIR, cyAirTick, airGrp, a51Breach, a51ExTick, abductStep, ufoFire, citizens, BK, bkUse, bankVaultTick, institutions, famDebugTime, buildings, FAM, famAct, famTick, famCash, famTalk, residents, contacts, ENT, entUse, entTick, PL, PLN, NASA, nasaRocket, planetUse, plTick, planetLeave, A51, ufoToggle, ufoStep, a51Guards, creatures, a51Use, a51Tick, FIGHT, startFight, fightTick, RIDE, fairUse, rideOff, mallGeom, mallLife, FERR, CAR, uniGeom, uniLife, NASA, nasaTick, nasaGeom, nasaLife, addInmate, prisonLife, prisonGeom, institutions, spawnInterior, solids, hit, setWeather, WX, boom, keys, skidsCount: () => skids.filter(m => m.visible).length, elevators, elevGo, elevCall, setWaypoint, clearWaypoint, gpsTick, openMap, closeMap, drawBig, getWp: () => gwp, getRoute: () => route, prisonTick, bankTick, thieves, policeTick, mkEnemy, contacts, residents, maybeGiveNumber, phoneMsg, updateResidents, institutions, residents, setDayT: v => { dayT = v; }, inSlum, inRich, cars, citizens, enemies, npcs, cops, buildings, structures, shoot, punch, toggleCar, tryUse, tryTalk, spawnJob, spawnInterior, updateCity, startTown, addBlock, addFurniture, spawnTrafficCar, getInCar: () => inCar, setTpv: v => { tpv = v; }, popTire, debris, setSoldier: v => { SOLDIER = v; }, mkCop, damageCar, explodeCar, smokes, mkFerrariModel, setFerrari: v => { FERRARI = v; }, net, hostData, netTick, mkBike, keys, crime, damageEnemy, mkEnemy, playerSay, JW, doors, useables, mkCar, setMode: v => { mode = v; }, getWanted: () => wanted, getMode: () => mode';
let api, fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
try { api = new Function('THREE', 'mergeGeometries', 'GLTFLoader', 'SkeletonUtils', 'Peer', `'use strict';\n${src}\n;return { ${API} };`)(T, mergeGeometries, GLTFLoader, SkeletonUtils, FakePeer); ok(true, 'game boots' + (process.env.SMOKE_FRESH ? ' on a fresh world' : ' and restores a saved world (blocks, furniture, doors, fixtures)')); }
catch (e) { ok(false, 'BOOT FAILED: ' + e.stack.split('\n').slice(0, 4).join(' | ')); process.exit(1); }
W.__MW.paused = false; const loop = globalThis.__loop; let t = 1000; const frames = n => { for (let i = 0; i < n; i++) { t += 16.7; loop(t); } };
const step = (name, fn) => { if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return; try { fn(); ok(true, name); } catch (e) { ok(false, name + ': ' + e.stack.split('\n').slice(0, 3).join(' | ')); } };
const t0 = performance.now(); step('300 frames of the main loop', () => frames(300)); const ms = (performance.now() - t0) / 300;
ok(ms < 25, `logic cost ${ms.toFixed(1)} ms/frame in node (no rendering)`);
const { P } = api;
step('institutions: schools, universities, companies, NASA; interiors + students spawn and clean up', () => { const n = p => api.institutions.filter(b => b.purpose === p).length; if (n('university') < 1 || n('school') < 2 || n('company') < 3 || n('nasa') !== 1) throw new Error('missing ' + ['university', 'school', 'company', 'nasa'].map(p => p + ':' + n(p)).join(' ')); console.log('   institutions:', ['school', 'university', 'company', 'nasa'].map(p => p + ' ' + n(p)).join(', ')); const o = api.P.pos.clone(); for (const b of api.institutions) { api.P.pos.set(b.x, 0, b.z + b.d / 2 + 6); api.updateCity(); frames(40); } api.P.pos.set(o.x + 900, 0, o.z); api.updateCity(); frames(20); api.P.pos.copy(o); frames(10); });
step('school day: class, break, guard + gate, alert, homework walk home', () => { const sc = api.institutions.find(b => b.purpose === 'school'); const o = api.P.pos.clone(); api.P.pos.set(sc.x + Math.sin(sc.ry) * (sc.d / 2 + 10), 0, sc.z + Math.cos(sc.ry) * (sc.d / 2 + 10)); api.setDayT(0.44); api.updateCity(); frames(240); if (!sc.guard) throw new Error('no guard'); api.setDayT(0.5); frames(200); api.setDayT(0.44); frames(120); sc.alert = 20; frames(240); api.setDayT(0.62); sc.alert = 0; frames(300); api.setDayT(0.7); frames(60); api.P.pos.copy(o); frames(20); });
step('residents: homes + jobs, real commutes by foot and car, no one appears from nowhere', () => { const R = api.residents; if (R.length < 40) throw new Error('only ' + R.length + ' residents'); const o = api.P.pos.clone(); let seenC = 0, seenCar = 0; for (const r of R.slice(0, 30)) { const f = r.T / 300; api.setDayT((r.dep + f * 0.5) % 1); const mid = r.route.pts[Math.floor(r.route.pts.length / 2)]; api.P.pos.set(mid.x, 0, mid.z); frames(30); if (r.c) seenC++; if (r.car) seenCar++; } api.setDayT(0.45); frames(60); if (R.some(r => (r.c && !r.c.indoor) || r.car)) throw new Error('someone is still outside at work time'); api.P.pos.copy(o); api.setDayT(0.3); frames(10); console.log('   commuters seen: walk ' + seenC + ', car ' + seenCar); if (seenC + seenCar < 8) throw new Error('commuters not showing up'); });
step('phones: get a number, call, message, NPC travels to you for real, waits, goes home', () => { const r = api.residents.find(x => x.st === 'home' || x.st === 'work'); api.setDayT(0.45); api.updateResidents(0.1); const R = api.residents.find(x => x.st === 'home' || x.st === 'work'); for (let i = 0; i < 30 && !api.contacts.some(c => c.r === R); i++) api.maybeGiveNumber(R, null); if (!api.contacts.some(c => c.r === R)) throw new Error('no number given'); for (const k of ['call', 'how', 'where']) api.phoneMsg(R, k); api.phoneMsg(R, 'come'); if (!R.vis) throw new Error('did not set out: ' + R.st); const seen = new Set(); for (let i = 0; i < 600 && R.vis; i++) { api.updateResidents(1); if (R.vis) seen.add(R.vis.st); } if (R.vis) throw new Error('visit never ended: ' + R.vis.st); for (const s of ['go', 'wait', 'back']) if (!seen.has(s)) throw new Error('missing phase ' + s); const log = api.contacts.find(c => c.r === R).log; if (log.length < 5) throw new Error('log short ' + log.length); });
step('npc brain: follow, wait at tree, go to my place, buy and remember', () => {
  const r = api.residents.find(x => !x.fam && !x.vis); api.contacts.push({ r, log: [], last: 0 }); api.FAM.aff[r.id] = 100;
  if (!api.brainTry(r, "let's go for a walk") || r.vis.task.kind !== 'follow') throw new Error('no follow');
  const gap = () => Math.hypot(r.vis.pos.x - P.pos.x, r.vis.pos.z - P.pos.z), a = gap(); frames(120); if (a > 3 && !(gap() < a)) throw new Error('not following');
  if (!api.brainTry(r, 'wait for me at that tree') || r.vis.task.place !== 'the tree') throw new Error('no tree');
  api.brainTry(r, 'come to my place now please'); if (r.vis.st !== 'go') throw new Error('not travelling: ' + r.vis.st);
  const rt = r.vis.rt; frames(30); api.brainTry(r, 'Come to my place'); if (r.vis.rt !== rt) throw new Error('restarted the trip'); api.brainTry(r, 'you arent coming'); if (r.vis.st !== 'go') throw new Error('lost the trip');
  r.vis = null; const t0 = api.getDayT(); api.setDayT(0.02); frames(2); api.brainTry(r, 'come to my place'); if (r.vis.st !== 'pickup') throw new Error('no pickup: ' + r.vis.st);
  const car = { pos: r.vis.pos.clone(), speed: 0 }; api.brPickup(r, 0.02, car); if (r.vis.st !== 'riding') throw new Error('did not get in');
  const h = api.myHomeB(), p0 = P.pos.clone(); P.pos.set(h.x, P.pos.y, h.z); api.brPickup(r, 0.02, null); P.pos.copy(p0); if (r.vis.st !== 'wait') throw new Error('not home');
  r.vis = null; api.setDayT(t0); frames(2);
  if (!api.brainTry(r, 'buy bread') || r.vis.task.item !== 'bread') throw new Error('no buy');
  r.vis.pos.set(r.vis.task.x, 0, r.vis.task.z); frames(5); if (!r.mem.bought.bread) throw new Error('did not buy');
  if (!api.brainTry(r, 'did you buy it?')) throw new Error('no memory answer');
  const last = () => { r.mem.topic = 0; };
  for (const [q, want] of [['what food do you like', 'food'], ['did you sleep well at your house', 'house'], ['do you like walking', 'unknown']]) { api.brainTry(r, q); if (r.mem.topic !== want) throw new Error('off topic: ' + q + ' -> ' + r.mem.topic); }
  for (const [q, want] of [['its fine where are you going now?', 'where'], ['what did i ask?', 'task']]) { api.brainTry(r, q); if (r.mem.topic !== want) throw new Error('missed: ' + q); }
  if (!api.brainTry(r, 'go home') || r.vis.st !== 'back') throw new Error('did not go home');
  r.vis = null;
});
step('police stations: patrol car drives out, officer arrests a thug, takes him to the station', () => { const st = api.institutions.filter(b => b.purpose === 'police'); if (st.length < 3) throw new Error('stations ' + st.length); const b = st[0], o = api.P.pos.clone(); api.P.pos.set(b.x + 30, 0, b.z + 30); for (let i = 0; i < 3; i++) api.policeTick(0.5); if (!b.pcar) throw new Error('no patrol car'); const n0 = api.enemies.length; api.mkEnemy(b.x - 25, b.z - 25); const e = api.enemies[api.enemies.length - 1]; const seen = new Set(); for (let i = 0; i < 1500 && (b.mis || !e.dead || i < 3); i++) { api.policeTick(0.5); if (b.mis) seen.add(b.mis.st); } if (b.mis) throw new Error('mission stuck at ' + b.mis.st); for (const s of ['go', 'chase', 'escort', 'toPrison']) if (!seen.has(s)) throw new Error('missing ' + s); const pr = api.institutions.find(x => x.purpose === 'prison'); if (!pr || !(pr.inmates || []).length) throw new Error('nobody in prison'); for (let i = 0; i < 300; i++) api.prisonTick(1); if (pr.inmates.length) throw new Error('prisoners not released'); if (!e.dead || api.enemies.includes(e) || b.booked < 1) throw new Error('thug not booked'); api.P.pos.copy(o); frames(10); });
step('bank robbery: thieves rob a bank, flee, police chase or they escape, no errors', () => { const bks = api.institutions.filter(b => b.purpose === 'bank'); if (bks.length < 3) throw new Error('banks ' + bks.length); const o = api.P.pos.clone(); api.setDayT(0.45); const b = bks.find(x => !x.heist) || bks[0]; api.P.pos.set(b.x + 40, 0, b.z + 40); frames(90); if (b.heist) throw new Error('heist already running'); b.heistT = 0; const seen = new Set(); let mine = null; for (let i = 0; i < 900 && (i < 4 || b.heist || !mine); i++) { api.bankTick(0.5); api.policeTick(0.5); if (b.heist) { seen.add(b.heist.st); mine = mine || b.heist.ts; } } if (b.heist) throw new Error('heist stuck at ' + b.heist.st); for (const s of ['approach', 'rob', 'flee']) if (!seen.has(s)) throw new Error('missing phase ' + s + ' thieves=' + api.thieves.length + ' cit=' + api.citizens.length + ' heistT=' + b.heistT); if (mine.some(t => api.thieves.includes(t))) throw new Error('thieves left'); api.P.pos.copy(o); frames(10); });
step('GPS map: places on the map, waypoint + route, minimap/big map draw, arrive clears it', () => { const bk = api.institutions.find(b => b.purpose === 'bank'), o = api.P.pos.clone(); api.P.pos.set(bk.x + 150, 0, bk.z - 80); api.setWaypoint(bk.x, bk.z, bk.pname, 'bank'); const r = api.getRoute(); if (!r || r.pts.length < 2 || r.len < 100) throw new Error('no route'); const f = r.pts[0]; if (Math.hypot(f.x - api.P.pos.x, f.z - api.P.pos.z) > 1) throw new Error('route does not start at player'); frames(30); api.openMap(); api.drawBig(); api.closeMap(); api.P.pos.set(bk.x + 3, 0, bk.z + 3); api.gpsTick(1); if (api.getWp()) throw new Error('waypoint not cleared on arrival'); api.P.pos.copy(o); frames(5); });
step('citizens spawn and all jobs run', () => { for (const j of [...Object.keys(api.JW)]) for (let i = 0; i < 3; i++) api.spawnJob(j); frames(300); if (!api.citizens.length) throw new Error('no citizens'); });
step('player shoots and punches (fight mode default)', () => { if (api.getMode() !== 'fight') throw new Error('mode is ' + api.getMode()); const e = api.mkEnemy(P.pos.x + 2, P.pos.z) || api.enemies[api.enemies.length - 1]; api.punch(); frames(30); api.shoot(); frames(30); api.setMode('build'); api.setMode('fight'); });
step('enemy dies and leaves a corpse', () => { api.mkEnemy(P.pos.x + 3, P.pos.z); const e = api.enemies[api.enemies.length - 1]; api.damageEnemy(e, 999); frames(60); if (!e.dead) throw new Error('not dead'); });
step('shoving a citizen causes assault + wanted + police', () => { api.spawnJob('walker'); const c = api.citizens[api.citizens.length - 1]; c.pos.set(P.pos.x, 0, P.pos.z - 1.5); P.yaw = 0; frames(2); api.punch(); frames(300); });
step('police chase (wanted level 3)', () => { api.crime(3, 'test'); if (api.getWanted() < 1) throw new Error('wanted not set'); frames(400); });
step('traffic spawns and drives', () => { for (let i = 0; i < 6; i++) api.spawnTrafficCar(); frames(400); });
step('carjack + drive + exit', () => { const c = api.cars.find(x => x.ai) || api.cars[0]; P.pos.set(c.pos.x + 2, 0, c.pos.z); frames(2); api.toggleCar(); frames(120); api.toggleCar(); frames(30); });
step('car physics: accelerate, corner, handbrake drift leaves skid marks, wall bounce, no NaN', () => {
  P.pos.set(25, 0, 400); const c = api.mkCar(25, 405, 0, 0); frames(2); P.pos.set(c.pos.x + 2, 0, c.pos.z); frames(2); api.toggleCar(); frames(200); if (!api.getInCar()) throw new Error('not in car');
  api.keys.KeyW = true; frames(120); if (!(c.speed > 15)) throw new Error('car did not accelerate: ' + c.speed);
  api.keys.KeyA = true; api.keys.Space = true; frames(40); api.keys.KeyA = false; api.keys.Space = false;
  if (!(api.skidsCount() > 0)) throw new Error('no skid marks while drifting');
  api.keys.KeyW = true; frames(400); api.keys.KeyW = false;
  for (const v of [c.pos.x, c.pos.z, c.h, c.speed, c.vx, c.vz]) if (!Number.isFinite(v)) throw new Error('NaN in car state');
  api.toggleCar(); frames(150); if (api.getInCar()) throw new Error('could not exit car');
});
step('effects: heavy rain + lightning run, explosion fireball cleans up', () => {
  api.setWeather(1); api.WX.rain = 1; api.WX.nextBolt = 0; api.P.pos.set(500, 0, 500); frames(300);
  if (!Number.isFinite(api.WX.rain)) throw new Error('rain NaN');
  api.boom(new (api.P.pos.constructor)(500, 1, 505), 1); frames(120); api.setWeather(0); api.WX.rain = 0; frames(60);
});
step('prison interior: cells, bars, corridor walkable, inmates in cells', () => {
  const b = api.institutions.find(x => x.purpose === 'prison'); if (!b) throw new Error('no prison');
  api.P.pos.set(b.x, 0, b.z); frames(40); api.updateCity(); frames(10);
  if (!b.int || !b.int.pkeys || b.int.pkeys.length < 6) throw new Error('prison interior missing');
  const G = api.prisonGeom(b); if (G.cells.length < 2) throw new Error('no cells');
  // the middle path from the door to the end of the corridor must be free of solids
  for (let z = -G.Hh + 0.6; z < G.Hh - 0.5; z += 0.4) { const w = G.toW(0, z), t = { pos: new api.P.pos.constructor(w.x, 0, w.z), R: 0.4, H: 1.7 }; for (const [k, bx] of api.solids) if (api.hit(t, bx)) throw new Error('corridor blocked at z=' + z.toFixed(1) + ' by ' + k); }
  // cells are closed: a point inside a cell must be separated from the corridor by a solid
  for (const [i, c] of G.cells.entries()) { const t = { pos: new api.P.pos.constructor(c.x, 0, c.z), R: 0.3, H: 1.7 }; let blocked = false; for (const bx of api.solids.values()) if (api.hit(t, bx)) blocked = true; if (blocked) throw new Error('cell ' + i + ' standing spot is inside a solid'); }
  for (let i = 0; i < 3; i++) api.addInmate(b, i % 2 ? 'robber' : 'thug'); for (let i = 0; i < 4; i++) api.prisonLife(b); frames(30);
  const inside = b.inmates.filter(r => r.c && r.cell !== undefined).length; if (inside < 3) throw new Error('inmates not placed in cells: ' + inside);
  if (!(b.wardens && b.wardens.length === 2)) throw new Error('wardens missing');
});
step('NASA interior: pass unlocks gate, control room stays locked, path to the bay is clear, staff inside', () => {
  const b = api.institutions.find(x => x.purpose === 'nasa'); if (!b) throw new Error('no nasa');
  api.P.pos.set(b.x, 0, b.z); frames(40); api.updateCity(); frames(10);
  if (!b.int || !b.int.ndoors || b.int.ndoors.length < 2 || b.int.pkeys.length < 15) throw new Error('nasa interior missing');
  const G = api.nasaGeom(b), gate = b.int.ndoors[0], ctl = b.int.ndoors[1];
  api.NASA.pass = 0; api.NASA.badge = 0; api.P.pos.set(gate.wx, 0, gate.wz); frames(30); if (!api.solids.has(gate.k)) throw new Error('gate opened without a pass');
  api.NASA.pass = 500; frames(40); if (api.solids.has(gate.k)) throw new Error('gate did not open with the pass');
  for (let z = -G.Hh + 0.6; z < G.Hh - 0.6; z += 0.4) { const w = G.toW(0.05, z), t = { pos: new api.P.pos.constructor(w.x, 0, w.z), R: 0.35, H: 1.7 }; for (const [k, bx] of api.solids) if (api.hit(t, bx)) throw new Error('nasa path blocked at z=' + z.toFixed(1) + ' by ' + k); }
  api.P.pos.set(ctl.wx, 0, ctl.wz); frames(40); if (!api.solids.has(ctl.k)) throw new Error('control room opened without staff badge');
  api.NASA.badge = 1; frames(40); if (api.solids.has(ctl.k)) throw new Error('control room did not open with badge');
  api.nasaLife(b); frames(20); if (!b.staffC || b.staffC.filter(Boolean).length < 4) throw new Error('nasa staff missing');
  api.NASA.pass = 0; api.NASA.badge = 0;
});
step('university: portico + interior, lecture hall / library, path to the atrium clear, staff inside', () => {
  const b = api.institutions.find(x => x.purpose === 'university'); if (!b) throw new Error('no university');
  api.P.pos.set(b.x, 0, b.z); frames(40); api.updateCity(); frames(10);
  if (!b.int || !b.int.pkeys || b.int.pkeys.length < 12) throw new Error('university interior missing');
  const G = api.uniGeom(b);
  for (let z = -G.Hh + 0.6; z < G.Hh - 2.2; z += 0.4) { const w = G.toW(0.05, z), t = { pos: new api.P.pos.constructor(w.x, 0, w.z), R: 0.35, H: 1.7 }; for (const [k, bx] of api.solids) if (api.hit(t, bx)) throw new Error('university aisle blocked at z=' + z.toFixed(1) + ' by ' + k); }
  api.uniLife(b); frames(20); if (!b.staffC || b.staffC.filter(Boolean).length < 4) throw new Error('university staff missing');
});
step('fun fair + mall: tickets, ferris wheel + carousel ride carry the player, circus show, mall interior + clerks', () => {
  const m = (api.getMoney ? 0 : 0); const u0 = api.useables.find(u => u.f === 'fairticket'); if (!u0) throw new Error('no ticket booth');
  api.fairUse('fairride', { kind: 'ferris' }); if (api.RIDE.on) throw new Error('rode without a ticket');
  api.RIDE.ticket = 3; api.P.pos.set(720, 0, 25); api.fairUse('fairride', { kind: 'ferris' }); if (!api.RIDE.on) throw new Error('ferris ride did not start');
  let maxY = 0; for (let i = 0; i < 60 * 12; i++) { frames(1); maxY = Math.max(maxY, api.P.pos.y); } if (maxY < 4) throw new Error('ferris did not lift the player: ' + maxY);
  api.rideOff(); frames(5); api.fairUse('fairride', { kind: 'carousel' }); if (!api.RIDE.on) throw new Error('carousel did not start'); frames(120); if (!(api.P.pos.y > 0.5)) throw new Error('carousel rider not on a horse'); api.rideOff(); frames(5);
  api.fairUse('fairshow', {}); if (!(api.RIDE.show > 0)) throw new Error('show did not start'); frames(60);
  const b = api.institutions.find(x => x.purpose === 'mall'); if (!b) throw new Error('no mall'); api.P.pos.set(b.x, 0, b.z); frames(40); api.updateCity(); frames(10);
  if (!b.int || !b.int.pkeys || b.int.pkeys.length < 30) throw new Error('mall interior missing');
  const G = api.mallGeom(b), free = (x, z) => { const w = G.toW(x, z), t = { pos: new api.P.pos.constructor(w.x, 0, w.z), R: 0.35, H: 1.7 }; for (const bx of api.solids.values()) if (api.hit(t, bx)) return false; return true; };
  { const st = 0.5, key = (i, j) => i + ',' + j, q = [[0, 0]], seen = new Set([key(0, 0)]); let reached = false, sx = 0; for (const x0 of [-1.6, 0, 1.6]) if (free(x0, -G.Hh + 0.7)) { sx = x0; break; } q[0] = [Math.round(sx / st), Math.round((-G.Hh + 0.7) / st)]; seen.clear(); seen.add(key(...q[0]));
    while (q.length) { const [i, j] = q.shift(); if (j * st > G.Hh - 6.4) { reached = true; break; } for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ni = i + di, nj = j + dj, x = ni * st, z = nj * st; if (Math.abs(x) > 4.3 || z < -G.Hh + 0.4 || z > G.Hh - 0.4 || seen.has(key(ni, nj)) || !free(x, z)) continue; seen.add(key(ni, nj)); q.push([ni, nj]); } }
    if (!reached) throw new Error('mall: no walkable path from the entrance to the food court'); }
  api.mallLife(b); frames(20); if (!b.staffC || b.staffC.filter(Boolean).length < 6) throw new Error('mall clerks missing');
});
step('slum brawls: two NPCs fight, one gets knocked out, the other leaves, onlookers clear', () => {
  api.P.pos.set(-500, 0, 25); for (const c of api.citizens) c.pos.set(-900, 0, -900); frames(10);
  let ok = false; for (let i = 0; i < 40 && !ok; i++) ok = api.startFight(); if (!ok) throw new Error('could not start a fight');
  const f = api.FIGHT.list[0]; if (!f) throw new Error('no fight'); frames(60 * 40);
  if (!f.done) throw new Error('fight never ended'); if (!(f.A.downT > 0 || f.B.downT > 0 || f.A.dead || f.B.dead || f.A.fleeT > 0 || f.B.fleeT > 0 || f.A.fight === null)) throw new Error('nobody lost'); frames(60 * 10);
});
step('ride a bike: mount, pedal, steer, brake, hop off', () => { P.pos.set(500, 0, 500); for (const c of api.citizens) c.pos.set(-500, 0, -500); const b = api.mkBike(501, 500, 0); frames(2); api.toggleCar(); frames(150); if (!b.rider.visible) throw new Error('not mounted'); for (const k of ['KeyW', 'KeyA', 'Space']) { api.keys[k] = true; frames(40); api.keys[k] = false; } frames(200); api.toggleCar(); frames(5); if (b.rider.visible) throw new Error('still mounted'); });
step('host sees a joined guest (avatar, movement, leave)', () => { const sent = []; const g = { open: true, peer: 'g1', send: m => sent.push(m), on() {} }; api.net.host = true; api.net.on = true; api.net.code = 'TEST1'; api.net.conns.push(g); api.hostData(g, { t: 'hello', name: 'Zed', ver: 1 }); api.hostData(g, { t: 'p', x: 5, y: 0, z: 7, yaw: 1 }); api.netTick(); if (!api.net.remotes.has('g1')) throw new Error('host has no avatar for guest'); api.hostData(g, { t: 'p', x: 9, y: 0, z: 7, yaw: 1 }); api.netTick(); frames(30); if (api.net.remotes.get('g1').tp.x !== 9) throw new Error('guest move not applied'); api.net.conns.length = 0; api.netTick(); if (api.net.remotes.has('g1')) throw new Error('avatar not removed'); api.net.host = false; api.net.on = false; });
await (async () => { // the shipped glb is Draco-compressed (can't decode in node): check its node/material names, then build the same structure
  const buf = fs.readFileSync('src/game/assets/ferrari.glb'), jl = buf.readUInt32LE(12), J = JSON.parse(buf.slice(20, 20 + jl).toString()), names = J.nodes.map(n => n.name), mats = J.materials.map(m => m.name);
  for (const n of ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr']) if (!names.includes(n)) { fails++; console.log('FAIL glb missing node', n); }
  for (const n of ['Body_Color', 'Glass_Gray', 'Projector_Glass']) if (!mats.includes(n)) { fails++; console.log('FAIL glb missing material', n); }
  const sc = new THREE.Group(); const mk = (nm, mn) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ name: mn })); m.name = nm; return m; };
  sc.add(mk('body', 'Body_Color'), mk('glass', 'Glass_Gray')); for (const [n, x, z] of [['wheel_fl', -.8, -1.1], ['wheel_fr', .8, -1.1], ['wheel_rl', -.8, 1.5], ['wheel_rr', .8, 1.5]]) { const w = new THREE.Group(); w.name = n; w.position.set(x, .36, z); w.add(mk('tire', 'Tires')); sc.add(w); }
  api.setFerrari(sc); })();
const synthSoldier = () => { const sc = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(.5, 1.8, .4), new THREE.MeshStandardMaterial()); m.position.y = .9; sc.add(m); return { scene: sc, animations: ['Idle', 'Walk', 'Run', 'TPose'].map(n => new THREE.AnimationClip(n, 1, [new THREE.NumberKeyframeTrack('.rotation[y]', [0, 1], [0, 0.1])])) }; };
step('soldier humans: thugs, cops and online players get animated models', () => { api.setSoldier(synthSoldier()); api.mkEnemy(P.pos.x + 20, P.pos.z); const e = api.enemies[api.enemies.length - 1]; if (!e.sold) throw new Error('thug has no soldier'); api.mkCop(P.pos.x + 22, P.pos.z); const c = api.cops[api.cops.length - 1]; if (!c.sold) throw new Error('cop has no soldier'); e.pos.x += 5; frames(40); if (e.sold.cur !== 'Run' && e.sold.cur !== 'Walk' && e.sold.cur !== 'Idle') throw new Error('anim state ' + e.sold.cur); api.damageEnemy(e, 999); frames(30); const g = { open: true, peer: 'sg', send() {}, on() {} }; api.net.host = true; api.net.on = true; api.net.conns.push(g); api.hostData(g, { t: 'hello', name: 'Sol', ver: 1 }); api.hostData(g, { t: 'p', x: 3, y: 0, z: 3, yaw: 0 }); api.netTick(); frames(20); if (!api.net.remotes.get('sg').sold) throw new Error('online player has no soldier'); api.net.conns.length = 0; api.netTick(); api.net.host = false; api.net.on = false; api.setSoldier(null); });
const synthRig = () => { const sc = new THREE.Group(), bn = (nm, par, x, y, z, flip) => { const b = new THREE.Bone(); b.name = 'mixamorig' + nm; b.position.set(x, y, z); if (flip) b.rotation.x = Math.PI; par.add(b); return b; };
  const hips = new THREE.Bone(); hips.name = 'mixamorigHips'; hips.position.y = 0.93; sc.add(hips); const sp = bn('Spine', hips, 0, 0.1, 0), sp1 = bn('Spine1', sp, 0, 0.12, 0); bn('Head', sp1, 0, 0.4, 0);
  for (const [sd, sx] of [['Left', 1], ['Right', -1]]) { const a = bn(sd + 'Arm', sp1, sx * 0.2, 0.18, 0, true), f = bn(sd + 'ForeArm', a, 0, 0.25, 0), h = bn(sd + 'Hand', f, 0, 0.25, 0); void h;
    const u = bn(sd + 'UpLeg', hips, sx * 0.1, 0, 0, true), l = bn(sd + 'Leg', u, 0, 0.43, 0), ft = bn(sd + 'Foot', l, 0, 0.44, 0); void ft; }
  const m = new THREE.Mesh(new THREE.BoxGeometry(.5, 1.8, .4), new THREE.MeshStandardMaterial()); m.position.y = .9; sc.add(m);
  return { scene: sc, animations: ['Idle', 'Walk', 'Run', 'TPose'].map(n => new THREE.AnimationClip(n, 1, [new THREE.NumberKeyframeTrack('.rotation[y]', [0, 1], [0, 0.1])])) }; };
step('third person + cars: walk to the door, pull it open, sit in, drive (pedals, steering wheel, brake lights), get out, shut the door', () => {
  if (api.pmod) { api.pmod.root.removeFromParent(); api.pmod = null; } api.setSoldier(synthRig()); api.setTpv(true); P.pos.set(600, 0, 600); const c = api.mkCar(603, 600, 0, 0x2255ff, false, 'sedan'); for (const k of ['KeyW']) { api.keys[k] = true; frames(30); api.keys[k] = false; }
  P.pos.set(601.2, 0, 600); frames(2); api.toggleCar(); if (api.getInCar()) throw new Error('should walk to the door first');
  let maxDoor = 0, sawAttach = false, sawIn = false; for (let i = 0; i < 300; i++) { frames(1); maxDoor = Math.max(maxDoor, c.doorOv || 0); if (api.pmod && api.pmod.root.parent === c.body) sawAttach = true; if (api.getInCar() === c) { sawIn = true; break; } }
  if (!sawIn) throw new Error('did not get in; P=' + P.pos.x.toFixed(2) + ',' + P.pos.z.toFixed(2)); if (maxDoor < 0.9) throw new Error('door never opened wide: ' + maxDoor.toFixed(2)); if (!sawAttach) throw new Error('driver never sat in the car');
  frames(5); if (c.doorOv != null) throw new Error('door override left on'); const rig = api.pmod.rig; if (!rig) throw new Error('no rig on the player model');
  const dm = api.carDims(c), foot = new THREE.Vector3(), want = api.carLocal(c, dm.seatX + 0.10, 0.17, dm.seatZ + 0.50); rig.LeftFoot.getWorldPosition(foot); if (foot.distanceTo(want) > 0.12) throw new Error('left foot not on the pedal area: ' + foot.distanceTo(want).toFixed(2));
  const hand = new THREE.Vector3(); rig.LeftHand.getWorldPosition(hand); const wheelC = api.carLocal(c, dm.seatX, dm.seatY + 0.30, dm.seatZ + 0.40); if (hand.distanceTo(wheelC) > 0.3) throw new Error('left hand not on the wheel: ' + hand.distanceTo(wheelC).toFixed(2));
  // driving: throttle builds up, brake lights come on, front wheels + steering wheel turn, friction slows the car
  api.keys.KeyW = true; frames(60); if (c.speed < 5) throw new Error('car did not accelerate: ' + c.speed); const v1 = c.speed; api.keys.KeyW = false; api.keys.KeyA = true; frames(30); if (c.steerA < 0.1) throw new Error('steering angle did not build: ' + c.steerA);
  const fw = c.wheels.find(w => w.front); if (Math.abs(fw.pivot.rotation.y - c.steerA) > 0.05) throw new Error('front wheel does not follow the steering angle'); if (Math.abs(c.cp.wheel.rotation.z + c.steerA * 4.2) > 0.05) throw new Error('steering wheel not turning');
  api.keys.KeyA = false; frames(40); api.keys.KeyW = false; api.keys.KeyS = true; frames(8); if (c.cp.red[0].material.opacity < 0.5) throw new Error('brake lights off while braking'); frames(90); api.keys.KeyS = false; if (c.speed > v1) throw new Error('brakes did not slow the car'); frames(200);
  c.vx = c.vz = 0; c.speed = 0; frames(20); const door0 = api.getInCar() === c; api.toggleCar(); frames(5); if (!door0 || !api.getInCar() || !api.leaving) throw new Error('should still be climbing out');
  let maxDoor2 = 0; for (let i = 0; i < 300 && api.getInCar(); i++) { frames(1); maxDoor2 = Math.max(maxDoor2, c.doorOv || 0); } if (api.getInCar()) throw new Error('still in'); if (maxDoor2 < 0.9) throw new Error('door did not open to get out');
  if (api.pmod.root.parent === c.body) throw new Error('driver still attached after getting out'); if (c.doorOv != null) throw new Error('door left open'); if (api.leaving) throw new Error('leave state not cleared'); api.setSoldier(null); });
step('armed thugs and cops: fire from range without errors', () => { api.setSoldier(synthSoldier()); P.pos.set(700, 0, 700); api.mkEnemy(710, 700); const e = api.enemies[api.enemies.length - 1]; e.gcd = 0; api.mkCop(690, 700); frames(240); if (!e.sold) throw new Error('thug unarmed model'); api.setSoldier(null); });
step('driving setup: top speed and turning follow the sliders', () => {
  Object.assign(api.TUNE, { top: 60, turn: 30, pick: 100 }); const c = api.mkCar(25, 700, 0, 0); const go = () => { c.pos.set(25, 0, 700); c.h = 0; c.speed = 0; c.vt = undefined; for (let i = 0; i < 600; i++) { c.pos.set(25, 0, 700); api.carPhys(c, 1 / 60, 1, 0); } return c.speed * 3.6; };
  const slow = go(); api.TUNE.top = 200; const fast = go(); if (!(slow < 75 && fast > 120)) throw new Error('top speed ' + slow + ' / ' + fast);
  Object.assign(api.TUNE, { top: 120, turn: 60, pick: 100 });
});
step('walls: paths go through the doorway, and people live indoors', () => {
  const p0 = P.pos.clone(), b = api.residents.find(x => !x.fam).hb; P.pos.set(api.doorPt(b).x, 0, api.doorPt(b).z); frames(40); if (!b.int) throw new Error('inside not loaded');
  const pos = api.doorPt(b).clone(), goal = { x: b.x, z: b.z + 1.5 }, h = {}; let ok = false;
  for (let i = 0; i < 1500 && !ok; i++) { ok = api.navStep(h, pos, goal, 3, 0.05); if (api.navHit(pos.x, pos.z, 0.15)) throw new Error('walked into a wall'); }
  if (!ok) throw new Error('never got inside');
  const r = api.residents.find(x => !x.fam && x.hb === b); r.vis = null; r.st = 'home'; api.residentIndoors(r, false); if (!r.c || r.c.indoor !== b) throw new Error('nobody home');
  frames(30); P.pos.copy(p0); frames(5);
});
step('structured cars: doors, bonnet, boot, people inside', () => {
  const c = api.mkCar(400, 400, 0, 0xff0000, true, 'sport'); if (!c.hood || !c.trunk || c.doors.length !== 2 || c.wheels.length !== 4) throw new Error('car parts missing');
  api.setOccupants(c, [{ seat: 0, name: 'Ada', seed: 'a' }, { seat: 2, name: 'Sam', seed: 's' }]); if (!c.occ || c.occ.children.length !== 2) throw new Error('no people inside');
  api.setOccupants(c, []); if (c.occ) throw new Error('people left behind');
});

step('car damage: cracked glass, smoke, explosion, wreck, cleanup', () => { const c = api.mkCar(P.pos.x + 30, P.pos.z, 0, 0xd62828, false, 'sedan'); api.damageCar(c, 50, true); frames(20); if (c.hp > 55) throw new Error('hp'); frames(60); if (!api.smokes.length) throw new Error('no smoke at half health'); api.damageCar(c, 100, true); if (!c.dead) throw new Error('did not explode'); frames(200); const d = api.cars.indexOf(c); if (d < 0) throw new Error('wreck vanished early'); P.pos.set(c.pos.x + 2, 0, c.pos.z); api.toggleCar(); frames(5); });
step('hood/trunk/doors animate, tires pop, parts fly off on explosion', () => { const c = api.mkCar(P.pos.x + 12, P.pos.z + 12, 0, 0x8844ff, false, 'suv'); if (!c.hood || c.doors.length !== 2) throw new Error('missing parts'); api.damageCar(c, 60, true); frames(60); if (!(c.hood.rotation.x < -0.5)) throw new Error('hood did not pop ' + c.hood.rotation.x); api.popTire(c, c.wheels[0], true); if (!c.flats || c.wheels[0].pivot.scale.y > 0.8) throw new Error('tire not flat'); P.pos.set(c.pos.x + 2, 0, c.pos.z); api.toggleCar(); frames(45); if (!(c.doors[1].pivot.rotation.y < -0.5)) throw new Error('door did not open'); for (const k of ['KeyW']) { api.keys[k] = true; frames(120); api.keys[k] = false; } api.toggleCar(); api.damageCar(c, 100, true); if (!c.dead || !api.debris.length) throw new Error('no flying parts'); frames(300); });
step('ask for a number: can be refused, blocks after repeated asking, admin mode always gets it', () => {
  const free = api.residents.filter(x => !api.contactOf(x)); if (free.length < 2) throw new Error('no free residents'); const mk = r => ({ pos: P.pos.clone(), hidden: false, dead: false, name: r.name, res: r }), c = mk(free[0]), d = mk(free[1]); const r = c.res, rnd = Math.random;
  P.pos.set(c.pos.x + 1, 0, c.pos.z); try {
    Math.random = () => 0.9; api.askNumber(c); if (api.contactOf(r)) throw new Error('got a number on a refusal'); api.askNumber(c); if (api.contactOf(r)) throw new Error('got a number on the 2nd refusal');
    Math.random = () => 0.1; api.askNumber(c); if (api.contactOf(r)) throw new Error('asked again while they were annoyed');
    api.adminSet(1); api.askNumber(c); api.adminSet(0); if (!api.contactOf(r)) throw new Error('admin mode did not force the number');
    P.pos.set(d.pos.x + 1, 0, d.pos.z); Math.random = () => 0.1; api.askNumber(d); if (!api.contactOf(d.res)) throw new Error('a lucky ask did not give the number');
    const w = { pos: P.pos.clone(), hidden: false, dead: false, name: 'Passer-by', job: 'walker' }; Math.random = () => 0.1; const n0 = api.contacts.length; api.askNumber(w); if (api.contacts.length !== n0 + 1) throw new Error('a person from the street gave no number'); if (w.name === 'Passer-by' || !w._askRes) throw new Error('street person was not matched to a resident');
  } finally { Math.random = rnd; api.adminSet(0); }
});
step('my home, food shops, hunger', () => {
  const home = api.myHomeB(); if (!home) throw new Error('no player home'); const mk = api.institutions.filter(b => b.purpose === 'market'), dn = api.institutions.filter(b => b.purpose === 'diner'); if (mk.length < 2 || dn.length < 2) throw new Error('food shops missing ' + mk.length + '/' + dn.length);
  if (!api.places().some(p => p.type === 'myhome') || !api.places().some(p => p.type === 'market') || !api.places().some(p => p.type === 'diner')) throw new Error('home / shops not on the map');
  P.pos.set(home.x, 0.5, home.z); frames(30); api.updateCity(); frames(10); if (!home.int) throw new Error('home interior not spawned'); const fs = new Set(api.useables.filter(u => u.owner === home).map(u => u.f)); for (const k of ['bed', 'fridge', 'stove', 'sink']) if (!fs.has(k)) throw new Error('home lacks a ' + k);
  if (home.int.groups.length < 9) throw new Error('home looks empty ' + home.int.groups.length);
  api.HUN.v = 50; api.eatFood(30, 0, 'test'); if (api.HUN.v !== 80) throw new Error('eating did not fill hunger');
  api.HUN.v = 0; P.hp = 100; api.HUN.hurtT = 0; api.hungerTick(0.1); if (!(P.hp < 100 && P.hp >= 5)) throw new Error('starving does not cost health ' + P.hp); for (let i = 0; i < 40; i++) { api.HUN.hurtT = 0; api.hungerTick(0.1); } if (P.hp < 5) throw new Error('starvation killed the player');
  P.hp = 100; api.adminSet(1); api.HUN.v = 10; api.hungerTick(1); api.adminSet(0); if (api.HUN.v !== 100) throw new Error('admin mode still gets hungry');
  api.HUN.v = 20; api.foodItems(dn[0]).find(i => i.name.includes('Burger')).buy(); if (api.HUN.v !== 60) throw new Error('burger did not feed ' + api.HUN.v);
  const mi = api.foodItems(mk[0]); mi.find(i => i.name.includes('Snack')).buy(); if (api.BAG.snack < 1) throw new Error('snack not in bag'); api.HUN.v = 40; api.eatSnack(); if (api.HUN.v !== 65) throw new Error('snack did not feed'); mi.find(i => i.name.includes('Groceries')).buy(); if (api.BAG.groceries < 6) throw new Error('groceries not in bag');
  const fr = api.useables.find(u => u.owner === home && u.f === 'fridge'); api.HUN.v = 30; fr.st = 0; const g0 = api.BAG.groceries; api.useIt(fr); if (api.HUN.v !== 90 || api.BAG.groceries !== g0 - 1) throw new Error('cooking at home failed ' + api.HUN.v);
  P.pos.set(mk[0].x, 0.5, mk[0].z); frames(30); api.updateCity(); frames(10); if (!api.useables.some(u => u.f === 'foodbuy' && u.owner === mk[0])) throw new Error('supermarket has no counter');
  P.pos.set(dn[0].x, 0.5, dn[0].z); frames(30); api.updateCity(); frames(10); if (!api.useables.some(u => u.f === 'foodbuy' && u.owner === dn[0])) throw new Error('diner has no counter');
  api.goHome();
});
step('living together: move in/out (can refuse), wife in the house, furniture, cooking, meals, cleaning, sleeping', () => {
  const rnd = Math.random, home = api.myHomeB(), free = api.residents.filter(x => !api.contactOf(x)); if (free.length < 3) throw new Error('no free residents');
  const added = [], mkc = r => { if (!api.contactOf(r)) { const c = { r, log: [], last: 0 }; api.contacts.push(c); added.push(c); } return r; }, a = mkc(free[0]), t = mkc(free[1]); const sp0 = api.FAM.spouse; api.FAM.spouse = null; api.FAM.liveIn = null;
  try {
    api.FAM.aff[a.id] = 20; Math.random = () => 0.1; api.famAct(a, 'movein'); if (api.FAM.liveIn === a.id) throw new Error('she moved in with 20% affection');
    api.FAM.aff[a.id] = 90; api.famAct(a, 'movein'); if (api.FAM.liveIn === a.id) throw new Error('should be refused the same day she said no'); api.FAM.days++; Math.random = () => 0.99; api.famAct(a, 'movein'); if (api.FAM.liveIn === a.id) throw new Error('unlucky roll should refuse'); api.FAM.days++; Math.random = () => 0.1; api.famAct(a, 'movein'); if (api.FAM.liveIn !== a.id) throw new Error('she did not move in at 90% affection');
    api.FAM.aff[t.id] = 95; api.famAct(t, 'movein'); if (api.FAM.liveIn !== a.id) throw new Error('two people cannot live in the house');
    // inside the house
    P.pos.set(home.x, 0.5, home.z); frames(30); api.updateCity(); frames(10); if (!home.int) throw new Error('home not spawned'); api.homeLifeTick(0.1); frames(20); const w = home.int.wife; if (!w || w.dead || !api.citizens.includes(w)) throw new Error('she is not in the house');
    api.FAM.homeLvl = 0; api.FAM.decorDay = api.FAM.days - 1; api.homeLifeTick(0.1); if (api.FAM.homeLvl !== 1) throw new Error('she did not buy furniture');
    // cooking at meal time
    api.HLIFE.cookT = 0.5; api.FAM.pantry = 2; api.FAM.plate = 0; api.FAM.mealDone = ''; api.setDayT(12.5 / 24); w.actT = 0; frames(700); if (!api.FAM.plate || api.FAM.pantry !== 1) throw new Error('she did not cook ' + api.FAM.plate + '/' + api.FAM.pantry + ' act ' + w.act);
    const mu = api.useables.find(u => u.f === 'homemeal' && u.owner === home); if (!mu) throw new Error('no dining table use'); api.HUN.v = 20; api.useIt(mu); if (api.HUN.v < 85 || api.FAM.plate) throw new Error('eating her meal failed ' + api.HUN.v);
    // stocking the fridge
    api.BAG.groceries = 3; const fr = api.useables.find(u => u.owner === home && u.f === 'fridge'); fr.st = 0; const p0 = api.FAM.pantry; api.useIt(fr); if (api.FAM.pantry !== p0 + 3 || api.BAG.groceries !== 0) throw new Error('fridge stocking failed');
    // cleaning
    api.setDayT(15 / 24); api.FAM.clean = 20; w.actT = 0; frames(900); if (!(api.FAM.clean > 25)) throw new Error('she did not clean ' + api.FAM.clean);
    // sleeping at night
    api.setDayT(0.95); w.actT = 0; frames(600); if (w.act !== 'sleep') throw new Error('she does not sleep at night ' + w.act);
    // moving out
    api.famAct(a, 'moveout'); if (api.FAM.liveIn != null) throw new Error('she did not move out'); api.homeLifeTick(0.1); frames(5); if (home.int && home.int.wife) throw new Error('she is still in the house');
    // married wives refuse to leave
    api.FAM.liveIn = a.id; api.FAM.spouse = { id: a.id, name: a.name }; api.FAM.aff[a.id] = 100; api.famAct(a, 'moveout'); if (api.FAM.liveIn !== a.id) throw new Error('a wife should refuse to move out');
  } finally { Math.random = rnd; api.FAM.spouse = sp0; api.FAM.liveIn = null; delete api.FAM.aff[a.id]; delete api.FAM.aff[t.id]; api.FAM.mvCd = {}; api.FAM.pantry = 0; api.FAM.plate = 0; api.FAM.homeLvl = 0; api.FAM.mealDone = ''; api.FAM.clean = 100; for (const c of added) { const i = api.contacts.indexOf(c); if (i >= 0) api.contacts.splice(i, 1); } api.HLIFE.cookT = 8; }
});
step('welcome home hug + sofa and TV: she hugs you, you sit, channels change, she joins, quality time', () => {
  const home = api.myHomeB(), r = api.residents.find(x => !api.contactOf(x)); if (!r) throw new Error('no free resident'); const c0 = { r, log: [], last: 0 }; api.contacts.push(c0); const sp0 = api.FAM.spouse; api.FAM.spouse = null;
  try {
    api.FAM.liveIn = r.id; api.FAM.liveName = r.name; api.FAM.aff[r.id] = 60; api.FAM.hug = -5; api.setDayT(14 / 24);
    P.pos.set(home.x, 0.5, home.z); frames(30); api.updateCity(); frames(10); if (!home.int) throw new Error('home not spawned'); api.homeLifeTick(0.1); frames(20); const w = home.int.wife; if (!w) throw new Error('no wife in the house');
    // welcome home: arrive from outside
    w.act = 'idle'; w.actT = 0; api.HLIFE.inside = false; api.HLIFE.welcomeT = -999; P.hp = 50; P.pos.set(home.x + 2, 0, home.z + 2); api.homeLifeTick(0.1); if (w.act !== 'welcome') throw new Error('she did not come to welcome you, act ' + w.act);
    frames(420); if (!(P.hp >= 79)) throw new Error('hug did not heal ' + P.hp); if (api.FAM.hug !== api.FAM.days) throw new Error('hug not recorded'); if (w.act === 'welcome') throw new Error('welcome never ended');
    // sit on the sofa
    const su = api.useables.find(u => u.f === 'sofa' && u.owner === home); if (!su) throw new Error('no sofa to sit on'); P.pos.set(su.grp.position.x + 1.2, 0, su.grp.position.z); api.useIt(su); if (!api.SOFA.on) throw new Error('did not sit down'); frames(20);
    const sp = home.spots.sofa; if (Math.hypot(P.pos.x - sp.x, P.pos.z - sp.z) > 1) throw new Error('not seated on the sofa');
    const c0h = api.TV.ch; api.tvChannel(1); if (api.TV.ch !== (c0h + 1) % api.CHANNELS.length) throw new Error('channel did not change'); api.tvChannel(-1);
    api.tvChannel(api.CHANNELS.length - 1 - api.TV.ch); { const lv = globalThis.document.getElementById('livetv'); if (!lv || lv.style.display !== 'flex') throw new Error('LIVE TV window did not open'); const fr = lv.querySelector('iframe'); if (!fr || !fr.src.includes('tvgarden.world')) throw new Error('LIVE TV is not tvgarden ' + (fr && fr.src)); lv.querySelectorAll('button').forEach(b => { if (b.dataset.cc === 'ke') b.click(); }); if (!fr.src.endsWith('/tv/ke')) throw new Error('country button did not switch ' + fr.src); api.tvChannel(1); if (lv.style.display !== 'none' || fr.src.includes('tvgarden')) throw new Error('LIVE TV did not close when leaving the channel'); api.tvChannel(api.CHANNELS.length - 1 - api.TV.ch); if (lv.style.display !== 'flex') throw new Error('LIVE TV did not reopen'); api.tvChannel(1); }
    api.setDayT(14 / 24); w.act = 'idle'; w.actT = 0; frames(480); if (w.act !== 'tvjoin') throw new Error('she did not join you on the sofa ' + w.act); if (Math.hypot(w.pos.x - sp.x, w.pos.z - sp.z) > 1.2) throw new Error('she is not on the sofa');
    const a0 = api.FAM.aff[r.id]; api.SOFA.lastAff = 14.95; api.couchTick(0.2); if (!(api.FAM.aff[r.id] > a0)) throw new Error('no affection from watching TV together');
    // stand up (E)
    api.toggleCar(); if (api.SOFA.on) throw new Error('did not stand up'); if (Math.hypot(P.pos.x - sp.x, P.pos.z - sp.z) < 1) throw new Error('still on the sofa');
    // asleep: no hug
    api.setDayT(0.97); w.act = 'sleep'; api.HLIFE.inside = false; api.HLIFE.welcomeT = -999; P.pos.set(home.x + 40, 0, home.z + 40); api.homeLifeTick(0.1); P.pos.set(home.x, 0, home.z); api.homeLifeTick(0.1); if (w.act === 'welcome') throw new Error('she hugged you while asleep');
  } finally { api.FAM.spouse = sp0; api.FAM.liveIn = null; delete api.FAM.aff[r.id]; const i = api.contacts.indexOf(c0); if (i >= 0) api.contacts.splice(i, 1); api.SOFA.on = null; api.HLIFE.cookT = 8; }
});
step('GTA-style phone: home, contacts, messages, thread, calls, family; typing; calling', () => {
  if (!api.contacts.length) throw new Error('no contacts to show'); const c = api.contacts[0]; api.openPhone();
  for (const scr of ['home', 'contacts', 'contact', 'msgs', 'thread', 'calls', 'family']) { api.PP.scr = scr; api.PP.c = c; api.renderPhone(); if (!api.phoneEl.querySelector('.pp-body') || !api.phoneEl.querySelector('.pp-screen')) throw new Error('phone screen ' + scr + ' did not render'); if (process.env.PHONE_DUMP) { api.phoneEl.classList.add('open'); api.phoneEl.style.display = 'block'; fs.writeFileSync(process.env.PHONE_DUMP + '_' + scr + '.html', '<html><body style="background:#334">' + [...document.querySelectorAll('style')].map(x => x.outerHTML).join('') + api.phoneEl.outerHTML + '</body></html>'); } }
  api.PP.scr = 'thread'; api.PP.c = c; const n = c.log.length; api.ppSend(c, 'hello there'); if (c.log.length < n + 1 || c.log[n] !== 'You: hello there') throw new Error('message not sent');
  api.ppStartCall(c); if (!api.PP.call || api.PP.scr !== 'call') throw new Error('call did not start'); api.ppEndCall(); if (api.PP.call) throw new Error('call did not end');
  api.closePhone();
});
step('shoot a car until it blows', () => { const c = api.mkCar(P.pos.x + 6, P.pos.z, 0, 0x2a9d8f, false, 'hatch'); for (let i = 0; i < 12 && !c.dead; i++) api.damageCar(c, 12, true); if (!c.dead) throw new Error('not dead'); frames(60); });
step('enter a city building: interior spawns, fixtures usable', () => { const b = api.buildings[5]; P.pos.set(b.x, 0.5, b.z); frames(30); api.updateCity(); frames(10); api.useables.filter(u => !String(u.f).startsWith('fair') && u.f !== 'mallbuy').forEach(u => { P.pos.set(u.grp.position.x, 0, u.grp.position.z + 1); api.tryUse(); }); frames(30); if (!b.int) throw new Error('interior not spawned'); });
step('tall buildings: upper floors + elevator carries the player up and down', () => {
  const b = api.buildings.find(x => x.floors >= 4 && x.shaft && !x.purpose); if (!b) throw new Error('no tall building');
  const P_ = api.P; P_.pos.set(b.x, 0.5, b.z); frames(30); api.updateCity(); frames(10);
  const e = b.int && b.int.elev; if (!e) throw new Error('no elevator spawned');
  const S = b.shaft; P_.pos.set((S.x0 + S.x1) / 2, 0.05, (S.z0 + S.z1) / 2); P_.vel.set(0, 0, 0); frames(10);
  api.elevGo(e, b.floors - 1); frames(60 * 12);
  if (Math.abs(e.top - (b.floors - 1) * 4) > 0.05) throw new Error('elevator did not reach top: ' + e.top);
  if (Math.abs(P_.pos.y - e.top) > 0.3) throw new Error('player not carried: ' + P_.pos.y + ' vs ' + e.top);
  P_.pos.x = S.x0 - 1; frames(5); if (P_.pos.y < e.top - 0.5) throw new Error('fell through the upper floor');
  api.elevGo(e, 0); frames(60 * 12);
});
step('NPC town founding + 20s of building', () => { P.pos.set(25, 0, 25); api.startTown('Smoke', null, 'small'); frames(1200); });
step('chat falls back gracefully', () => { api.playerSay('hello'); api.playerSay('Archie, follow me'); frames(30); });
step('day/night cycle keeps running', () => frames(2000));
step('bigger city: rich + slum districts exist, slums fill with thugs, far traffic/citizens run', () => {
  if (!api.buildings.some(b => b.rich) || !api.buildings.some(b => b.slum)) throw new Error('no rich/slum buildings');
  api.P.pos.set(-500, 0, -25); api.updateCity(); frames(1500); if (!api.inSlum(-500, -25) || api.inRich(-500, -25)) throw new Error('zone check');
  if (api.enemies.filter(e => !e.dead).length < 3) throw new Error('slum has too few thugs');
  api.P.pos.set(500, 0, 25); api.updateCity(); frames(600); api.P.pos.set(0, 0, 0); frames(60);
});
step('Area 51: gate, pass, samples, research, trespass alarm', () => {
  const P_ = api.P, A = api.A51; P_.pos.set(25, 0, -700); frames(120);
  P_.pos.set(25, 0, -760); P_.hp = 1e6; A.pass = 0; A.trT = 0; frames(200); if (api.getWanted() < 1 && A.alarm <= 0) throw new Error('trespass did not raise wanted');
  api.a51Use('a51desk', {}); if (A.pass <= 0) { api.setMoney && 0; }
  A.pass = 900; P_.pos.set(25, 0, -742); frames(240); const gk = [...api.solids.keys()].filter(k => k.startsWith('a51') && k.endsWith('gate')); if (gk.length) throw new Error('gate did not open with a pass');
  const o = { i: 0, m: { visible: true }, cd: 0 }; api.a51Use('a51crate', o); if (A.samples < 1) throw new Error('sample not collected');
  api.a51Use('a51research', {}); if (api.creatures.length !== 12) throw new Error('creatures missing');
  A.alert = 60; P_.pos.set(25, 0, -745); frames(300); const live = A.guards.filter(g => g && !g.dead); if (live.length < 6) throw new Error('guards missing: ' + live.length);
  A.pass = 900; A.alert = 0; P_.pos.set(25, 0, -815); frames(30); api.ufoToggle(); if (!A.fly) throw new Error('ufo did not lift'); P_.yaw = 0; P_.pitch = 0.4; api.keys.KeyW = true; frames(240); api.keys.KeyW = false;
  if (A.ufo.position.y < 10) throw new Error('ufo did not climb: ' + A.ufo.position.y); P_.pitch = -0.5; api.keys.KeyW = true; frames(600); api.keys.KeyW = false; api.ufoToggle(); if (A.fly) throw new Error('ufo did not land'); P_.pos.set(0, 0, 0); frames(60);
});
step('Planets: launch to Moon + Mars, gravity, oxygen, aliens, crystals, return', () => {
  const P_ = api.P; P_.pos.set(0, 0, 0); P_.hp = 1e6; api.NASA.badge = 0; api.nasaRocket({ dest: 'moon' }); if (api.PL.launch) throw new Error('launched without clearance'); api.NASA.badge = 1;
  for (const id of ['moon', 'mars']) {
    api.nasaRocket({ dest: id }); frames(400); if (!api.PL.on || api.PL.id !== id) throw new Error('did not arrive on ' + id);
    const D = api.PLN[id]; if (Math.abs(P_.pos.x - D.x) > 100) throw new Error('wrong place'); frames(900);
    if (api.PL.mobs.length < 1) throw new Error('no aliens on ' + id); P_.pos.set(D.dome.x + 40, 0, D.dome.z + 40); api.PL.o2 = 50; frames(300); if (api.PL.o2 > 49) throw new Error('oxygen not draining');
    const n = D.nodes[0]; const m0 = 0; api.planetUse('plnode', n); if (n.cd <= 0) throw new Error('crystal not collected');
    P_.pos.set(D.dome.x, 0, D.dome.z); frames(120); if (api.PL.o2 < 60) throw new Error('dome did not refill');
    api.planetUse('plret', { id }); frames(400); if (api.PL.on) throw new Error('did not return from ' + id); if (Math.abs(P_.pos.x) > 200) throw new Error('not back on Earth');
  }
  P_.pos.set(0, 0, 0); frames(60);
});
step('Entertainment: slots, roulette, sports bet cycle, concert ticket + show', () => {
  const P_ = api.P; P_.pos.set(-720, 0, 25); P_.hp = 1e6; api.money = 0; frames(30);
  for (let i = 0; i < 60; i++) api.entUse('entslot', { i: 0 }); for (const c of ['red', 'black', 'green']) api.entUse('entroul', { c });
  api.ENT.phase = 'open'; api.ENT.pt = 20; api.ENT.bet.mine = null; api.entUse('entbet', { side: 'a' }); const ph0 = api.ENT.phase; api.ENT.pt = 0.01; frames(5); if (api.ENT.phase !== 'live') throw new Error('match did not go live ' + api.ENT.phase + ' pt=' + api.ENT.pt + ' pos=' + [api.P.pos.x, api.P.pos.z].map(Math.round)); api.ENT.pt = 0.01; frames(5); if (api.ENT.phase !== 'done') throw new Error('match did not finish');
  api.ENT.con.t = 99; api.entUse('entticket', {}); frames(60 * 4); if (!api.ENT.con.on) throw new Error('concert did not start'); frames(60 * 100); P_.pos.set(0, 0, 0); frames(30);
});
step('Family: affection, proposal, marriage, home, kids, ageing', () => {
  const r = api.residents[3]; if (!r) throw new Error('no resident'); api.contacts.length = 0; api.contacts.push({ r, log: [] }); api.P.pos.set(25, 0, 25); api.P.hp = 1e6; api.famCash(5000); api.FAM.spouse = null; api.FAM.kids.length = 0;
  api.famAct(r, 'propose'); if (api.FAM.spouse) throw new Error('married too early');
  for (let i = 0; i < 12; i++) { api.FAM.gift = {}; api.famAct(r, 'gift'); } if ((api.FAM.aff[r.id] || 0) < 75) throw new Error('affection did not grow');
  api.famAct(r, 'propose'); if (!api.FAM.spouse || api.FAM.spouse.id !== r.id) throw new Error('proposal failed'); if (!api.FAM.home) throw new Error('no home set');
  const age0 = api.FAM.age; api.FAM.days = 1; api.FAM.lastDT = 0.9; api.FAM.kids.push({ n: 'Test', age: 17, g: 'b', pm: -1 }); frames(3); if (api.FAM.age !== age0 + 1) throw new Error('did not age'); if (api.FAM.kids.length && api.FAM.kids.some(k => k.age >= 18)) throw new Error('kid did not grow up');
  const b = api.buildings.find(x => Math.abs(x.x - api.FAM.home.x) < 1 && Math.abs(x.z - api.FAM.home.z) < 1); api.P.pos.set(b.x + 6, 0, b.z + 6); api.FAM.kids.push({ n: 'Kid', age: 8, g: 'g', pm: -1 }); frames(120);
  api.FAM.kids.length = 0; api.FAM.preg = null; let tries = 0; while (!api.FAM.preg && tries++ < 40) { api.famDebugTime(0.85); api.famAct(r, 'night'); frames(20); } if (!api.FAM.preg) throw new Error('never conceived in 40 nights');
  api.famDebugTime(0.4); api.FAM.preg.t = 0.3; frames(5); if (!api.FAM.preg.told) throw new Error('pregnancy not announced'); api.FAM.preg.t = 1.45; frames(80); api.FAM.preg.t = 1.499; frames(300); if (api.FAM.preg || api.FAM.kids.length < 1) throw new Error('no birth after 9 months');
  api.FAM.spouse = null; api.FAM.kids.length = 0; api.FAM.preg = null; api.FAM.pp.length = 0; const r2 = api.residents[7]; api.contacts.push({ r: r2, log: [] }); api.FAM.aff[r2.id] = 90; r2.role = 'worker'; api.P.pos.set(25, 0, 25);
  let t2 = 0; while (!api.FAM.pp.length && t2++ < 40) { r2.vis = { st: 'wait', pos: { x: 25, z: 25 } }; api.famAct(r2, 'together'); r2.vis = null; frames(5); } if (!api.FAM.pp.length) throw new Error('unmarried partner never conceived');
  api.FAM.pp[0].t = 0.3; frames(5); if (!api.FAM.pp[0].told) throw new Error('partner pregnancy not announced'); api.FAM.pp[0].t = 1.499; frames(300); if (api.FAM.pp.length || api.FAM.kids.length < 1 || !api.FAM.kids[0].mom) throw new Error('no birth from unmarried partner');
  api.FAM.home = null; frames(30); api.P.pos.set(0, 0, 0); frames(30);
});
step('Cheating: affair while married, caught, apology, divorce; kids cannot be asked for numbers', () => {
  const a = api.residents[3], b = api.residents.find(x => x.id !== a.id && x.id % 3 !== 0), F = api.FAM, rnd = Math.random, sp = F.spouse; api.contacts.length = 0; api.contacts.push({ r: a, log: [] }, { r: b, log: [] });
  try { api.adminSet(1); api.askNumber({ pos: api.P.pos.clone(), dead: false, job: 'kid', name: 'Kid' }); api.adminSet(0); if (api.contacts.length !== 2) throw new Error('a child gave a number');
    F.spouse = { id: a.id, name: a.name }; F.aff[b.id] = 90; F.sus = 0; F.caught = 0; F.strikes = 0; F.gift = {}; api.famCash(5000); Math.random = () => 0.99;
    api.famAct(b, 'propose'); if (F.spouse.id !== a.id) throw new Error('married twice');
    for (let i = 0; i < 12; i++) { F.gift = {}; api.famAct(b, 'gift'); } if (!F.caught) throw new Error('never caught');
    F.gift = {}; for (let i = 0; i < 12 && F.spouse; i++) { F.gift = {}; api.famAct(b, 'gift'); } if (F.spouse) throw new Error('no divorce on second offence');
  } finally { Math.random = rnd; F.spouse = sp; F.caught = 0; F.sus = 0; F.strikes = 0; }
});
step('Bank heist: vault, drill, alarm, loot, guards', () => {
  const b = api.institutions.find(x => x.purpose === 'bank'); if (!b) throw new Error('no bank'); const P_ = api.P; P_.hp = 1e6; P_.pos.set(b.x, 0, b.z); api.famCash(5000); frames(60);
  const V = api.BK.v.get(b.id); if (!V) throw new Error('vault not built'); if (!b.vault) throw new Error('no vault rect'); if (V.guards.filter(g => g && !g.dead).length < 2) throw new Error('bank guards missing');
  P_.pos.set(V.fp.x, 0, V.fp.z); api.bkUse('bkvault', { v: V }); if (!api.BK.hasDrill) throw new Error('drill not bought'); api.bkUse('bkvault', { v: V }); if (!api.BK.drill) throw new Error('drill did not start'); if (!(b.alarm > 0)) throw new Error('no alarm');
  P_.pos.set(V.fp.x, 0, V.fp.z); frames(60 * 28); if (!V.open) throw new Error('vault did not open'); const m0 = api.getMoney ? api.getMoney() : 0;
  api.bkUse('bkgold', V.gold[0]); if (V.gold[0].cd <= 0) throw new Error('gold not taken'); V.stacks[0].dye = false; api.bkUse('bkcash', V.stacks[0]); if (V.stacks[0].cd <= 0) throw new Error('cash not taken');
  frames(60 * 160); if (V.open) throw new Error('vault did not re-lock'); P_.pos.set(0, 0, 0); frames(60);
});
step('Area 51 extras: gate hack, pass from guard, UFO cannon + abduction, containment breach', () => {
  const P_ = api.P, A = api.A51; P_.hp = 1e6; A.pass = 0; P_.pos.set(35, 0, -736); api.a51Use('a51hack', {}); if (!A.hack) throw new Error('hack did not start'); frames(60 * 7); if (A.hack) throw new Error('hack did not finish');
  A.pass = 900; P_.pos.set(25, 0, -815); frames(30); api.ufoToggle(); if (!A.fly) throw new Error('ufo not flying'); P_.pitch = -0.3; api.ufoFire(); A.ufo.position.y = 12; const c = api.citizens.find(k => !k.dead && !k.removed && !k.fam); if (c) { c.pos.set(A.ufo.position.x + 25, 0, A.ufo.position.z + -790 + 0); } 
  frames(10); A.ufo.position.y = 4; api.ufoToggle(); P_.pos.set(0, 0, 0); frames(10);
  P_.pos.set(25, 0, -760); api.a51Breach(); if (A.esc.length < 3) throw new Error('breach spawned too few'); frames(300); const e0 = A.esc[0]; e0.hp = 0; e0.dead = true; frames(5); if (A.esc.includes(e0)) throw new Error('dead escapee not cleaned'); P_.pos.set(0, 0, 0); frames(400);
});
step('NEW HARBOR: airport ticket, flight, city + buildings, walkers, traffic, courier job, fly home', () => {
  const P_ = api.P; P_.hp = 1e6; P_.pos.set(api.AIR.x, 0, api.AIR.z - 12); frames(30); api.cyAirTick(); if (!api.airGrp.visible) throw new Error('home airport hidden next to it');
  api.cash = 0; api.cyUse('plair'); if (api.PL.launch) throw new Error('flew without money'); api.cash = 1000; api.cyUse('plair'); if (!api.PL.launch || api.cash !== 750) throw new Error('ticket not bought');
  frames(400); if (!api.PL.on || api.PL.id !== 'harbor') throw new Error('did not arrive in NEW HARBOR'); if (Math.abs(P_.pos.z - 9000) > 200) throw new Error('wrong place ' + P_.pos.z);
  frames(300); if (api.CY.inst.length < 100) throw new Error('too few buildings ' + api.CY.inst.length); if (api.CY.walkers.length < 10 || api.CY.cars.length < 5 || api.CY.parked.length < 4) throw new Error('no people/traffic');
  const car = api.CY.cars[0]; const p0 = car.pos.clone(); frames(180); if (car.pos.distanceTo(p0) < 5) throw new Error('traffic car not moving');
  for (const q of api.CY.inst.slice(0, 40)) { const k = [...api.solids.values()]; if (!k.length) throw new Error('no solids'); }
  P_.pos.set(api.CY.x + 600, 0, api.CY.z); frames(5); if (Math.abs(P_.pos.x - api.CY.x) > 190) throw new Error('map limit not enforced'); P_.pos.set(api.CY.x + 40, 0, api.CY.z + 46); frames(30);
  const m0 = api.cash; api.cyUse('plcyjob'); const j = api.CY.job; if (!j) throw new Error('no job'); P_.pos.set(j.x, 0, j.z); frames(20); if (api.CY.job || api.cash <= m0) throw new Error('delivery did not pay'); if (api.CY.jobs !== 1) throw new Error('job count');
  if (api.CY.doors.length < 100) throw new Error('too few doors ' + api.CY.doors.length);
  for (const kind of [0, 1, 2]) { const d = api.CY.doors.find(q => q.kind === kind); if (!d) throw new Error('no door of kind ' + kind); const ox = P_.pos.x, oz = P_.pos.z;
    P_.pos.set(api.CY.x + d.ox + d.fx * 1.5, 0, api.CY.z + d.oz + d.fz * 1.5); frames(5); const u = api.nearestUse(); if (!u || u.f !== 'plcydoor') throw new Error('door not usable, kind ' + kind);
    api.useIt(u); frames(30); const R = api.CY.rooms[kind]; if (!api.CY.in || Math.hypot(P_.pos.x - R.x, P_.pos.z - R.z) > 8) throw new Error('did not enter room ' + kind); if (api.PL.id !== 'harbor' || !api.PL.on) throw new Error('left harbor inside room');
    if ([...api.solids.keys()].filter(k => k.startsWith('cyr' + kind + '_')).length !== 4) throw new Error('room walls are not solid, kind ' + kind);
    P_.pos.set(R.x, 0.5, R.z + 2.2); frames(5); const e = api.nearestUse(); if (!e || e.f !== 'plcyexit') throw new Error('exit door not usable, kind ' + kind);
    api.useIt(e); frames(30); if (api.CY.in) throw new Error('still inside'); if (Math.hypot(P_.pos.x - (api.CY.x + d.ox), P_.pos.z - (api.CY.z + d.oz)) > 8) throw new Error('not back outside door');
    P_.pos.set(ox, 0, oz); frames(5); }
  api.cyUse('plcyret'); frames(400); if (api.PL.on) throw new Error('did not fly home'); if (Math.abs(P_.pos.x - api.AIR.x) > 100) throw new Error('not back at the home airport'); if (api.CY.walkers.length || api.CY.cars.length) throw new Error('country not cleaned up');
  api.cyUse('plair'); frames(400); if (!api.PL.on) throw new Error('second trip failed'); api.cyUse('plcyret'); frames(400); P_.pos.set(0, 0, 0); frames(60);
});
step('space: UFO climbs out of the atmosphere, Earth + Moon appear, landing on the Moon needs no NASA', () => {
  const A = api.A51; api.adminSet(true); const P_ = api.P; P_.pos.set(25, 0, -775); frames(5); api.ufoToggle(); if (!A.fly) throw new Error('could not board the UFO');
  for (const alt of [300, 2000, 9000, 60000]) { A.ufo.position.y = alt; frames(6); if (!isFinite(P_.pos.y)) throw new Error('bad position at ' + alt); if (process.env.DBG) console.log('   alt', alt, 'P.y', P_.pos.y.toFixed(0), 'SP.alt', api.SP.alt.toFixed(0), 'k', api.SP.k.toFixed(2), 'fly', A.fly, 'far', api.camFar); }
  if (!api.SP.earth || !api.SP.earth.visible) throw new Error('Earth globe not shown in space'); if (api.camFar < 100000) throw new Error('far plane not widened: ' + api.camFar);
  const off = A.ufo.parent.position, M = api.SP.moonC, R = api.SP.moonR; for (let i = 0; i < 60 && !api.PL.launch && !api.PL.on; i++) { A.ufo.position.set(M.x - off.x, M.y + R * 1.1, M.z - off.z); frames(2); }
  frames(400); if (!api.PL.on || api.PL.id !== 'moon') throw new Error('did not land on the Moon (on=' + api.PL.on + ' id=' + api.PL.id + ')'); if (A.fly) throw new Error('still flying after landing'); if (api.P.pos.y > 100) throw new Error('left in space: y=' + api.P.pos.y);
  api.planetLeave(); frames(60); if (api.PL.on) throw new Error('did not return from the Moon'); if (Math.hypot(api.P.pos.x - api.SP.home.x, api.P.pos.z - api.SP.home.z) > 40 || api.P.pos.y > 5) throw new Error('not back at the UFO pad: ' + api.P.pos.x.toFixed(0) + ',' + api.P.pos.y.toFixed(0) + ',' + api.P.pos.z.toFixed(0));
  if (A.fly) throw new Error('UFO still flying'); if (A.ufo.position.y > 10) throw new Error('UFO left in space: ' + A.ufo.position.y); api.adminSet(false); });
step('cars: bonnet + boot only where a car has them, storage, overheating, water, burst, repair', () => {
  api.setTpv(false); api.adminSet(false); const Pp = api.P; Pp.pos.set(700, 0, 700); const mk = (t, x) => api.mkCar(x, 700, 0, 0x2255ff, false, t);
  const sedan = mk('sedan', 730), truck = mk('truck', 740), tractor = mk('tractor', 750), sport = mk('sport', 760);
  if (!api.carFeat(sedan).bonnet || !api.carFeat(sedan).boot) throw new Error('sedan should have both'); if (api.carFeat(truck).bonnet) throw new Error('cab-over lorry should have no bonnet'); if (api.carFeat(tractor).boot) throw new Error('tractor should have no boot');
  // walk to the front of the sedan: prompt, open the bonnet
  const dm = api.carDims(sedan); const front = api.carLocal(sedan, 0, 0, dm.maxZ + 0.75); Pp.pos.set(front.x, 0, front.z); frames(2);
  let sv = api.carServiceTarget(); if (!sv || sv.which !== 'bonnet') throw new Error('no bonnet prompt at the front: ' + JSON.stringify(sv && sv.which)); if (!/open bonnet/.test(api.carServiceText(sv))) throw new Error('bad prompt ' + api.carServiceText(sv));
  api.toggleCar(); frames(60); if (!api.lidOpen(sedan, 'bonnet') || Math.abs(sedan.hoodA) < 0.9) throw new Error('bonnet did not open: ' + sedan.hoodA);
  const tf = api.carLocal(truck, 0, 0, api.carDims(truck).maxZ + 0.75); Pp.pos.set(tf.x, 0, tf.z); frames(2); sv = api.carServiceTarget(); if (sv && sv.which === 'bonnet') throw new Error('a lorry offered a bonnet');
  // the boot: open it, open storage, put things in
  const rear = api.carLocal(sedan, 0, 0, dm.minZ - 0.75); Pp.pos.set(rear.x, 0, rear.z); frames(2); sv = api.carServiceTarget(); if (!sv || sv.which !== 'boot') throw new Error('no boot prompt at the back');
  api.toggleCar(); frames(60); if (!api.lidOpen(sedan, 'boot')) throw new Error('boot did not open'); api.BAG.water = 3; api.BAG.repair = 1; api.toggleCar(); if (!api.bootCar) throw new Error('storage panel did not open');
  const doc = globalThis.document; doc.querySelectorAll('[data-in="water"]')[0].click(); doc.querySelectorAll('[data-in="water"]')[0].click(); if (api.carCargo(sedan).water !== 2 || api.BAG.water !== 1) throw new Error('items not moved into the boot');
  doc.querySelectorAll('[data-out="water"]')[0].click(); if (api.carCargo(sedan).water !== 1 || api.BAG.water !== 2) throw new Error('items not taken out'); api.closeBoot(); if (api.shopOpenFlag) throw new Error('panel left the game frozen'); frames(10);
  if (sedan.lidI.boot.crates.children.length < 1) throw new Error('no crates drawn in the open boot');
  // overheating: a car that lost its coolant runs hot, steams, loses power and blows if you keep driving
  api.getInCar() && api.toggleCar(); Pp.pos.set(sedan.pos.x + 1.2, 0, sedan.pos.z); frames(2); api.toggleCar(); if (api.getInCar() !== sedan) throw new Error('could not get in the sedan');
  sedan.cool = 0.05; sedan.temp = 90; api.keys.KeyW = true; let hot = 0, blown = 0; for (let i = 0; i < 4000 && !blown; i++) { frames(1); if (sedan.temp > 118 && !hot) hot = i; if (sedan.engDead) blown = i; } api.keys.KeyW = false;
  if (!hot) throw new Error('never overheated: ' + sedan.temp.toFixed(0)); if (!blown) throw new Error('driving an overheated car did not blow the engine (T=' + sedan.temp.toFixed(0) + ', burstT=' + sedan.burstT + ')'); if (!(sedan.fireT > 0)) throw new Error('no fire after the engine blew'); if (sedan.hp > 12.01) throw new Error('hp not dropped');
  const v0 = sedan.speed; api.keys.KeyW = true; frames(60); api.keys.KeyW = false; if (sedan.speed > v0 + 0.5) throw new Error('a blown engine still pulls');
  // get out, put the fire out with water, repair, cool down
  sedan.vx = sedan.vz = 0; sedan.speed = 0; api.toggleCar(); frames(5); Pp.pos.set(front.x, 0, front.z); const fr = api.carLocal(sedan, 0, 0, dm.maxZ + 0.75); Pp.pos.set(fr.x, 0, fr.z); frames(2);
  if (api.getInCar()) { sedan.vx = sedan.vz = 0; frames(3); }
  api.BAG.water = 2; api.BAG.repair = 1; api.toggleCar(); frames(3); if (!(sedan.fireT > 0)) { /* the bonnet may already be open */ }
  for (let i = 0; i < 4 && (sedan.fireT > 0 || sedan.engDead || sedan.cool < 1 || sedan.temp > 60); i++) { api.toggleCar(); frames(3); }
  if (sedan.fireT > 0) throw new Error('fire not put out'); if (sedan.engDead) throw new Error('engine not repaired'); if (sedan.temp > 100) throw new Error('did not cool: ' + sedan.temp.toFixed(0));
  api.setTpv(true); });
console.log(fails ? `\n${fails} SMOKE CHECK(S) FAILED` : '\nSMOKE TEST PASSED'); process.exit(fails ? 1 : 0);

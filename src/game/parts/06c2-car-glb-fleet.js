// ---------- GLB vehicle specs, weighted picker, and articulated model builder ----------
// All 17 low-poly Kenney vehicles share one colormap texture/material (GLB.mats.veh) and one
// cached body + 4-wheel geometry per type (userData.sharedGeo / sharedMat).
const VEH_SPECS = {
  sedan:         { file: 'sedan',            len: 4.25, slim: 0.90, col: 0xd64538 },
  sedan_sports:  { file: 'sedan_sports',     len: 4.30, slim: 0.94, col: 0x2e6fdb },
  hatch:         { file: 'hatchback_sports', len: 4.10, slim: 0.94, col: 0x32a866 },
  suv:           { file: 'suv',              len: 4.45, slim: 0.90, col: 0x3b8c8a },
  suv_luxury:    { file: 'suv_luxury',       len: 4.65, slim: 0.90, col: 0xe6e8ec },
  taxi:          { file: 'taxi',             len: 4.35, slim: 0.90, col: 0xf4c41c },
  police:        { file: 'police_car',       len: 4.55, slim: 0.90, col: 0x222a38 },
  race:          { file: 'race_car',         len: 4.30, slim: 0.94, col: 0xe6522c },
  ambulance:     { file: 'ambulance',        len: 4.95, slim: 0.92, col: 0xf4f5f7 },
  firetruck:     { file: 'firetruck',        len: 5.45, slim: 0.94, col: 0xd42b22 },
  delivery:      { file: 'delivery_van',     len: 4.85, slim: 0.92, col: 0xf08c32 },
  delivery_flat: { file: 'delivery_flat',    len: 4.85, slim: 0.92, col: 0x7a8594 },
  van:           { file: 'van',              len: 4.55, slim: 0.90, col: 0x6c88a8 },
  truck:         { file: 'truck',            len: 4.65, slim: 0.90, col: 0xc26e34 },
  truck_flat:    { file: 'truck_flat',       len: 4.55, slim: 0.90, col: 0x5d7a5c },
  garbage:       { file: 'garbage_truck',    len: 5.30, slim: 0.92, col: 0x3c9d58 },
  tractor:       { file: 'tractor',          len: 3.75, slim: 0.92, col: 0xe6b422 },
};

const _VEH_CITY_POOL = [
  'sedan', 'sedan', 'sedan', 'sedan_sports', 'sedan_sports', 'hatch', 'hatch',
  'suv', 'suv', 'suv_luxury', 'taxi', 'taxi', 'van', 'truck', 'delivery',
  'truck_flat', 'delivery_flat', 'ambulance', 'firetruck', 'garbage', 'sport', 'race',
];
const _VEH_RICH_POOL = [
  'sedan_sports', 'sedan_sports', 'suv_luxury', 'suv_luxury', 'sport', 'race',
  'sedan', 'hatch', 'suv', 'taxi', 'delivery',
];
const _VEH_SLUM_POOL = [
  'sedan', 'hatch', 'van', 'truck', 'truck_flat', 'delivery_flat', 'taxi',
  'tractor', 'tractor', 'garbage', 'suv',
];

function pickCarType(x, z) {
  const pool = (typeof inRich === 'function' && inRich(x, z)) ? _VEH_RICH_POOL
    : (typeof inSlum === 'function' && inSlum(x, z)) ? _VEH_SLUM_POOL
    : _VEH_CITY_POOL;
  return pool[Math.floor(Math.random() * pool.length)];
}

function mkGlbCarModel(typeName) {
  if (typeof GLB === 'undefined') return null;
  const key = typeName === 'sport' ? 'race' : typeName;
  const d = GLB.baked.veh[key];
  if (!d || !d.bodyGeo) return null;

  const g = new THREE.Group(), body = new THREE.Group();
  const bm = new THREE.Mesh(d.bodyGeo, GLB.mats.veh);
  bm.userData.role = 'paint'; bm.userData.sharedGeo = true; bm.userData.sharedMat = true;
  body.add(bm); g.add(body);

  const wheels = [];
  for (let i = 0; i < d.wheels.length; i++) {
    const wd = d.wheels[i];
    const pivot = new THREE.Group(), spin = new THREE.Group();
    const wm = new THREE.Mesh(wd.geo, GLB.mats.veh);
    wm.userData.sharedGeo = true; wm.userData.sharedMat = true;
    pivot.position.copy(wd.pos);
    spin.add(wm); pivot.add(spin); g.add(pivot);
    wheels.push({ pivot, spin, front: wd.front });
  }

  const L = d.size.z, W = d.size.x;
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 6).rotateX(-Math.PI / 2).translate(0, 0.05, L / 2 + 3.2), CARBEAM);
  const shad = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.5, L + 0.5).rotateX(-Math.PI / 2).translate(0, 0.045, 0), CARSHADOW);
  beam.userData.noShadow = true; shad.userData.noShadow = true;
  g.add(beam, shad);
  return { g, body, wheels, wr: d.wr, _glb: key, _glbH: d.size.y };
}

// world.js — the polar-night route: three legs, seeded obstacles, no surprises
// that a second run with the same seed would not repeat exactly.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export const LEGS = [
  { name: 'LEG 1 · THE FJORD', rings: 6, spires: 5, parcels: 2, wind: 0.10, note: 'Thread the ice rings over the black water.' },
  { name: 'LEG 2 · AURORA RIDGE', rings: 8, spires: 10, parcels: 2, wind: 0.24, note: 'The ridge spires bite. Watch the crosswind.' },
  { name: 'LEG 3 · FROZEN LAKE', rings: 4, spires: 6, parcels: 1, wind: 0.16, note: 'Four rings, then put her down on the ice.' },
];

// Build one leg's worth of things to fly through, past, or into. Objects sit
// on a z-track ahead of the plane; z shrinks as you fly. Lanes x/y are in
// plane-space: x -1..1 across the fjord, y 0..1 from ice to aurora.
export function buildLeg(legIndex, seed) {
  const leg = LEGS[legIndex];
  const rng = makeRng(seed * 7919 + legIndex * 104729 + 17);
  const objects = [];
  let z = 150;
  let id = 0;
  for (let i = 0; i < leg.rings; i++) {
    objects.push({ kind: 'ring', id: id++, n: i + 1, x: (rng() * 2 - 1) * 0.72, y: 0.22 + rng() * 0.58, z, done: false });
    z += 105 + rng() * 45;
    if (i % 2 === 1 && objects.filter(o => o.kind === 'spire').length < leg.spires) {
      objects.push({ kind: 'spire', id: id++, x: (rng() * 2 - 1) * 0.95, y: 0, h: 0.34 + rng() * 0.34, z: z - 52, done: false });
    }
  }
  for (let i = 0; i < leg.parcels; i++) {
    objects.push({ kind: 'parcel', id: id++, x: (rng() * 2 - 1) * 0.6, y: 0.3 + rng() * 0.45, z: 240 + i * 330 + rng() * 60, done: false });
  }
  while (objects.filter(o => o.kind === 'spire').length < leg.spires) {
    objects.push({ kind: 'spire', id: id++, x: (rng() * 2 - 1) * 1.0, y: 0, h: 0.3 + rng() * 0.4, z: 200 + rng() * (z - 160), done: false });
  }
  objects.sort((a, b) => a.z - b.z);
  return { objects, length: z + 160 };
}

// Stars and pines are scenery, generated once per seed so screenshots and
// replays agree star for star.
export function buildScenery(seed) {
  const rng = makeRng(seed * 31 + 7);
  const stars = Array.from({ length: 190 }, () => ({ x: rng(), y: rng() * 0.52, r: 0.6 + rng() * 1.7, tw: rng() * 6.28 }));
  const pines = Array.from({ length: 46 }, (_, i) => ({ side: i % 2 ? 1 : -1, d: rng(), s: 0.6 + rng() * 0.9 }));
  const peaks = Array.from({ length: 15 }, (_, i) => ({ x: i / 14, h: 0.45 + rng() * 0.55, w: 0.09 + rng() * 0.07 }));
  return { stars, pines, peaks };
}

// map.js — the seeded mountain pass: nine connected regions.
// One job: build the grid the adventurer walks on, and know what is in it.
// The pass is a 3x3 grid of regions. Region 1 (top-left) is the trailhead;
// Region 9 (bottom-right) is the summit, where the quest waits. Corridors
// join neighbouring regions, so every region is reachable from every other.

import { GEAR, HAZARDS } from './quest.js';

export const MAP_W = 66;
export const MAP_H = 27;
export const REGION_W = 22;
export const REGION_H = 9;

/** Region number (1-9) for a map cell. */
export function regionOf(x, y) {
  const col = Math.min(2, Math.floor(x / REGION_W));
  const row = Math.min(2, Math.floor(y / REGION_H));
  return row * 3 + col + 1;
}

/** Top-left cell of a region (1-9). */
export function regionOrigin(region) {
  const col = (region - 1) % 3;
  const row = Math.floor((region - 1) / 3);
  return { x: col * REGION_W, y: row * REGION_H };
}

/** The centre cell of a region (1-9). */
export function regionCentre(region) {
  const o = regionOrigin(region);
  return { x: o.x + Math.floor(REGION_W / 2), y: o.y + Math.floor(REGION_H / 2) };
}

const TERRAIN = {
  wall: '#', // rock — never walkable
  trail: '.', // open ground
  meadow: ',', // open ground, softer
  pines: 'T', // walkable, blocks sight a little
  peaks: '^', // walkable high ground
  river: '~', // walkable ford
};

/**
 * Build a pass for a seed. Returns { grid, start, target, gearAt, creatures,
 * hazards, caches } where grid is an array of strings, one per row.
 * `quest` is the run's quest (from quest.js); `rng` is the seeded stream.
 */
export function buildPass(rng, quest) {
  const grid = [];
  for (let y = 0; y < MAP_H; y++) {
    grid.push(new Array(MAP_W).fill(TERRAIN.wall));
  }
  const set = (x, y, ch) => {
    if (x >= 0 && x < MAP_W && y >= 0 && y < MAP_H) grid[y][x] = ch;
  };
  const get = (x, y) => grid[y][x];

  // Carve each region's interior, then scatter its features.
  for (let region = 1; region <= 9; region++) {
    const o = regionOrigin(region);
    for (let y = o.y + 1; y < o.y + REGION_H - 1; y++) {
      for (let x = o.x + 1; x < o.x + REGION_W - 1; x++) {
        const roll = rng.next();
        if (roll < 0.62) set(x, y, TERRAIN.trail);
        else if (roll < 0.74) set(x, y, TERRAIN.meadow);
        else if (roll < 0.86) set(x, y, TERRAIN.pines);
        else if (roll < 0.94) set(x, y, TERRAIN.peaks);
        else set(x, y, TERRAIN.trail);
      }
    }
    // A river fords two regions, so the map reads as one mountain.
    if (region === 5 || region === 8) {
      const rx = o.x + 4 + rng.int(12);
      for (let y = o.y + 1; y < o.y + REGION_H - 1; y++) {
        if (get(rx, y) !== TERRAIN.wall) set(rx, y, TERRAIN.river);
      }
    }
  }

  // Corridors between neighbouring regions (right and down), each cut
  // through the rock wall at a seeded spot. This is what makes the pass
  // one connected place: a grid of regions joined by passes.
  const corridors = [];
  const carveH = (r1, r2, y) => {
    const o1 = regionOrigin(r1);
    const x0 = o1.x + REGION_W - 1;
    for (let x = x0; x <= x0 + 2; x++) set(x, y, TERRAIN.trail);
    corridors.push({ kind: 'h', x: x0 + 1, y, between: [r1, r2] });
  };
  const carveV = (r1, r2, x) => {
    const o1 = regionOrigin(r1);
    const y0 = o1.y + REGION_H - 1;
    for (let y = y0; y <= y0 + 2; y++) set(x, y, TERRAIN.trail);
    corridors.push({ kind: 'v', x, y: y0 + 1, between: [r1, r2] });
  };
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      const r1 = row * 3 + col + 1;
      const y = row * REGION_H + 1 + rng.int(REGION_H - 2);
      carveH(r1, r1 + 1, y);
    }
  }
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const r1 = row * 3 + col + 1;
      const x = col * REGION_W + 1 + rng.int(REGION_W - 2);
      carveV(r1, r1 + 3, x);
    }
  }

  // Trailhead in Region 1, quest target in Region 9 (the summit).
  const start = { x: regionOrigin(1).x + 3, y: regionOrigin(1).y + 4 };
  set(start.x, start.y, 'H');
  const summit = regionCentre(9);
  set(summit.x, summit.y, quest.info.targetGlyph);
  const target = { x: summit.x, y: summit.y, glyph: quest.info.targetGlyph };

  // Hazards on the trails. The chasm bars the high corridor into
  // Region 9 (the Rope opens it); the storm, gate and fallen trees
  // guard side trails and caches.
  const hazards = [];
  const placeHazard = (kind, x, y) => {
    set(x, y, HAZARDS[kind].glyph);
    hazards.push({ kind, x, y });
  };
  // Chasm: on the corridor between Region 6 and Region 9.
  const c69 = corridors.find((c) => c.between[0] === 6 && c.between[1] === 9);
  if (c69) placeHazard('chasm', c69.x, c69.y);
  // Storm: a drift across Region 5's middle.
  const stormAt = { x: regionOrigin(5).x + 10, y: regionOrigin(5).y + 4 };
  placeHazard('storm', stormAt.x, stormAt.y);
  // Gate: on the corridor between Region 3 and Region 6.
  const c36 = corridors.find((c) => c.between[0] === 3 && c.between[1] === 6);
  if (c36) placeHazard('gate', c36.x, c36.y);
  // Fallen trees: across a trail in Region 7.
  const treesAt = { x: regionOrigin(7).x + 11, y: regionOrigin(7).y + 4 };
  placeHazard('trees', treesAt.x, treesAt.y);

  // Gear, hidden where the clue says it is (see quest.js).
  const gearAt = [];
  const placeGear = (key, region) => {
    const o = regionOrigin(region);
    let x = o.x + 2 + rng.int(REGION_W - 4);
    let y = o.y + 2 + rng.int(REGION_H - 4);
    if (get(x, y) === TERRAIN.wall) { x = o.x + 5; y = o.y + 4; }
    set(x, y, GEAR[key].glyph);
    gearAt.push({ key, x, y });
  };
  for (const [key, region] of Object.entries(quest.gearHomes)) placeGear(key, region);

  // Creatures: ordinary encounters, one per middle region.
  const creatures = [];
  const creatureKinds = ['wolf', 'brigand', 'wraith', 'goat'];
  const creatureRegions = rng.shuffle([2, 3, 4, 5, 6, 7, 8]).slice(0, 4);
  creatureRegions.forEach((region, i) => {
    const o = regionOrigin(region);
    const x = o.x + 3 + rng.int(REGION_W - 6);
    const y = o.y + 2 + rng.int(REGION_H - 4);
    const kind = creatureKinds[i];
    set(x, y, creatureGlyph(kind));
    creatures.push({ kind, x, y, alive: true });
  });

  // Food caches: rations tucked beside the trail.
  const caches = [];
  for (const region of [3, 6, 8]) {
    const o = regionOrigin(region);
    const x = o.x + 2 + rng.int(REGION_W - 4);
    const y = o.y + 2 + rng.int(REGION_H - 4);
    if (get(x, y) === TERRAIN.trail || get(x, y) === TERRAIN.meadow) {
      set(x, y, '%');
      caches.push({ x, y, taken: false });
    }
  }

  return {
    grid: grid.map((row) => row.join('')),
    start,
    target,
    gearAt,
    creatures,
    hazards,
    caches,
    corridors,
  };
}

/** Map glyph for a creature kind. */
export function creatureGlyph(kind) {
  if (kind === 'wolf') return 'w';
  if (kind === 'brigand') return 'b';
  if (kind === 'wraith') return 's';
  return 'g';
}

/**
 * The return journey: the pass CHANGES once the quest is done.
 * Rockfall seals two corridors, a storm rolls into new ground, the
 * river floods, and a fresh gap opens in the rock — a shortcut nobody
 * used on the way up. Returns the list of changed cells so the renderer
 * can mark them, and the lines the log should print.
 */
export function changePass(rng, pass) {
  const changed = [];
  const grid = pass.grid.map((row) => row.split(''));
  const set = (x, y, ch) => {
    grid[y][x] = ch;
    changed.push({ x, y, ch });
  };

  // Rockfall: seal the corridor between Region 2 and Region 3, and the
  // one between Region 7 and Region 8. The way back is not the way up.
  for (const c of pass.corridors) {
    const [a, b] = c.between;
    if ((a === 2 && b === 3) || (a === 7 && b === 8)) {
      set(c.x, c.y, '#');
      if (c.kind === 'h') { set(c.x - 1, c.y, '#'); set(c.x + 1, c.y, '#'); }
      else { set(c.x, c.y - 1, '#'); set(c.x, c.y + 1, '#'); }
    }
  }
  // A fresh gap opens in the rock between Region 4 and Region 5:
  // a shortcut for the way down.
  const o4 = regionOrigin(4);
  const gapY = o4.y + 2 + rng.int(5);
  for (let x = o4.x + REGION_W - 1; x <= o4.x + REGION_W + 1; x++) set(x, gapY, '.');
  // A storm rolls into Region 6 and the river in Region 8 floods wider.
  const o6 = regionOrigin(6);
  set(o6.x + 6, o6.y + 3, '*');
  set(o6.x + 7, o6.y + 3, '*');
  const o8 = regionOrigin(8);
  for (let y = o8.y + 1; y < o8.y + REGION_H - 1; y++) set(o8.x + 9, y, '~');

  pass.grid = grid.map((row) => row.join(''));
  return {
    changed,
    lines: [
      'THE PASS HAS CHANGED!',
      'Rockfall seals the high trail (Regions 2-3, 7-8).',
      'A fresh gap opens in the rock, Region 4-5 — a shortcut down.',
      'Storm rolls into Region 6; the river in Region 8 floods.',
    ],
  };
}

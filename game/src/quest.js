// quest.js — the seed's one quest, its true clue and its false rumour.
// One job: decide WHAT the run is about and WHAT the player is told.
// Each seed sets exactly one quest: recover a relic, break a curse, or
// drive out a beast. The guide's clue is always true; the rumour is
// hearsay and always points somewhere wrong.

export const QUEST_TYPES = ['relic', 'curse', 'beast'];

export const QUEST_INFO = {
  relic: {
    name: 'Recover the Relic',
    short: 'RELIC',
    targetGlyph: 'R',
    targetName: 'the Sunken Relic',
    targetVerb: 'Take',
    doneLine: 'You lift the Sunken Relic from its cairn. It is warm as a coal.',
    winLine: 'the relic safe in your pack',
  },
  curse: {
    name: 'Break the Curse',
    short: 'CURSE',
    targetGlyph: 'S',
    targetName: 'the Shrine of the Pale Saint',
    targetVerb: 'Break',
    doneLine: 'You speak the unbinding words. The shrine bell rings once, clear.',
    winLine: 'the curse broken and the bell rung',
  },
  beast: {
    name: 'Drive Out the Beast',
    short: 'BEAST',
    targetGlyph: 'B',
    targetName: 'the Grey Beast',
    targetVerb: 'Drive out',
    doneLine: 'The Grey Beast limps away down the far slope, and does not return.',
    winLine: 'the Grey Beast driven from the pass',
  },
};

/** Gear in the pass. Each piece opens one kind of danger. */
export const GEAR = {
  rope: { glyph: 'r', name: 'Rope', opens: 'chasm', note: 'crosses the chasm' },
  cloak: { glyph: 'c', name: 'Cloak', opens: 'storm', note: 'shelters you in the storm' },
  key: { glyph: 'k', name: 'Iron Key', opens: 'gate', note: 'opens the locked gate' },
  axe: { glyph: 'a', name: 'Axe', opens: 'trees', note: 'clears the fallen trees' },
};

/** Hazards that block a tile until the matching gear is carried. */
export const HAZARDS = {
  chasm: { glyph: '=', name: 'chasm', gear: 'rope', blockLine: 'The chasm yawns below. You need a Rope to cross.' },
  storm: { glyph: '*', name: 'blizzard', gear: 'cloak', blockLine: 'The blizzard blinds you. You need a Cloak to pass.' },
  gate: { glyph: 'D', name: 'locked gate', gear: 'key', blockLine: 'The iron gate is locked fast. You need an Iron Key.' },
  trees: { glyph: 'X', name: 'fallen trees', gear: 'axe', blockLine: 'Fallen pines block the trail. You need an Axe to clear them.' },
};

/**
 * Build the quest for a run. `rng` is the run's seeded stream.
 * Returns the quest type, the true clue, a false rumour, and where each
 * piece of gear is hidden (region numbers, fixed by design so the clue
 * can name them honestly).
 */
export function makeQuest(rng) {
  const type = rng.pick(QUEST_TYPES);
  const info = QUEST_INFO[type];

  // Gear hides in fixed regions so the clue always tells the truth:
  // Rope in the old hut (Region 2), Cloak at the shepherd's cairn
  // (Region 4), Iron Key in the toll-house (Region 6), Axe at the
  // woodcutters' camp (Region 7).
  const gearHomes = { rope: 2, cloak: 4, key: 6, axe: 7 };

  const clue = clueFor(type);
  const rumour = rumourFor(rng, type);

  return { type, info, clue, rumour, gearHomes };
}

function clueFor(type) {
  if (type === 'relic') {
    return 'GUIDE (true): "The Sunken Relic waits in a cairn past the chasm, Region 9. The Rope hangs in the old hut, Region 2 — take it first."';
  }
  if (type === 'curse') {
    return 'GUIDE (true): "The shrine stands in Region 9. A blizzard guards the high trail — the Cloak waits at the shepherd\'s cairn, Region 4."';
  }
  return 'GUIDE (true): "The Grey Beast dens in Region 9. The trail there is barred by fallen pines — the Axe is at the woodcutters\' camp, Region 7."';
}

function rumourFor(rng, type) {
  const wrong = rng.shuffle([3, 5, 8]).slice(0, 1)[0];
  const lines = {
    relic: `RUMOUR (hearsay): "Some say the relic lies in the caves of Region ${wrong}." The guide shakes her head.`,
    curse: `RUMOUR (hearsay): "A pedlar swears the curse lifts if you sing at the tarn in Region ${wrong}." The guide shakes her head.`,
    beast: `RUMOUR (hearsay): "A goatherd claims the beast fears loud bells, Region ${wrong}." The guide shakes her head.`,
  };
  return lines[type];
}

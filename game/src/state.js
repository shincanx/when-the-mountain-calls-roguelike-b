// state.js — the run itself: what the adventurer carries, where they
// stand, and whether the run is won, lost, or still going.
// One job: hold the whole run in one object and move it one turn at a time.

import { buildPass, changePass, regionOf } from './map.js';
import { makeQuest, GEAR, HAZARDS } from './quest.js';
import { makeRng } from './random.js';
import { CREATURES, resolveChoice } from './encounter.js';

/** A fresh run from a seed. */
export function newRun(seed) {
  const rng = makeRng(seed);
  const quest = makeQuest(rng);
  const pass = buildPass(rng, quest);
  return {
    seed: String(seed),
    rng,
    quest,
    pass,
    player: { x: pass.start.x, y: pass.start.y },
    cameFrom: { x: pass.start.x, y: pass.start.y },
    hp: 20,
    maxHp: 20,
    food: 5,
    turns: 0,
    gear: new Set(),
    visited: new Set([1]),
    log: [
      'You stand at the trailhead, Region 1. The mountain calls.',
      quest.clue,
      quest.rumour,
    ],
    mode: 'play', // 'play' | 'encounter' | 'over'
    encounter: null, // { kind, x, y } while an encounter is open
    questDone: false,
    returning: false,
    passChanged: false,
    changedCells: new Set(), // "x,y" of tiles the return journey changed
    outcome: null, // { won, title, cause, lines } when the run ends
  };
}

/** Human list of carried gear, or 'none yet'. */
export function gearList(state) {
  if (state.gear.size === 0) return 'none yet';
  return [...state.gear].map((g) => GEAR[g].name).join(', ');
}

function say(state, line) {
  state.log.push(line);
  if (state.log.length > 7) state.log.shift();
}

/** The tile character at a map cell (after pass changes). */
export function tileAt(state, x, y) {
  return state.pass.grid[y][x];
}

function creatureAt(state, x, y) {
  return state.pass.creatures.find((c) => c.alive && c.x === x && c.y === y) || null;
}

function gearPickupAt(state, x, y) {
  return state.pass.gearAt.find((g) => !state.gear.has(g.key) && g.x === x && g.y === y) || null;
}

function cacheAt(state, x, y) {
  return state.pass.caches.find((c) => !c.taken && c.x === x && c.y === y) || null;
}

function hazardKindAt(state, x, y) {
  const ch = tileAt(state, x, y);
  for (const [kind, h] of Object.entries(HAZARDS)) {
    if (h.glyph === ch) return kind;
  }
  return null;
}

/**
 * Try to step the adventurer by (dx, dy). One keyboard turn.
 * Handles walls, hazards (gear-gated), gear pickups, food caches,
 * creatures (opens an encounter), the quest target, and the trailhead
 * return that ends a finished run in victory.
 */
export function step(state, dx, dy) {
  if (state.mode !== 'play') return;
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  if (nx < 0 || nx >= state.pass.grid[0].length || ny < 0 || ny >= state.pass.grid.length) return;
  const ch = tileAt(state, nx, ny);

  if (ch === '#') {
    say(state, 'Rock. No way through.');
    return;
  }

  const hazard = hazardKindAt(state, nx, ny);
  if (hazard) {
    const need = HAZARDS[hazard].gear;
    if (!state.gear.has(need)) {
      say(state, HAZARDS[hazard].blockLine);
      return;
    }
    say(state, `Your ${GEAR[need].name} carries you past the ${HAZARDS[hazard].name}.`);
  }

  const creature = creatureAt(state, nx, ny);
  if (creature) {
    state.cameFrom = { x: state.player.x, y: state.player.y };
    state.encounter = { kind: creature.kind, x: nx, y: ny };
    state.mode = 'encounter';
    say(state, CREATURES[creature.kind].intro);
    return;
  }

  state.cameFrom = { x: state.player.x, y: state.player.y };
  state.player.x = nx;
  state.player.y = ny;
  state.turns += 1;
  state.visited.add(regionOf(nx, ny));

  const pickup = gearPickupAt(state, nx, ny);
  if (pickup) {
    state.gear.add(pickup.key);
    say(state, `You find the ${GEAR[pickup.key].name}! It ${GEAR[pickup.key].note}.`);
  }
  const cache = cacheAt(state, nx, ny);
  if (cache) {
    cache.taken = true;
    state.food += 2;
    say(state, 'A trail cache: +2 rations.');
  }

  // The quest target, Region 9.
  if (nx === state.pass.target.x && ny === state.pass.target.y && !state.questDone) {
    completeQuest(state);
    return;
  }

  // Home again, quest done: the run is won.
  if (state.questDone && nx === state.pass.start.x && ny === state.pass.start.y) {
    endRun(state, true, 'You come down out of the pass, ' + state.quest.info.winLine + '.');
  }
}

/** The adventurer reaches the quest target: the quest is done, and the pass changes for the way home. */
function completeQuest(state) {
  state.questDone = true;
  state.returning = true;
  say(state, state.quest.info.doneLine);
  const change = changePass(state.rng, state.pass);
  state.passChanged = true;
  for (const c of change.changed) state.changedCells.add(`${c.x},${c.y}`);
  for (const line of change.lines) say(state, line);
  say(state, 'Now get home: the trailhead, Region 1, waits below.');
}

/**
 * Answer an open encounter with one of its choices (key '1'..'5').
 * A fight that kills the creature clears it from the map; slipping past
 * or retreating leaves it where it is.
 */
export function answerEncounter(state, key) {
  if (state.mode !== 'encounter' || !state.encounter) return;
  const ids = ['fight', 'sneak', 'cloak', 'food', 'retreat'];
  const idx = Number(key) - 1;
  if (idx < 0 || idx >= ids.length) return;
  const choiceId = ids[idx];

  if (choiceId === 'cloak' && !state.gear.has('cloak')) {
    say(state, 'You have no Cloak — that choice is closed to you.');
    return;
  }
  if (choiceId === 'food' && state.food <= 0) {
    say(state, 'No rations left to offer.');
    return;
  }

  const result = resolveChoice(state, state.rng, choiceId);
  for (const line of result.log) say(state, line);

  if (state.hp <= 0) {
    endRun(state, false, `Slain by ${CREATURES[state.encounter.kind].name}.`);
    return;
  }
  if (result.ended) {
    const enc = state.encounter;
    // A fight won clears the creature; slipping past or retreating leaves it.
    if (choiceId === 'fight' && !result.fled) {
      const creature = state.pass.creatures.find((c) => c.x === enc.x && c.y === enc.y);
      if (creature) creature.alive = false;
      state.player.x = enc.x;
      state.player.y = enc.y;
      state.visited.add(regionOf(enc.x, enc.y));
    }
    state.encounter = null;
    state.mode = 'play';
  }
}

/** End the run and report its outcome. Death ends the run; so does coming home. */
export function endRun(state, won, cause) {
  state.mode = 'over';
  state.outcome = {
    won,
    title: won ? 'THE MOUNTAIN LETS YOU GO' : 'THE MOUNTAIN KEEPS YOU',
    cause,
    lines: [
      `Quest: ${state.quest.info.name} — ${state.questDone ? 'DONE' : 'unfinished'}`,
      `Turns: ${state.turns}   Regions visited: ${[...state.visited].sort((a, b) => a - b).join(', ')}`,
      `Gear carried: ${gearList(state)}   Rations left: ${state.food}`,
      `Seed: ${state.seed}`,
    ],
  };
}

/** Restart the same seed, or a fresh one. */
export function restart(state, sameSeed) {
  const seed = sameSeed ? state.seed : String(Math.floor(Math.random() * 900000) + 100000);
  return newRun(seed);
}

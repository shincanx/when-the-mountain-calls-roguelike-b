// shots.js — staged states for the screenshots.
// One job: build the exact states the screenshots show, using the same
// state and render code the live game uses — so every screenshot is a
// real render of the game's own code, never a mock-up.
//   ?shot=1  cover: mid-climb, full HUD, quest + clue + gear visible
//   ?shot=2  an ordinary encounter (wolf) with its five real choices
//   ?shot=3  the return journey: quest done, the pass changed
//   ?shot=4  the run's end: victory, with the outcome reported
// A fixed seed (7) keeps every shot reproducible.

import { newRun, step, answerEncounter } from './state.js';
import { regionCentre } from './map.js';

const SHOT_SEED = '7';

/** Walk the player along a list of [dx, dy] steps, retreating from any encounter. */
function walk(state, steps) {
  for (const [dx, dy] of steps) {
    if (state.mode === 'encounter') answerEncounter(state, '5');
    if (state.mode !== 'play') break;
    step(state, dx, dy);
  }
  if (state.mode === 'encounter') answerEncounter(state, '5');
  return state;
}

/** Steps from the trailhead toward the middle of the pass. */
function climbTowardMiddle(state) {
  // East across Region 1, down into Region 4, east toward Region 5.
  const east = Array.from({ length: 14 }, () => [1, 0]);
  const south = Array.from({ length: 6 }, () => [0, 1]);
  return walk(state, [...east, ...south, ...east.slice(0, 4)]);
}

/** Drop the dull bump-into-rock lines from a staged shot's log. */
function cleanLog(state) {
  state.log = state.log.filter((l) => !l.startsWith('Rock.'));
  if (state.log.length > 5) state.log = state.log.slice(-5);
}

/** Shot 1 — the cover: mid-climb with gear found and the quest clear. */
export function shotStart() {
  const state = newRun(SHOT_SEED);
  climbTowardMiddle(state);
  // Hand the player the Rope and Cloak, as a climber halfway up would have.
  state.gear.add('rope');
  state.gear.add('cloak');
  cleanLog(state);
  state.log.push('You found the Rope in the old hut (Region 2).');
  state.log.push('You found the Cloak at the shepherd\'s cairn (Region 4).');
  return state;
}

/** Shot 2 — an ordinary wolf encounter, open, with its five choices. */
export function shotEncounter() {
  const state = newRun(SHOT_SEED);
  climbTowardMiddle(state);
  state.gear.add('cloak');
  // Put a wolf right in front of the player and step into it.
  const wolf = state.pass.creatures.find((c) => c.kind === 'wolf' && c.alive);
  if (wolf) {
    state.mode = 'play';
    state.encounter = null;
    state.player.x = wolf.x - 1;
    state.player.y = wolf.y;
    state.cameFrom = { x: wolf.x - 1, y: wolf.y };
    step(state, 1, 0);
  }
  cleanLog(state);
  return state;
}

/** Shot 3 — the return journey: quest done, the pass changed. */
export function shotReturn() {
  const state = newRun(SHOT_SEED);
  state.gear.add('rope');
  state.gear.add('cloak');
  state.gear.add('axe');
  // Stand on the summit target and complete the quest by hand.
  state.player.x = state.pass.target.x;
  state.player.y = state.pass.target.y;
  state.cameFrom = { x: state.pass.target.x - 1, y: state.pass.target.y };
  // Complete the quest the same way a step onto the target would.
  step(state, 0, 0);
  // Walk a few steps home, through the changed pass.
  walk(state, [[-1, 0], [-1, 0], [0, 1], [-1, 0], [0, 1]]);
  cleanLog(state);
  return state;
}

/** Shot 4 — the run's end: victory at the trailhead, outcome reported. */
export function shotEnd() {
  const state = shotReturn();
  // Bring the player home to the trailhead to end the run in victory.
  if (state.mode === 'encounter') answerEncounter(state, '5');
  state.player.x = state.pass.start.x + 1;
  state.player.y = state.pass.start.y;
  state.cameFrom = { x: state.pass.start.x + 1, y: state.pass.start.y };
  step(state, -1, 0);
  return state;
}

/** Pick a staged state by the ?shot= query value, or null for live play. */
export function shotState(params) {
  const shot = params.get('shot');
  if (shot === '1') return shotStart();
  if (shot === '2') return shotEncounter();
  if (shot === '3') return shotReturn();
  if (shot === '4') return shotEnd();
  return null;
}

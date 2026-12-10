// main.js — boot the game.
// One job: read the seed (and the ?shot= staging mode) from the URL,
// start a run, render it, and hand the keyboard to input.js.
// No network, no storage: the whole game is these files.

import { newRun } from './state.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { shotState } from './shots.js';

const params = new URLSearchParams(window.location.search);

/** The seed: ?seed= from the URL, or a fresh random one. */
function seedFromUrl() {
  const seed = params.get('seed');
  if (seed && /^[A-Za-z0-9_-]{1,24}$/.test(seed)) return seed;
  return String(Math.floor(Math.random() * 900000) + 100000);
}

let state = shotState(params) || newRun(seedFromUrl());

bindInput(
  () => state,
  (next) => { state = next; },
);
render(state);

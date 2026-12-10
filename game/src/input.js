// input.js — keyboard turns.
// One job: turn key presses into game actions. One key, one turn.
// Arrows / WASD / HJKL move; 1-5 answer an encounter; R/N restart.

import { step, answerEncounter, restart } from './state.js';
import { render } from './render.js';

const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  K: [0, -1], J: [0, 1], H: [-1, 0], L: [1, 0],
};

/**
 * Wire the keyboard to a run. `getState`/`setState` let the handler
 * always see the current run (restarts swap it). Returns nothing.
 */
export function bindInput(getState, setState) {
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const state = getState();
    const key = event.key;

    if (key === 'r' || key === 'R') {
      setState(restart(state, true));
      render(getState());
      event.preventDefault();
      return;
    }
    if (key === 'n' || key === 'N') {
      setState(restart(state, false));
      render(getState());
      event.preventDefault();
      return;
    }

    if (state.mode === 'encounter') {
      if (key >= '1' && key <= '5') {
        answerEncounter(state, key);
        render(state);
        event.preventDefault();
      }
      return;
    }

    if (state.mode === 'over') return;

    const move = MOVES[key];
    if (move) {
      step(state, move[0], move[1]);
      render(state);
      event.preventDefault();
    }
  });
}

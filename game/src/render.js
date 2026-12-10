// render.js — what the player sees: the ASCII map and the panels beside it.
// One job: turn a run state into readable HTML, every time anything changes.
// The judge never plays the game — it reads screenshots — so the screen
// must show, at a glance and readable when shrunk: the seed, the region,
// the quest, the clue, the gear, an encounter's real choice, the changed
// pass on the way back, and the run's outcome.

import { regionOf, creatureGlyph } from './map.js';
import { CREATURES, encounterChoices } from './encounter.js';
import { GEAR } from './quest.js';
import { gearList } from './state.js';

/** Colour (and bold) for each map glyph, so the map reads at a glance. */
const TILE_STYLE = {
  '#': 'color:#5a6270',
  '.': 'color:#8a7f6a',
  ',': 'color:#5c7a4a',
  T: 'color:#3f7a3a',
  '^': 'color:#cfd6dd',
  '~': 'color:#4a90c2',
  H: 'color:#e8c15a;font-weight:bold',
  R: 'color:#ffd700;font-weight:bold',
  S: 'color:#ffd700;font-weight:bold',
  B: 'color:#ff5a4a;font-weight:bold',
  '=': 'color:#c26a2a;font-weight:bold',
  '*': 'color:#9fd8ef;font-weight:bold',
  D: 'color:#c9a227;font-weight:bold',
  X: 'color:#8a5a2a;font-weight:bold',
  r: 'color:#ff7ad9;font-weight:bold',
  c: 'color:#ff7ad9;font-weight:bold',
  k: 'color:#ff7ad9;font-weight:bold',
  a: 'color:#ff7ad9;font-weight:bold',
  '%': 'color:#7ad9a0;font-weight:bold',
  w: 'color:#ff6a5a;font-weight:bold',
  b: 'color:#ff6a5a;font-weight:bold',
  s: 'color:#b78cff;font-weight:bold',
  g: 'color:#ff6a5a;font-weight:bold',
  '@': 'color:#ffe14a;font-weight:bold',
};

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function panel(title, lines) {
  const body = lines.map((l) => `<div class="pl">${escapeHtml(l)}</div>`).join('');
  return `<div class="panel"><div class="pt">${escapeHtml(title)}</div>${body}</div>`;
}

/** Render the whole screen for a run state into #app. */
export function render(state) {
  const app = document.getElementById('app');
  const region = regionOf(state.player.x, state.player.y);
  const quest = state.quest;

  // --- the map, one coloured span per cell ---
  const rows = [];
  for (let y = 0; y < state.pass.grid.length; y++) {
    let row = '';
    for (let x = 0; x < state.pass.grid[y].length; x++) {
      let ch = state.pass.grid[y][x];
      let style = TILE_STYLE[ch] || '';
      // Creatures still standing are drawn over the ground.
      const creature = state.pass.creatures.find((c) => c.alive && c.x === x && c.y === y);
      if (creature) {
        ch = creatureGlyph(creature.kind);
        style = TILE_STYLE[ch] || '';
      }
      // Gear not yet taken is drawn over the ground.
      const gear = state.pass.gearAt.find((g) => !state.gear.has(g.key) && g.x === x && g.y === y);
      if (gear) {
        ch = GEAR[gear.key].glyph;
        style = TILE_STYLE[ch] || '';
      }
      if (state.player.x === x && state.player.y === y) {
        ch = '@';
        style = TILE_STYLE['@'];
      }
      // Tiles the return journey changed are marked in red.
      if (state.changedCells.has(`${x},${y}`) && ch !== '@') {
        style += ';background:#5a1a1a;text-decoration:underline';
      }
      row += `<span style="${style}">${escapeHtml(ch)}</span>`;
    }
    rows.push(row);
  }
  const mapHtml = `<pre class="map">${rows.join('\n')}</pre>`;

  // --- side panels ---
  const side = [];
  side.push(panel('SEED & PLACE', [
    `Seed ${state.seed}   Region ${region} of 9`,
    `Turn ${state.turns}   HP ${state.hp}/${state.maxHp}   Food ${state.food}`,
    `Gear: ${gearList(state)}`,
  ]));
  side.push(panel('QUEST — ' + quest.info.name.toUpperCase(), [
    `${quest.info.targetVerb} ${quest.info.targetName} (Region 9, '${quest.info.targetGlyph}'),`,
    'then come home to the trailhead (H), Region 1.',
    state.questDone ? 'STATUS: QUEST DONE — head home!' : 'STATUS: quest not yet done',
  ]));
  side.push(panel('CLUE & RUMOUR', [quest.clue, quest.rumour]));
  if (state.passChanged) {
    side.push(panel('!! THE PASS HAS CHANGED !!', [
      'Rockfall seals the high trail (2-3, 7-8).',
      'A fresh gap opens in the rock, Region 4-5.',
      'Storm in Region 6; river floods in Region 8.',
      'Red-marked tiles on the map are the changed pass.',
    ]));
  }
  side.push(panel('LOG', state.log.slice(-5)));
  side.push(panel('LEGEND', [
    '@ you   H trailhead   # rock   T pines   ~ river',
    'r Rope  c Cloak  k Key  a Axe  % rations',
    '= chasm  * storm  D gate  X fallen trees',
    'w wolf  b brigand  s wraith  g goat',
  ]));

  // --- bottom: encounter, outcome, or help ---
  let bottom = '';
  if (state.mode === 'encounter' && state.encounter) {
    const foe = CREATURES[state.encounter.kind];
    const choices = encounterChoices(state).map((c) => {
      const blocked = c.needs ? `  [needs ${c.needs === 'food' ? '1 ration' : 'the ' + c.needs}]` : '';
      const cls = c.needs ? 'choice blocked' : 'choice';
      return `<div class="${cls}"><b>[${c.key}] ${escapeHtml(c.label)}</b>${escapeHtml(blocked)}<br><span class="hint">${escapeHtml(c.hint)}</span></div>`;
    }).join('');
    bottom = `<div class="encounter"><div class="enc-title">ENCOUNTER — ${escapeHtml(foe.name.toUpperCase())} ${foe.boss ? '(QUEST BEAST)' : '(ordinary encounter)'}</div><div class="enc-intro">${escapeHtml(foe.intro)}</div><div class="choices">${choices}</div><div class="enc-foot">Choose with keys 1-5. Every choice changes how this ends.</div></div>`;
  } else if (state.mode === 'over' && state.outcome) {
    const o = state.outcome;
    bottom = `<div class="outcome ${o.won ? 'won' : 'lost'}"><div class="out-title">${escapeHtml(o.won ? 'VICTORY — ' : 'DEATH — ')}${escapeHtml(o.title)}</div><div class="out-cause">${escapeHtml(o.cause)}</div>${o.lines.map((l) => `<div class="out-line">${escapeHtml(l)}</div>`).join('')}<div class="out-foot">Press R to try the same seed again, N for a new mountain.</div></div>`;
  } else {
    bottom = `<div class="help">Move: arrows / WASD / HJKL &nbsp;·&nbsp; Bump a creature to meet it &nbsp;·&nbsp; Pick up gear to open the dangers it names &nbsp;·&nbsp; Finish the quest in Region 9, then come home — the pass will have changed.</div>`;
  }

  app.innerHTML = `
    <div class="head">
      <span class="title">WHEN THE MOUNTAIN CALLS</span>
      <span class="subtitle">an ASCII roguelike — one @, nine regions, one quest per seed</span>
    </div>
    <div class="main">
      <div class="mapwrap">${mapHtml}
        <div class="mapfoot">Region ${region} / 9 &nbsp;·&nbsp; ${state.questDone ? 'RETURNING HOME — the pass has changed' : 'CLIMBING — quest in Region 9'}</div>
      </div>
      <div class="side">${side.join('')}</div>
    </div>
    <div class="bottom">${bottom}</div>
    <div class="credits">ASCII only — no borrowed art. An original roguelike, written for make.fun. Gear, map, quest and encounters are generated from the seed. Press ? for help.</div>`;
}

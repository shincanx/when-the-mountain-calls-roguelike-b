// encounter.js — ordinary encounters with a real tactical choice.
// One job: when the adventurer bumps a creature, offer choices whose
// outcomes genuinely differ, and resolve them.
// This is the game's first-place measure: an ordinary encounter (not a
// boss, not a set piece) must offer a real tactical choice that changes
// how it ends. Every option below is a different trade: health, food,
// gear, time, or risk.

export const CREATURES = {
  wolf: {
    name: 'a grey Wolf',
    glyph: 'w',
    hp: 6,
    atkMin: 1,
    atkMax: 3,
    sneak: 0.55,
    intro: 'A grey Wolf steps onto the trail, hackles up. It has not eaten today.',
  },
  brigand: {
    name: 'a mountain Brigand',
    glyph: 'b',
    hp: 9,
    atkMin: 2,
    atkMax: 4,
    sneak: 0.4,
    intro: 'A Brigand blocks the trail, knife out. "Toll," he says. "Or trouble."',
  },
  wraith: {
    name: 'a Snow Wraith',
    glyph: 's',
    hp: 5,
    atkMin: 1,
    atkMax: 4,
    sneak: 0.5,
    intro: 'A Snow Wraith uncoils from the drift — cold that walks like a person.',
  },
  goat: {
    name: 'a wild Goat',
    glyph: 'g',
    hp: 4,
    atkMin: 1,
    atkMax: 2,
    sneak: 0.7,
    intro: 'A wild Goat lowers its horns and stamps. It guards this stretch of trail.',
  },
  beast: {
    name: 'the Grey Beast',
    glyph: 'B',
    hp: 14,
    atkMin: 3,
    atkMax: 5,
    sneak: 0.3,
    intro: 'THE GREY BEAST rises from its den — the mountain\'s own anger, all teeth.',
    boss: true,
  },
};

/**
 * The five choices of an ordinary encounter. Each entry says what the
 * choice costs, what it needs, and what it risks — the player reads the
 * trade before they pick.
 *   key: the keyboard key, label: shown text, needs: gear/food required
 *   (null = always available), hint: the trade, in plain words.
 */
export function encounterChoices(state) {
  const has = (gear) => state.gear.has(gear);
  return [
    {
      key: '1', id: 'fight', label: 'Fight with your knife',
      needs: null,
      hint: 'Risky: you deal 2-4, it deals back. Win and the trail is yours.',
    },
    {
      key: '2', id: 'sneak', label: 'Sneak past it',
      needs: null,
      hint: 'Free if it works — but if it spots you, it strikes first (lose 3 HP).',
    },
    {
      key: '3', id: 'cloak', label: 'Slip past under your Cloak',
      needs: has('cloak') ? null : 'cloak',
      hint: 'Safe and silent — but only if you carry the Cloak.',
    },
    {
      key: '4', id: 'food', label: 'Offer food (1 ration)',
      needs: state.food > 0 ? null : 'food',
      hint: 'Costs 1 ration. It eats, and lets you pass in peace.',
    },
    {
      key: '5', id: 'retreat', label: 'Retreat a step',
      needs: null,
      hint: 'Costs a turn. It stays — the choice waits for you.',
    },
  ];
}

/**
 * Resolve one choice. Mutates the run state (hp, food, turns, log, the
 * creature's life) and returns what happened: { ended, fled, log }.
 * `rng` is the run's seeded stream, so the same seed replays the same luck.
 */
export function resolveChoice(state, rng, choiceId) {
  const enc = state.encounter;
  const foe = CREATURES[enc.kind];
  const log = [];
  let ended = false; // the encounter is over
  let fled = false; // the player slipped past without a fight

  if (choiceId === 'fight') {
    let foeHp = foe.hp;
    let rounds = 0;
    while (foeHp > 0 && state.hp > 0 && rounds < 8) {
      rounds++;
      const hit = rng.range(2, 4);
      foeHp -= hit;
      log.push(`Round ${rounds}: you strike for ${hit}.`);
      if (foeHp <= 0) break;
      const hurt = rng.range(foe.atkMin, foe.atkMax);
      state.hp -= hurt;
      log.push(`Round ${rounds}: ${foe.name} bites back for ${hurt} HP.`);
    }
    if (state.hp <= 0) {
      state.hp = 0;
      log.push(`${foe.name} brings you down.`);
      ended = true;
    } else if (foeHp <= 0) {
      log.push(`You drive ${foe.name} off! The trail is yours.`);
      if (rng.chance(0.5)) {
        state.food += 1;
        log.push('You find a dropped ration (+1 food).');
      }
      ended = true;
    } else {
      log.push(`Both of you bleed and back away — it still blocks the trail.`);
    }
  } else if (choiceId === 'sneak') {
    if (rng.next() < foe.sneak) {
      log.push(`You move like snowfall. ${foe.name} never sees you.`);
      ended = true;
      fled = true;
    } else {
      state.hp -= 3;
      log.push(`It spots you! ${foe.name} strikes first — you lose 3 HP.`);
      if (state.hp <= 0) {
        state.hp = 0;
        log.push(`${foe.name} brings you down.`);
        ended = true;
      }
    }
  } else if (choiceId === 'cloak') {
    log.push('Under the Cloak you are only wind and shadow. It never sees you.');
    ended = true;
    fled = true;
  } else if (choiceId === 'food') {
    state.food -= 1;
    log.push(`You set down a ration. ${foe.name} eats, and lets you pass in peace.`);
    ended = true;
    fled = true;
  } else if (choiceId === 'retreat') {
    state.player.x = state.cameFrom.x;
    state.player.y = state.cameFrom.y;
    log.push('You step back. It stays — the choice waits for you.');
    ended = true;
    fled = true;
  }

  state.turns += 1;
  return { ended, fled, log };
}

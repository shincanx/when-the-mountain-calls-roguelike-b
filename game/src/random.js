// random.js — seeded randomness for the mountain pass.
// One job: turn a seed (number or string) into a deterministic stream of
// numbers, so the same seed always builds the same pass, quest and rolls.

/** FNV-1a hash of a string into an unsigned 32-bit integer. */
export function hashSeed(value) {
  const text = String(value);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Mulberry32: a small, fast seeded PRNG. Returns a function yielding [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A friendly wrapper around mulberry32 with the helpers the game needs.
 * Every roll the game makes goes through one of these, so a run is fully
 * determined by its seed.
 */
export function makeRng(seed) {
  const next = mulberry32(hashSeed(seed));
  return {
    /** Float in [0, 1). */
    next,
    /** Integer in [0, n). */
    int(n) {
      return Math.floor(next() * n);
    },
    /** Integer in [min, max] inclusive. */
    range(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    /** True with probability p (0..1). */
    chance(p) {
      return next() < p;
    },
    /** One element of arr, uniformly. */
    pick(arr) {
      return arr[Math.floor(next() * arr.length)];
    },
    /** A shuffled copy of arr (Fisher-Yates). */
    shuffle(arr) {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    },
  };
}

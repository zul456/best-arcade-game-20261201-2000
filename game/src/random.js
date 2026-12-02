// A small seeded random number generator: the same seed gives the same game,
// which is what makes the screenshot scenes repeatable. Mulberry32 in spirit —
// a 32-bit state stirred with integer multiplies and xors, normalised to [0, 1).
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** A uniform float in [min, max). */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** A uniform integer in [min, max]. */
export function int(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One element of `items`, uniformly. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

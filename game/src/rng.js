// A tiny seeded RNG (mulberry32) so scripted screenshot scenes and the AI
// autopilot play the same fight every time they run with the same seed.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one of `choices` with weights, using the seeded RNG.
export function weighted(rng, choices) {
  let total = 0;
  for (const [, weight] of choices) total += weight;
  let roll = rng() * total;
  for (const [value, weight] of choices) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return choices[choices.length - 1][0];
}

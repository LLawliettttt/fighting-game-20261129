// Ember Clash — shared constants: arena, timing, fighters and moves.
// One place for every number the rest of the game reads, so a balance tweak
// never means hunting through the fight code.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const ARENA = { left: 70, right: 1210 };
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

// How long each phase of a round lasts, in seconds.
export const PHASE = {
  intro: 1.6,
  fightIntro: 0.7,
  roundEnd: 2.2,
  matchEnd: 999,
};

// A move: reach in pixels from the attacker's front, damage, and its frame
// costs (startup / active / recovery) at 60 frames a second.
export const MOVES = {
  jab: { name: 'Jab', reach: 78, damage: 5, startup: 4, active: 3, recovery: 9, push: 90, hitStop: 4, meter: 8 },
  kick: { name: 'Kick', reach: 112, damage: 8, startup: 8, active: 4, recovery: 15, push: 170, hitStop: 5, meter: 12 },
  airKick: { name: 'Air Kick', reach: 96, damage: 7, startup: 5, active: 5, recovery: 6, push: 140, hitStop: 5, meter: 10 },
  // Kira's Ember Slash: a long katana arc. Bram's Quake Slam: a short, heavy
  // overhead that shakes the stage. Both cost 50 meter.
  special: { name: 'Special', reach: 150, damage: 16, startup: 12, active: 5, recovery: 22, push: 320, hitStop: 8, meter: 0, cost: 50 },
  specialBram: { name: 'Quake Slam', reach: 100, damage: 20, startup: 15, active: 5, recovery: 26, push: 380, hitStop: 9, meter: 0, cost: 50 },
};

export const FIGHTERS = [
  {
    id: 'kira',
    name: 'KIRA',
    title: 'Crimson Ronin',
    color: '#e8443a',
    dark: '#8f1d18',
    accent: '#ffb347',
    skin: '#f2c89b',
    cloth: '#c62f27',
    height: 168,
    width: 56,
    speed: 300,
    jump: 780,
    weapon: 'katana',
  },
  {
    id: 'bram',
    name: 'BRAM',
    title: 'Azure Brawler',
    color: '#2f7fe0',
    dark: '#173f7d',
    accent: '#7dd7ff',
    skin: '#8a5a34',
    cloth: '#2456a8',
    height: 158,
    width: 74,
    speed: 250,
    jump: 700,
    weapon: 'fists',
  },
];

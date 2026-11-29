// Screenshot scenes: each one plays the real rules forward from a fixed
// starting state with a scripted input timeline, so the frame is what a real
// fight looks like and the same seed always gives the same frame. Every scene
// shows both fighters and both health bars.
import { STEP, ROUND_TIME } from './config.js';
import { STATE, createFighter } from './fighter.js';
import { createMatch, stepMatch } from './combat.js';
import { scriptedInput } from './input.js';
import { aiInput } from './ai.js';
import { makeRng } from './rng.js';
import { updateFighter } from './fighter.js';
import { spawnSparks, spawnEmberTrail, spawnRing, updateParticles } from './particles.js';

// Run the match forward `frames` steps, with `script(frame)` returning
// [p1Input, p2Input] for that frame. Combat events are turned into their
// particles here, because the live loop's event handler never runs for a
// staged scene — without this, a staged hit would show no sparks.
function play(match, frames, script) {
  for (let frame = 0; frame < frames; frame += 1) {
    const inputs = script(frame);
    stepMatch(match, inputs, updateFighter, STEP);
    updateParticles(match.particles, STEP);
    drainSceneEvents(match);
  }
}

function drainSceneEvents(match) {
  for (const event of match.events) {
    if (event.type === 'hit' && event.box) {
      const hx = event.box.x + event.box.w / 2;
      const hy = event.box.y + event.box.h / 2;
      spawnSparks(match.particles, hx, hy, event.attacker.def.accent, event.move.damage >= 16 ? 26 : 14);
      if (event.move.damage >= 16) spawnRing(match.particles, hx, hy, event.attacker.def.accent);
      if (event.attacker.def.id === 'kira' && event.move.name === 'Special') {
        for (let i = 0; i < 10; i += 1) spawnEmberTrail(match.particles, hx, hy, '#ff7a28');
      }
    } else if (event.type === 'blocked' && event.box) {
      spawnSparks(match.particles, event.box.x + event.box.w / 2, event.box.y + event.box.h / 2, '#7dd7ff', 8, 180);
    }
  }
  match.events.length = 0;
}

// Both fighters walk to the middle, then trade blows. Freeze on a jab
// landing with sparks in the air.
function coverScene() {
  const match = createMatch();
  match.phase = 'fight';
  match.phaseTime = 1;
  match.timer = 42;
  match.fighters[0].hp = 82;
  match.fighters[1].hp = 88;
  match.fighters[0].meter = 40;
  match.fighters[1].meter = 35;
  match.fighters[0].x = 420;
  match.fighters[1].x = 860;
  play(match, 200, (frame) => {
    const p1 = scriptedInput();
    const p2 = scriptedInput();
    if (frame < 55) { p1.right = true; p2.left = true; }
    else if (frame === 58) p1.jab = true;
    else if (frame === 66) p2.kick = true;
    else if (frame === 80) p1.kick = true;
    else if (frame === 96) p2.jab = true;
    else if (frame === 110) p1.jab = true;
    else if (frame === 128) p2.kick = true;
    else if (frame === 150) p1.jab = true;
    return [p1, p2];
  });
  return match;
}

// Kira's Ember Slash mid-swing against Bram's block: the ember arc, the
// block flash and a full meter bar on Kira's side.
function specialScene() {
  const match = createMatch();
  match.phase = 'fight';
  match.phaseTime = 1;
  match.timer = 31;
  match.fighters[0].hp = 74;
  match.fighters[1].hp = 66;
  match.fighters[0].meter = 100;
  match.fighters[1].meter = 60;
  match.fighters[0].x = 500;
  match.fighters[1].x = 660;
  play(match, 40, (frame) => {
    const p1 = scriptedInput();
    const p2 = scriptedInput({ block: true });
    if (frame < 20) p1.right = true;
    else if (frame === 22) p1.special = true;
    return [p1, p2];
  });
  return match;
}

// The KO: Bram starts the round on 14 HP, Kira finishes him with a kick.
// The K.O. banner, the round pip and the loser on the floor.
function koScene() {
  const match = createMatch();
  match.phase = 'fight';
  match.phaseTime = 1;
  match.timer = 18;
  match.fighters[0].hp = 61;
  match.fighters[1].hp = 14;
  match.fighters[0].meter = 85;
  match.fighters[1].meter = 20;
  match.fighters[0].x = 520;
  match.fighters[1].x = 680;
  play(match, 120, (frame) => {
    const p1 = scriptedInput();
    const p2 = scriptedInput();
    if (frame < 25) p1.right = true;
    else if (frame === 28) p1.kick = true;
    else if (frame === 60) p1.jab = true;
    else if (frame === 78) p1.kick = true;
    return [p1, p2];
  });
  return match;
}

// The winner's screen: Kira has taken the match 2–0, Bram is down, the
// WINS banner is up and both health bars are still on screen.
function winnerScene() {
  const match = createMatch();
  match.phase = 'matchEnd';
  match.phaseTime = 1;
  match.round = 2;
  match.timer = 0;
  match.winner = 0;
  match.fighters[0].wins = 2;
  match.fighters[1].wins = 0;
  match.fighters[0].hp = 47;
  match.fighters[1].hp = 0;
  match.fighters[0].meter = 30;
  match.fighters[0].state = STATE.win;
  match.fighters[1].state = STATE.ko;
  match.fighters[0].x = 560;
  match.fighters[1].x = 780;
  match.banner = 'KIRA WINS!';
  match.bannerSub = 'Press Enter for a rematch';
  return match;
}

export const SCENES = { cover: coverScene, special: specialScene, ko: koScene, winner: winnerScene };

// Build a match for a named scene, or null when the name is unknown.
export function buildScene(name) {
  const build = SCENES[name];
  if (!build) return null;
  return build();
}

// Attract mode: the AI plays both fighters on the title screen.
export function attractInput(match, rng) {
  return [
    aiInput(match.fighters[0], match.fighters[1], rng, 0.7),
    aiInput(match.fighters[1], match.fighters[0], rng, 0.7),
  ];
}

export { makeRng };

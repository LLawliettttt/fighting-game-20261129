// Ember Clash — entry point: the game loop, input wiring, event sounds and
// the ?shot= scene hook the screenshots use. A fixed 1/60 s step keeps the
// fight deterministic: same inputs, same fight.
import { VIEW, STEP } from './config.js';
import { createInput, attachInput, readPlayerInput, clearPressed, P1_KEYS, P2_KEYS } from './input.js';
import { createMatch, startMatch, stepMatch } from './combat.js';
import { updateFighter } from './fighter.js';
import { render } from './render.js';
import { createAudio, sfx, tickDrums, unlockAudio } from './audio.js';
import { spawnSparks, spawnEmberTrail, spawnDust, spawnRing, updateParticles } from './particles.js';
import { buildScene, attractInput } from './scenes.js';
import { makeRng } from './rng.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const audio = createAudio();
const input = createInput();
attachInput(input);
const rng = makeRng(20261129);

const match = createMatch();
let sceneName = params.get('shot');
let demoMode = params.get('demo') === '1';

// A screenshot scene replaces the live match with a staged, deterministic one.
if (sceneName) {
  const staged = buildScene(sceneName);
  if (staged) {
    match.phase = staged.phase;
    match.phaseTime = staged.phaseTime;
    match.round = staged.round;
    match.timer = staged.timer;
    match.fighters = staged.fighters;
    match.winner = staged.winner;
    match.banner = staged.banner;
    match.bannerSub = staged.bannerSub;
    match.particles = staged.particles;
  }
}

let last = performance.now();
let accumulator = 0;
let elapsed = 0;
let attractRng = makeRng(7);

function handleEvents() {
  for (const event of match.events) {
    const [a, b] = match.fighters;
    if (event.type === 'hit') {
      const box = event.box;
      const hx = box.x + box.w / 2;
      const hy = box.y + box.h / 2;
      spawnSparks(match.particles, hx, hy, event.attacker.def.accent, event.move.damage >= 16 ? 26 : 14);
      if (event.move.damage >= 16) spawnRing(match.particles, hx, hy, event.attacker.def.accent);
      if (event.attacker.def.id === 'kira' && event.move.name === 'Special') {
        for (let i = 0; i < 10; i += 1) spawnEmberTrail(match.particles, hx, hy, '#ff7a28');
      }
      if (event.move.damage >= 8) sfx.kick(audio);
      else sfx.jab(audio);
    } else if (event.type === 'blocked') {
      const box = event.box;
      spawnSparks(match.particles, box.x + box.w / 2, box.y + box.h / 2, '#7dd7ff', 8, 180);
      sfx.block(audio);
    } else if (event.type === 'jump') {
      spawnDust(match.particles, event.fighter.x, event.fighter.y, 4);
      sfx.jump(audio);
    } else if (event.type === 'land') {
      spawnDust(match.particles, event.fighter.x, event.fighter.y, 5);
    } else if (event.type === 'attack-start') {
      if (event.move === 'special') {
        if (event.fighter.def.id === 'kira') sfx.slash(audio);
        else sfx.slam(audio);
        if (event.fighter.def.id === 'bram') match.shake = Math.max(match.shake, 6);
      }
    } else if (event.type === 'fight-start') {
      sfx.bell(audio);
    } else if (event.type === 'round-end') {
      sfx.ko(audio);
    } else if (event.type === 'match-end') {
      sfx.win(audio);
    }
  }
  match.events.length = 0;
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  elapsed += dt;
  accumulator += dt;

  // Menu keys, read once per rendered frame.
  if (input.pressed.includes('Enter')) {
    unlockAudio(audio);
    if (match.phase === 'title' || match.phase === 'matchEnd') {
      startMatch(match);
    }
  }
  if (input.pressed.includes('KeyR') && match.phase !== 'title') {
    startMatch(match);
  }
  if (input.pressed.includes('KeyM')) {
    audio.muted = !audio.muted;
  }

  // Title screen: the AI fights itself behind the menu.
  if (match.phase === 'title' && demoMode) {
    while (accumulator >= STEP) {
      accumulator -= STEP;
      stepMatch(match, attractInput(match, attractRng), updateFighter, STEP);
      if (match.phase !== 'title') break;
    }
  }

  if (match.phase !== 'title' && !sceneName) {
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const p1 = readPlayerInput(input, P1_KEYS);
      const p2 = readPlayerInput(input, P2_KEYS);
      stepMatch(match, [p1, p2], updateFighter, STEP);
      clearPressed(input);
      updateParticles(match.particles, STEP);
      handleEvents();
    }
  } else if (sceneName) {
    // A staged screenshot scene is already frozen at its frame: render it
    // as-is so the banner and sparks stay exactly where the scene put them.
    handleEvents();
  } else {
    // Title screen without a demo: idle fighters, drifting embers.
    if (Math.random() < 0.06) {
      spawnEmberTrail(match.particles, 200 + Math.random() * 880, 560, '#ff7a28');
    }
    updateParticles(match.particles, dt);
  }

  tickDrums(audio, dt, match.phase === 'fight');
  render(ctx, match, elapsed);
  document.getElementById('status').textContent = statusText(match);
  requestAnimationFrame(frame);
}

function statusText(match) {
  const [a, b] = match.fighters;
  if (match.phase === 'title') return 'Ember Clash. Press Enter to fight.';
  if (match.phase === 'matchEnd') return `${match.fighters[match.winner].def.name} wins the match.`;
  return `Round ${match.round}. ${a.def.name} ${Math.round(a.hp)} health, ${b.def.name} ${Math.round(b.hp)} health, ${Math.ceil(match.timer)} seconds left.`;
}

// The playtest hook: scenes and the screenshot script wait for this.
window.__game = { match, ready: true };
requestAnimationFrame(frame);

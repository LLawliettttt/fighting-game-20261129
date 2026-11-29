// Combat: hit resolution between the two fighters, the round timer, and
// the round / match flow. Pure logic — no drawing here.
import { PHASE, ROUND_TIME, ROUNDS_TO_WIN, STEP, ARENA } from './config.js';
import { STATE, attackHitbox, applyHit, createFighter } from './fighter.js';

export function createMatch() {
  return {
    phase: 'title',
    phaseTime: 0,
    round: 1,
    timer: ROUND_TIME,
    fighters: [createFighter(0, 420), createFighter(1, 860)],
    hitStop: 0,
    slowmo: 0,
    shake: 0,
    banner: '',
    bannerSub: '',
    winner: -1,
    roundWinner: -1,
    particles: [],
    events: [],
    frame: 0,
  };
}

export function startMatch(match) {
  match.phase = 'intro';
  match.phaseTime = 0;
  match.round = 1;
  match.timer = ROUND_TIME;
  match.winner = -1;
  match.fighters[0].wins = 0;
  match.fighters[1].wins = 0;
  resetRoundPositions(match);
  match.banner = 'ROUND 1';
  match.bannerSub = 'Best of 3 — first to 2 rounds';
}

export function resetRoundPositions(match) {
  const [a, b] = match.fighters;
  a.x = 420; a.y = 600; a.vx = 0; a.vy = 0; a.hp = 100; a.meter = 0;
  a.state = STATE.idle; a.stateTime = 0; a.attack = null; a.onGround = true;
  b.x = 860; b.y = 600; b.vx = 0; b.vy = 0; b.hp = 100; b.meter = 0;
  b.state = STATE.idle; b.stateTime = 0; b.attack = null; b.onGround = true;
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// The fighters never pass through each other: when their bodies overlap on
// the ground, push them apart so they meet chest to chest.
function separateFighters(match) {
  const [a, b] = match.fighters;
  if (Math.abs(a.y - b.y) > 60) return;
  const minGap = (a.def.width + b.def.width) / 2 + 4;
  const dx = b.x - a.x;
  if (Math.abs(dx) >= minGap) return;
  const push = (minGap - Math.abs(dx)) / 2;
  const dir = dx >= 0 ? 1 : -1;
  a.x = Math.max(ARENA.left, a.x - push * dir);
  b.x = Math.min(ARENA.right, b.x + push * dir);
}

// Resolve attacks: an active hitbox touching the foe's body lands once per
// swing. Blocking (standing, facing the attacker) turns it into chip damage.
export function resolveHits(match, events) {
  const [a, b] = match.fighters;
  for (const [attacker, defender] of [[a, b], [b, a]]) {
    if (attacker.state !== STATE.attack || attacker.attackHasHit) continue;
    const box = attackHitbox(attacker);
    if (!box) continue;
    const body = {
      x: defender.x - defender.def.width / 2,
      y: defender.y - defender.def.height,
      w: defender.def.width,
      h: defender.def.height,
    };
    if (!rectsOverlap(box, body)) continue;
    attacker.attackHasHit = true;
    const blocking =
      defender.state === STATE.block &&
      defender.onGround &&
      defender.facing === -attacker.facing;
    const outcomes = applyHit(attacker, defender, box.move, blocking);
    for (const outcome of outcomes) {
      events.push({ type: outcome, attacker, defender, move: box.move, box });
    }
    match.hitStop = (box.move.hitStop / 60) * (blocking ? 0.5 : 1);
    if (box.move.damage >= 16) match.shake = 9;
    else if (box.move.damage >= 8) match.shake = 5;
    if (outcomes.includes('ko')) {
      match.slowmo = 0.9;
      match.roundWinner = attacker.index;
    }
  }
}

function endRound(match, winnerIndex, reason) {
  const [a, b] = match.fighters;
  const winner = match.fighters[winnerIndex];
  const loser = match.fighters[1 - winnerIndex];
  winner.wins += 1;
  winner.state = STATE.win;
  winner.stateTime = 0;
  winner.attack = null;
  if (loser.state !== STATE.ko) {
    loser.state = STATE.ko;
    loser.stateTime = 0;
  }
  match.phase = 'roundEnd';
  match.phaseTime = 0;
  match.roundWinner = winnerIndex;
  match.banner = reason === 'timeout' ? 'TIME UP!' : 'K.O.!';
  match.bannerSub = `${winner.def.name} takes round ${match.round}`;
  match.events.push({ type: 'round-end', winner: winnerIndex });
  if (winner.wins >= ROUNDS_TO_WIN) {
    match.winner = winnerIndex;
  }
}

// One fixed step of the whole match. `inputs` is [p1, p2] in the shape
// readPlayerInput / scriptedInput return. Hit-stop freezes the fighters
// (but not the particles) for a few frames after a clean hit.
export function stepMatch(match, inputs, updateFighterFn, dt = STEP) {
  match.frame += 1;
  match.phaseTime += dt;

  if (match.phase === 'title' || match.phase === 'matchEnd') {
    // Idle animation only: fighters breathe on the title screen.
    for (const f of match.fighters) f.stateTime += dt;
    return;
  }

  if (match.phase === 'intro') {
    if (match.phaseTime >= PHASE.intro) {
      match.phase = 'fight';
      match.phaseTime = 0;
      match.banner = 'FIGHT!';
      match.bannerSub = '';
      match.events.push({ type: 'fight-start' });
    }
    return;
  }

  if (match.phase === 'roundEnd') {
    if (match.phaseTime >= PHASE.roundEnd) {
      if (match.winner >= 0) {
        match.phase = 'matchEnd';
        match.phaseTime = 0;
        match.banner = `${match.fighters[match.winner].def.name} WINS!`;
        match.bannerSub = 'Press Enter for a rematch';
        match.events.push({ type: 'match-end', winner: match.winner });
      } else {
        match.round += 1;
        match.timer = ROUND_TIME;
        match.phase = 'intro';
        match.phaseTime = 0;
        match.banner = `ROUND ${match.round}`;
        match.bannerSub = 'Best of 3 — first to 2 rounds';
        resetRoundPositions(match);
        match.events.push({ type: 'round-start', round: match.round });
      }
    }
    return;
  }

  // Fight phase.
  if (match.phase === 'fight' && match.phaseTime > PHASE.fightIntro) {
    match.banner = '';
  }
  if (match.hitStop > 0) {
    match.hitStop -= dt;
    return;
  }
  const scale = match.slowmo > 0 ? 0.35 : 1;
  if (match.slowmo > 0) match.slowmo -= dt;
  const step = dt * scale;

  match.timer -= step;
  if (match.timer <= 0) {
    match.timer = 0;
    const [a, b] = match.fighters;
    const winnerIndex = a.hp === b.hp ? (a.x < b.x ? 0 : 1) : a.hp > b.hp ? 0 : 1;
    endRound(match, winnerIndex, 'timeout');
    return;
  }

  const events = [];
  updateFighterFn(match.fighters[0], match.fighters[1], inputs[0], step, events);
  updateFighterFn(match.fighters[1], match.fighters[0], inputs[1], step, events);
  separateFighters(match);
  resolveHits(match, events);
  for (const e of events) match.events.push(e);

  if (match.roundWinner >= 0 && match.phase === 'fight') {
    endRound(match, match.roundWinner, 'ko');
    match.roundWinner = -1;
  }
  if (match.shake > 0) match.shake = Math.max(0, match.shake - dt * 30);
}

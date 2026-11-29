// Fighters: state, moves and the per-frame state machine.
// A fighter is idle, walking, jumping, attacking, blocking, stunned by a hit,
// knocked out, or celebrating a win. Moves are data in config.js; this file
// only runs them.
import { FIGHTERS, GROUND_Y, ARENA, MOVES } from './config.js';

export const STATE = {
  idle: 'idle',
  walk: 'walk',
  jump: 'jump',
  attack: 'attack',
  block: 'block',
  hit: 'hit',
  ko: 'ko',
  win: 'win',
};

export function createFighter(index, x) {
  const def = FIGHTERS[index];
  return {
    index,
    def,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: index === 0 ? 1 : -1,
    hp: 100,
    meter: 0,
    state: STATE.idle,
    stateTime: 0,
    attack: null,
    attackHasHit: false,
    attackId: 0,
    onGround: true,
    wins: 0,
    walkCycle: 0,
    blockStun: 0,
  };
}

export function fighterBody(f) {
  const h = f.def.height;
  const w = f.def.width;
  return { x: f.x - w / 2, y: f.y - h, w, h };
}

function startAttack(f, moveKey, move) {
  f.state = STATE.attack;
  f.stateTime = 0;
  f.attack = moveKey;
  f.attackHasHit = false;
  f.attackId += 1;
  f.vx = 0;
  return move;
}

export function moveOf(f, moveKey) {
  if (moveKey === 'special') return f.index === 0 ? MOVES.special : MOVES.specialBram;
  return MOVES[moveKey];
}

// One fixed step of a fighter. Returns a list of events for combat.js and
// the sound layer: { type: 'jump' | 'attack-start' | 'land', move? }.
export function updateFighter(f, foe, input, dt, events) {
  f.stateTime += dt;
  const def = f.def;

  if (f.state === STATE.ko || f.state === STATE.win) {
    f.vx = 0;
    return;
  }

  // Face the foe, always.
  f.facing = foe.x >= f.x ? 1 : -1;

  if (f.state === STATE.hit) {
    if (f.stateTime >= 0.28) {
      f.state = STATE.idle;
      f.stateTime = 0;
    }
  } else if (f.state === STATE.attack) {
    const move = moveOf(f, f.attack);
    const total = (move.startup + move.active + move.recovery) / 60;
    if (f.stateTime >= total) {
      f.state = STATE.idle;
      f.stateTime = 0;
      f.attack = null;
    }
  } else {
    // Grounded, actionable states.
    if (!f.onGround) {
      f.state = STATE.jump;
    } else if (input.block && f.blockStun <= 0) {
      f.state = STATE.block;
      f.vx = 0;
    } else if (input.left || input.right) {
      f.state = STATE.walk;
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      f.vx = dir * def.speed;
      f.walkCycle += dt * 11;
    } else {
      f.state = STATE.idle;
      f.vx = 0;
    }

    if (f.blockStun > 0) f.blockStun -= dt;

    if (input.jump && f.onGround && f.state !== STATE.block) {
      f.vy = -def.jump;
      f.onGround = false;
      f.state = STATE.jump;
      events.push({ type: 'jump', fighter: f });
    }

    // Attacks only start on the ground, or an air kick while jumping.
    if (f.state !== STATE.attack && f.state !== STATE.hit) {
      if (input.special && f.meter >= 50 && f.onGround) {
        f.meter -= 50;
        startAttack(f, 'special', moveOf(f, 'special'));
        events.push({ type: 'attack-start', fighter: f, move: 'special' });
      } else if (input.kick && f.onGround) {
        startAttack(f, 'kick', MOVES.kick);
        events.push({ type: 'attack-start', fighter: f, move: 'kick' });
      } else if (input.jab && f.onGround) {
        startAttack(f, 'jab', MOVES.jab);
        events.push({ type: 'attack-start', fighter: f, move: 'jab' });
      } else if ((input.jab || input.kick) && !f.onGround) {
        startAttack(f, 'airKick', MOVES.airKick);
        events.push({ type: 'attack-start', fighter: f, move: 'airKick' });
      }
    }
  }

  // Gravity and floor.
  if (!f.onGround) {
    f.vy += 2100 * dt;
    if (f.vy > 1400) f.vy = 1400;
  }
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  if (f.y >= GROUND_Y) {
    if (!f.onGround && f.vy > 200) events.push({ type: 'land', fighter: f });
    f.y = GROUND_Y;
    f.vy = 0;
    f.onGround = true;
  }
  // Arena walls and the fighters never passing through each other.
  f.x = Math.max(ARENA.left, Math.min(ARENA.right, f.x));
}

// The attack's hitbox this frame, or null when the move is not in its
// active frames. Air kicks strike lower, at the foe's body.
export function attackHitbox(f) {
  if (f.state !== STATE.attack || !f.attack) return null;
  const move = moveOf(f, f.attack);
  const frame = Math.floor(f.stateTime * 60);
  if (frame < move.startup || frame >= move.startup + move.active) return null;
  const front = f.x + (f.facing * f.def.width) / 2;
  const reach = move.reach;
  const yTop = f.attack === 'airKick' ? f.y - 130 : f.y - f.def.height + 18;
  return {
    x: f.facing === 1 ? front : front - reach,
    y: yTop,
    w: reach,
    h: f.attack === 'airKick' ? 90 : 84,
    move,
    id: f.attackId,
  };
}

// Apply a landed hit: damage, chip on block, pushback, meter, hit-stun and
// the KO state. Returns 'hit' | 'blocked' | 'ko'.
export function applyHit(attacker, defender, move, blocked) {
  const events = [];
  if (blocked) {
    defender.hp = Math.max(1, defender.hp - 1);
    defender.meter = Math.min(100, defender.meter + 6);
    defender.blockStun = 0.18;
    defender.x += attacker.facing * 26;
    events.push('blocked');
  } else {
    defender.hp = Math.max(0, defender.hp - move.damage);
    defender.meter = Math.min(100, defender.meter + move.damage * 0.9);
    attacker.meter = Math.min(100, attacker.meter + move.meter);
    defender.x += attacker.facing * move.push * 0.12;
    defender.state = STATE.hit;
    defender.stateTime = 0;
    defender.vx = 0;
    events.push('hit');
  }
  defender.x = Math.max(ARENA.left, Math.min(ARENA.right, defender.x));
  if (defender.hp <= 0) {
    defender.hp = 0;
    defender.state = STATE.ko;
    defender.stateTime = 0;
    events.push('ko');
  }
  return events;
}

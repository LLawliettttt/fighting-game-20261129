// The autopilot: a simple, readable AI that plays either fighter, used for
// the attract mode on the title screen and for the deterministic screenshot
// scenes. It reads the opponent's state and picks the honest fighting-game
// answer: close the distance, strike in range, block a telegraphed attack,
// jump in sometimes, and back off when hurt.
import { weighted } from './rng.js';
import { scriptedInput } from './input.js';

export function aiInput(me, foe, rng, aggression = 0.6) {
  const input = scriptedInput();
  const gap = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = foe.x > me.x ? 'left' : 'right';
  const foeAttacking = foe.state === 'attack';
  const foeWindingUp = foeAttacking && foe.stateTime < 0.15;

  // Block a telegraphed heavy attack, sometimes.
  if (foeWindingUp && foe.attack !== 'jab' && rng() < 0.45) {
    input.block = true;
    return input;
  }
  // Getting hit is not a time to press buttons.
  if (me.state === 'hit' || me.state === 'ko') return input;

  if (gap > 130) {
    input[toward] = true;
    // Jump in now and then instead of walking the whole way.
    if (rng() < 0.02) input.jump = true;
    if (rng() < 0.01) input[away] = true; // a little footsie hesitation
    return input;
  }

  // In range: pick a move. Jabs are safe, kicks reach, specials finish.
  const pick = weighted(rng, [
    ['jab', 4 * aggression],
    ['kick', 3 * aggression],
    ['special', me.meter >= 50 ? 2.5 : 0],
    ['block', 1.2],
    ['retreat', me.hp < 30 ? 2 : 0.5],
    ['jumpKick', 1.2],
    ['wait', 1.5],
  ]);
  if (pick === 'jab') input.jab = true;
  else if (pick === 'kick') input.kick = true;
  else if (pick === 'special') input.special = true;
  else if (pick === 'block') input.block = true;
  else if (pick === 'retreat') input[away] = true;
  else if (pick === 'jumpKick') {
    input.jump = true;
    input.jab = true;
  }
  return input;
}

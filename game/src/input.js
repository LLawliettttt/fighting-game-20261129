// Keyboard input for both players on one keyboard, plus the menu keys.
// P1: WASD to move/jump/block, F jab, G kick, H special.
// P2: arrows to move/jump/block, comma jab, period kick, slash special.
export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'Comma',
  kick: 'Period',
  special: 'Slash',
};

const PREVENT_DEFAULT = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Slash', 'Comma', 'Period',
]);

// The live keyboard state: a set of currently-held `event.code` values, and
// a queue of codes pressed since the last frame (for edge-triggered moves).
export function createInput() {
  return { held: new Set(), pressed: [] };
}

export function attachInput(input, target = window) {
  target.addEventListener('keydown', (event) => {
    if (PREVENT_DEFAULT.has(event.code)) event.preventDefault();
    if (!event.repeat) {
      input.held.add(event.code);
      input.pressed.push(event.code);
    }
  });
  target.addEventListener('keyup', (event) => {
    input.held.delete(event.code);
  });
  target.addEventListener('blur', () => {
    input.held.clear();
    input.pressed.length = 0;
  });
}

// Read one player's intent for this frame from the keyboard state.
export function readPlayerInput(input, keys) {
  const held = input.held;
  return {
    left: held.has(keys.left),
    right: held.has(keys.right),
    jump: held.has(keys.jump),
    block: held.has(keys.block),
    jab: input.pressed.includes(keys.jab),
    kick: input.pressed.includes(keys.kick),
    special: input.pressed.includes(keys.special),
  };
}

// A scripted input (for deterministic screenshot scenes): a plain object
// with the same fields readPlayerInput returns.
export function scriptedInput(overrides = {}) {
  return {
    left: false,
    right: false,
    jump: false,
    block: false,
    jab: false,
    kick: false,
    special: false,
    ...overrides,
  };
}

export function clearPressed(input) {
  input.pressed.length = 0;
}

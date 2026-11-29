// Keyboard input for both players, plus the confirm/pause actions.
// Player 1: A/D move, W jump, S block, F punch, G kick, H special.
// Player 2: arrows move/jump/block, , punch, . kick, / special.
// Space / Enter / click confirms (start, rematch); P or Esc pauses.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  punch: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};
const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  punch: 'Comma',
  kick: 'Period',
  special: 'Slash',
};

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  let actions = 0;

  function onKeyDown(event) {
    if (event.repeat) return;
    down.add(event.code);
    pressed.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    }
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    // Arrow keys and space scroll the page: keep the game in place.
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  }
  function onKeyUp(event) {
    down.delete(event.code);
  }
  function onPointerDown() {
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  function readPlayer(keys) {
    const move = (down.has(keys.right) ? 1 : 0) - (down.has(keys.left) ? 1 : 0);
    return {
      move,
      jump: pressed.has(keys.jump),
      block: down.has(keys.block),
      punch: pressed.has(keys.punch),
      kick: pressed.has(keys.kick),
      special: pressed.has(keys.special),
    };
  }

  return {
    /** This frame's held + just-pressed state for both players; clears edges. */
    poll() {
      const state = { p1: readPlayer(P1_KEYS), p2: readPlayer(P2_KEYS) };
      pressed.clear();
      return state;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
  };
}

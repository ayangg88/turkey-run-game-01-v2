// Keyboard and mouse input: reads keys every frame, hands the game a small
// bundle of held keys plus the one-shot actions (jump, dash, confirm, pause).
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;
export const ACTION_JUMP = 16;
export const ACTION_DASH = 32;

const KEY_ACTIONS = {
  Space: ACTION_JUMP | ACTION_CONFIRM,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
  KeyR: ACTION_RESTART,
  ShiftLeft: ACTION_DASH,
  ShiftRight: ACTION_DASH,
};

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let clicked = false;

  function press(code) {
    held.add(code);
    const action = KEY_ACTIONS[code];
    if (action) queued |= action;
  }

  function release(code) {
    held.delete(code);
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    press(event.code);
  });
  window.addEventListener('keyup', (event) => release(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    clicked = true;
    queued |= ACTION_CONFIRM;
  });

  return {
    // Held movement keys, read fresh every frame.
    move() {
      let x = 0;
      if (held.has('ArrowLeft') || held.has('KeyA')) x -= 1;
      if (held.has('ArrowRight') || held.has('KeyD')) x += 1;
      return x;
    },
    up() {
      return held.has('ArrowUp') || held.has('KeyW') || held.has('Space');
    },
    down() {
      return held.has('ArrowDown') || held.has('KeyS') || held.has('ControlLeft');
    },
    // One-shot actions since the last call, for just the bits in `mask`;
    // reading them clears only those bits, so the menu handler never eats a
    // jump and the world never eats a pause.
    takeActions(mask) {
      const wanted = mask === undefined ? 0xffffffff : mask;
      const actions = queued & wanted;
      queued &= ~wanted;
      return actions;
    },
    // A mouse click since the last call (used by title and end screens).
    takeClick() {
      const was = clicked;
      clicked = false;
      return was;
    },
    // Exposed so the game can show "click to start" hints honestly.
    get clicked() {
      return clicked;
    },
  };
}

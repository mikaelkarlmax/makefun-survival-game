// EMBER ISLE — keyboard + mouse state, read once a frame. Clicks are queued
// and consumed by the game loop so one click is never read twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_CRAFT = 4;
export const ACTION_EAT = 8;

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clickQueue: [],
    digitQueue: [],
    actions: 0,
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    // The canvas backing store is device pixels; the pointer is CSS pixels.
    const scale = canvas.width / Math.max(1, rect.width);
    return { x: (event.clientX - rect.left) * scale, y: (event.clientY - rect.top) * scale };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') state.actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') state.actions |= ACTION_PAUSE;
    if (event.code === 'KeyC') state.actions |= ACTION_CRAFT;
    if (event.code === 'KeyF') state.actions |= ACTION_EAT;
    if (event.code.startsWith('Digit')) {
      const n = Number(event.code.slice(-1));
      if (n >= 1 && n <= 5) state.digitQueue.push(n);
    }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    state.mouseX = p.x;
    state.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = canvasPoint(event);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.mouseDown = true;
    state.clickQueue.push({ x: p.x, y: p.y });
  });
  window.addEventListener('mouseup', () => {
    state.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    state,
    /** -1, 0 or 1 on each axis from WASD or the arrow keys. */
    direction() {
      const x = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      const y = (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
      return { x, y };
    },
    gatherHeld() {
      return keys.has('KeyE');
    },
    /** The oldest digit pressed since the last call (1-5), or 0. */
    takeDigit() {
      return state.digitQueue.shift() ?? 0;
    },
    takeActions() {
      const taken = state.actions;
      state.actions = 0;
      return taken;
    },
    takeClick() {
      return state.clickQueue.shift() ?? null;
    },
  };
}

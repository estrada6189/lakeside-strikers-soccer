// Keyboard and mouse input. Held keys steer; one-shot presses (start,
// pause, shoot, mute) are queued as flags and taken once by the loop.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SHOOT = 4;
export const ACTION_MUTE = 8;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const SPRINT = new Set(['ShiftLeft', 'ShiftRight']);
const CONFIRM = new Set(['Enter']);
const SHOOT = new Set(['Space']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target, toWorld) {
  const keys = { left: false, right: false, up: false, down: false, sprint: false };
  let actions = 0;
  let mouse = { x: 0, y: 0, clicked: false, worldX: 0, worldY: 0 };

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) keys.left = true;
    else if (RIGHT.has(event.code)) keys.right = true;
    else if (UP.has(event.code)) keys.up = true;
    else if (DOWN.has(event.code)) keys.down = true;
    else if (SPRINT.has(event.code)) keys.sprint = true;
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (SHOOT.has(event.code)) { if (!event.repeat) actions |= ACTION_SHOOT; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (MUTE.has(event.code)) { if (!event.repeat) actions |= ACTION_MUTE; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) keys.left = false;
    else if (RIGHT.has(event.code)) keys.right = false;
    else if (UP.has(event.code)) keys.up = false;
    else if (DOWN.has(event.code)) keys.down = false;
    else if (SPRINT.has(event.code)) keys.sprint = false;
  });
  window.addEventListener('blur', () => { keys.left = keys.right = keys.up = keys.down = keys.sprint = false; });

  target.addEventListener('pointermove', (event) => {
    const r = target.getBoundingClientRect();
    mouse.x = event.clientX - r.left; mouse.y = event.clientY - r.top;
  });
  target.addEventListener('pointerdown', (event) => {
    const r = target.getBoundingClientRect();
    mouse.x = event.clientX - r.left; mouse.y = event.clientY - r.top;
    mouse.clicked = true;
    const w = toWorld(mouse.x, mouse.y);
    mouse.worldX = w.x; mouse.worldY = w.y;
    actions |= ACTION_CONFIRM;
  });

  return {
    move() {
      const x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      const y = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len, sprint: keys.sprint };
    },
    mousePos() { return mouse; },
    takeMouseClick() { const c = mouse.clicked; mouse.clicked = false; return c ? { x: mouse.worldX, y: mouse.worldY } : null; },
    takeActions() { const t = actions; actions = 0; return t; },
  };
}

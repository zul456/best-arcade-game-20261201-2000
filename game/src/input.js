// Keyboard and mouse state, in the game's logical coordinates. The canvas is
// scaled to fit the window, so mouse pixels are mapped back to the 1280x720
// field before anything reads them.
import { FIELD } from './config.js';

/**
 * Wire up listeners on `canvas` and return the live input object:
 * `keys` (currently held codes), `justPressed` (codes pressed since the last
 * frame — cleared by the main loop), `mouse` ({x, y} in field space,
 * `down` while held, `clicked` set on press until the frame consumes it).
 */
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    justPressed: new Set(),
    mouse: { x: FIELD.width / 2, y: FIELD.height / 2, down: false, clicked: false },
  };

  const logicalMouse = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.justPressed.add(event.code);
    input.keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouse.down = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const point = logicalMouse(event);
    input.mouse.x = point.x;
    input.mouse.y = point.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = logicalMouse(event);
    input.mouse.x = point.x;
    input.mouse.y = point.y;
    input.mouse.down = true;
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return input;
}

/** True while any of the given codes is held. */
export function held(input, ...codes) {
  return codes.some((code) => input.keys.has(code));
}

/** True if the code was pressed since the last frame; consumes the press. */
export function pressed(input, code) {
  if (input.justPressed.has(code)) {
    input.justPressed.delete(code);
    return true;
  }
  return false;
}

/** Call once per frame, after the screens have read the input. */
export function endFrame(input) {
  input.justPressed.clear();
  input.mouse.clicked = false;
}

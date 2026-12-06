// Wordcatcher: keyboard and mouse. The tray moves with the arrow keys or A/D,
// and with the mouse too — the tray follows the pointer. Space or a click
// confirms (start, restart); P pauses; M toggles sound.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouseX = null;
  let mouseActive = false;

  function keyDown(event) {
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
    else if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    else if (event.code === 'KeyM') actions |= ACTION_MUTE;
  }

  function keyUp(event) {
    keys.delete(event.code);
  }

  function pointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    mouseX = (event.clientX - rect.left) * scale;
    mouseActive = true;
  }

  function pointerDown(event) {
    pointerMove(event);
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerdown', pointerDown);

  /** -1, 0 or 1: where the tray should move this frame. */
  function direction() {
    if (mouseActive && mouseX !== null) {
      // The mouse steers the tray to the pointer; keyboard overrides it.
      if (keys.has('ArrowLeft') || keys.has('KeyA')) return -1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) return 1;
      return 0;
    }
    if (keys.has('ArrowLeft') || keys.has('KeyA')) return -1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) return 1;
    return 0;
  }

  /** The x the tray should ease toward when the mouse steers, or null. */
  function mouseTarget(catcherWidth) {
    if (!mouseActive || mouseX === null) return null;
    if (keys.has('ArrowLeft') || keys.has('KeyA') || keys.has('ArrowRight') || keys.has('KeyD')) return null;
    return Math.min(Math.max(mouseX - catcherWidth / 2, 0), 960 - catcherWidth);
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { direction, mouseTarget, takeActions };
}

// Keyboard and mouse: WASD or arrows to fly, Space to scan or survey, P to
// pause, M to mute, Enter to confirm, and a click on the chart to set a
// waypoint the ship flies itself toward. One module owns every listener so
// the main loop only ever reads a plain input snapshot.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_SCAN = 8;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let click = null;

  function codeOf(event) {
    return event.code;
  }

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(codeOf(event));
    if (event.code === 'Space') actions |= ACTION_SCAN;
    if (event.code === 'Enter') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'KeyM') actions |= ACTION_MUTE;
  }

  function onKeyUp(event) {
    keys.delete(codeOf(event));
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    click = { x: event.clientX - rect.left, y: event.clientY - rect.top, button: event.button };
  }

  function onBlur() {
    keys.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousedown', onMouseDown);

  function held(...codes) {
    return codes.some((code) => keys.has(code));
  }

  return {
    // -1..1 along the nose (W / Up), and -1..1 turning (A/D or arrows).
    thrust() {
      return held('KeyW', 'ArrowUp') ? 1 : 0;
    },
    turn() {
      const left = held('KeyA', 'ArrowLeft') ? 1 : 0;
      const right = held('KeyD', 'ArrowRight') ? 1 : 0;
      return right - left;
    },
    surveyHeld() {
      return held('Space');
    },
    scanPressed() {
      return (actions & ACTION_SCAN) !== 0;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}

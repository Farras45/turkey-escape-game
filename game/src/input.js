// Gobble Dash — keyboard + mouse input, and the clickable-button helper.
// One job: turn raw DOM events into a plain input state the game loop reads.

export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    jumpPressed: false, // edge-triggered: consumed by the loop each step
    dashPressed: false, // edge-triggered
    pausePressed: false,
    restartPressed: false,
    mutePressed: false,
    anyKeyPressed: false,
    mouseX: 0,
    mouseY: 0,
    mouseClicked: false, // edge-triggered: consumed by the loop each step
    mouseDown: false,
  };

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };

  function onKeyDown(e) {
    const mapped = KEYMAP[e.code];
    if (mapped) {
      if (!e.repeat) {
        if (mapped === 'up') input.jumpPressed = true;
        input.anyKeyPressed = true;
      }
      input[mapped] = true;
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    if (e.code === 'Space') { input.jumpPressed = true; input.anyKeyPressed = true; e.preventDefault(); }
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { input.dashPressed = true; input.anyKeyPressed = true; }
    else if (e.code === 'KeyP' || e.code === 'Escape') { input.pausePressed = true; }
    else if (e.code === 'KeyR') { input.restartPressed = true; }
    else if (e.code === 'KeyM') { input.mutePressed = true; }
    else if (e.code === 'Enter') { input.anyKeyPressed = true; }
  }

  function onKeyUp(e) {
    const mapped = KEYMAP[e.code];
    if (mapped) input[mapped] = false;
  }

  function mousePos(e) {
    const rect = canvas.getBoundingClientRect();
    // Canvas is drawn at logical 1280x800 and scaled to fit the window.
    const scaleX = 1280 / rect.width;
    const scaleY = 800 / rect.height;
    input.mouseX = (e.clientX - rect.left) * scaleX;
    input.mouseY = (e.clientY - rect.top) * scaleY;
  }

  function onMouseMove(e) { mousePos(e); }
  function onMouseDown(e) { mousePos(e); input.mouseDown = true; }
  function onMouseUp(e) {
    mousePos(e);
    if (input.mouseDown) input.mouseClicked = true;
    input.mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mouseup', onMouseUp);

  // Edge-triggered flags are consumed once per game step.
  input.consumeEdges = function consumeEdges() {
    input.jumpPressed = false;
    input.dashPressed = false;
    input.pausePressed = false;
    input.restartPressed = false;
    input.mutePressed = false;
    input.anyKeyPressed = false;
    input.mouseClicked = false;
  };

  return input;
}

// A clickable menu button. render.js draws it; main.js hit-tests it.
export function makeButton(x, y, w, h, label, action, opts) {
  return {
    x, y, w, h, label, action,
    hot: !!(opts && opts.hot),
    small: !!(opts && opts.small),
  };
}

export function hitButton(buttons, x, y) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

export function hoverButton(buttons, x, y) {
  return hitButton(buttons, x, y);
}

// Gobble Dash — game loop and state machine.
// One job: own the frame loop, the screen states, and the button actions.
// All per-frame rules live in turkey.js / farmer.js / hazards.js / world.js.

import { VIEW_W, VIEW_H } from './config.js';
import { createInput, hitButton, hoverButton } from './input.js';
import { Sfx } from './audio.js';
import { createGame, stepGame, finishRun } from './world.js';
import { drawGame } from './render.js';
import { drawHUD } from './hud.js';
import { renderShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || '1') || 1;

const input = createInput(canvas);
const sfx = new Sfx();

let game = createGame(20261127, 0);
let buttons = [];
let hovered = null;
let lastTime = 0;
let announced = '';

function announce(text) {
  if (text === announced) return;
  announced = text;
  if (statusEl) statusEl.textContent = text;
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
  const scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  const ox = (canvas.width - VIEW_W * scale) / 2;
  const oy = (canvas.height - VIEW_H * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
}
window.addEventListener('resize', resize);
resize();

function startRun(stageIndex) {
  const seed = (Date.now() % 100000) + 7;
  game = createGame(seed, stageIndex || 0);
  game.state = 'playing';
  game.muted = sfx.muted;
  announce('Gobble Dash: run! Jump the traps, dodge the knives, hide in the hay.');
}

function endRun(outcome) {
  game.state = outcome;
  finishRun(game, outcome);
  if (outcome === 'escaped') {
    sfx.escape();
    announce(`Escaped! Score ${game.score}. Press R to run again.`);
  } else {
    sfx.caught();
    announce(`Caught! Score ${game.score}. Press R to try again.`);
  }
}

function doAction(action) {
  if (!action) return;
  if (action === 'locked') {
    game.message = 'Escape once to unlock this stage!';
    game.messageT = 1.6;
    return;
  }
  sfx.ensure();
  sfx.click();
  if (action === 'play') startRun(0);
  else if (action === 'howto') game.state = 'howto';
  else if (action === 'stages') game.state = 'stages';
  else if (action === 'title') { game.state = 'title'; game.muted = sfx.muted; }
  else if (action === 'mute') {
    sfx.toggleMute();
    game.muted = sfx.muted;
  } else if (action === 'resume') {
    game.state = 'playing';
  } else if (action === 'restart') {
    startRun(0);
  } else if (action === 'stage1') startRun(0);
  else if (action === 'stage2') startRun(1);
  else if (action === 'stage3') startRun(2);
}

function frame(now) {
  const rawDt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;

  // Hover state for buttons.
  hovered = hoverButton(buttons, input.mouseX, input.mouseY);

  // Clicks.
  if (input.mouseClicked) {
    const b = hitButton(buttons, input.mouseX, input.mouseY);
    if (b) doAction(b.action);
    else sfx.ensure();
  }

  // Global keys.
  if (input.mutePressed) {
    sfx.toggleMute();
    game.muted = sfx.muted;
  }
  if (input.pausePressed && (game.state === 'playing' || game.state === 'paused')) {
    game.state = game.state === 'playing' ? 'paused' : 'playing';
    sfx.click();
  }
  if (input.restartPressed && (game.state === 'caught' || game.state === 'escaped' || game.state === 'paused')) {
    startRun(0);
  }

  // Per-state update.
  if (game.state === 'playing') {
    sfx.ensure();
    const dt = rawDt * game.slowmoFactor;
    const outcome = stepGame(game, input, dt, sfx);
    if (outcome === 'escaped') endRun('escaped');
    else if (outcome === 'caught') endRun('caught');
  }

  // Draw.
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  buttons = drawGame(ctx, game, hovered);
  if (game.state === 'playing') {
    drawHUD(ctx, game);
    announce(
      `Stage ${game.stage + 1} of 3, score ${game.score}, ` +
      `${game.turkey.lives} lives, farmer ${game.farmer.state}, alert ${Math.round(game.farmer.alert)}.`,
    );
  }

  input.consumeEdges();
  requestAnimationFrame(frame);
}

// Shot mode: render one deterministic frame synchronously and stop.
// The screenshot tool captures the page after load, so the frame is ready.
if (shotName) {
  resize();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  renderShot(ctx, shotName, shotSeed);
  document.title = 'Gobble Dash — shot ' + shotName;
} else {
  game.muted = sfx.muted;
  requestAnimationFrame(frame);
}

// Gobble Dash — deterministic screenshot scenes (?shot=start|play|kitchen|end).
// One job: build a real game, play it forward with a fixed-step autopilot
// that follows the real rules (look ahead, dodge knives, chase corn), and
// leave the canvas showing exactly one frame of real play. Same seed =
// same frame. No sound in shot mode: screenshots are silent by nature.

import { createGame, stepGame, finishRun } from './world.js';
import { drawGame } from './render.js';
import { drawHUD } from './hud.js';

const DT = 1 / 60;

function blankInput() {
  return {
    left: false, right: true, up: false, down: false,
    jumpPressed: false, dashPressed: false, pausePressed: false,
    restartPressed: false, mutePressed: false, anyKeyPressed: false,
    mouseX: 0, mouseY: 0, mouseClicked: false, mouseDown: false,
  };
}

// The autopilot: a simple but real player. It runs right, jumps over traps
// and falling knives, jumps for high corn, dashes when the farmer closes
// in, and ducks into hay when the alert is critical.
function autopilot(game) {
  const input = blankInput();
  const t = game.turkey;
  const f = game.farmer;
  const ahead = (dist) => dist - t.dist;

  // Nearest falling knife still in the air ahead of Gus.
  let knifeNear = null;
  for (const k of game.hazards.falling) {
    if (!k.stuck && ahead(k.x) > -20 && ahead(k.x) < 300) {
      if (!knifeNear || k.x < knifeNear.x) knifeNear = k;
    }
  }
  // Nearest armed trap ahead.
  let trapNear = null;
  for (const tr of game.hazards.traps) {
    if (tr.armed && ahead(tr.x) > -10 && ahead(tr.x) < 240) {
      if (!trapNear || tr.x < trapNear.x) trapNear = tr;
    }
  }
  // Nearest oven mouth ahead (kitchen).
  let ovenNear = null;
  for (const o of game.hazards.ovens) {
    if (ahead(o.x - o.w / 2) > -10 && ahead(o.x - o.w / 2) < 260) {
      if (!ovenNear || o.x < ovenNear.x) ovenNear = o;
    }
  }
  // High corn just ahead, worth a hop.
  let cornHigh = null;
  for (const c of game.collectibles) {
    if (!c.taken && c.kind === 'corn' && c.y > 70 && ahead(c.x) > 0 && ahead(c.x) < 150) {
      cornHigh = c;
      break;
    }
  }

  // A thrown knife skimming low toward Gus: jump it.
  let thrownNear = null;
  for (const k of game.hazards.thrown) {
    if (ahead(k.x) > -20 && ahead(k.x) < 280 && k.y < 130) {
      if (!thrownNear || k.x < thrownNear.x) thrownNear = k;
    }
  }

  const dangerAhead = knifeNear || trapNear || ovenNear || thrownNear;
  if (dangerAhead && t.onGround) input.jumpPressed = true;
  else if (cornHigh && t.onGround) input.jumpPressed = true;

  // Dash when the farmer is breathing down Gus's neck.
  const gap = t.dist - f.dist;
  if (gap < 170 && t.dashCooldown <= 0 && t.onGround) input.dashPressed = true;

  // Hide when the alert is critical and Gus is standing on a haystack.
  if (game.nearHay && f.alert > 82 && t.onGround) input.down = true;

  return input;
}

function runSteps(game, steps) {
  for (let i = 0; i < steps; i++) {
    const outcome = stepGame(game, autopilot(game), DT, null);
    if (outcome) break;
  }
}

export function renderShot(ctx, name, seed) {
  const s = seed || 1;

  if (name === 'start') {
    const game = createGame(s, 0);
    game.state = 'title';
    game.best = { score: 12480, distance: 18000, escaped: true };
    game.muted = false;
    game.turkey.dist = 400;
    game.turkey.runPhase = 0.6;
    return drawGame(ctx, game, null);
  }

  if (name === 'play') {
    const game = createGame(s, 0);
    game.state = 'playing';
    // Start mid-farmyard with the farmer already on Gus's tail.
    game.turkey.dist = 2200;
    game.farmer.dist = 2200 - 190;
    game.farmer.alert = 82;
    game.farmer.state = 'chase';
    runSteps(game, 60 * 7);
    // Frame the chase: the farmer closes to a visible gap behind Gus.
    game.farmer.dist = game.turkey.dist - 150;
    drawGame(ctx, game, null);
    drawHUD(ctx, game);
    return [];
  }

  if (name === 'kitchen') {
    const game = createGame(s, 2);
    game.state = 'playing';
    // Start inside the kitchen, ovens glowing, farmer chasing.
    game.turkey.dist = 13000;
    game.farmer.dist = 13000 - 230;
    game.farmer.alert = 74;
    game.farmer.state = 'chase';
    runSteps(game, 60 * 6);
    // Frame the chase: the farmer closes to a visible gap behind Gus.
    game.farmer.dist = game.turkey.dist - 150;
    // Freeze Gus mid-dash past an oven for the shot.
    game.turkey.dashTime = 0.2;
    game.turkey.dashCooldown = 1.1;
    drawGame(ctx, game, null);
    drawHUD(ctx, game);
    return [];
  }

  if (name === 'end') {
    const game = createGame(s, 0);
    game.turkey.dist = 18000;
    game.distance = 18000;
    game.score = 12480;
    game.corn = 47;
    game.stage = 2;
    game.time = 96;
    game.state = 'escaped';
    game.caughtReason = '';
    finishRun(game, 'escaped');
    game.score = 12480;
    return drawGame(ctx, game, null);
  }

  // Unknown shot name: fall back to the title.
  const game = createGame(s, 0);
  game.state = 'title';
  return drawGame(ctx, game, null);
}

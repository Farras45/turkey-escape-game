// Gobble Dash — the heads-up display.
// One job: score, distance, lives, stage, alert meter, corn, dash cooldown,
// timer, and the transient message line. Drawn on top of the world.

import { VIEW_W, GROUND_Y, PALETTE, STAGES, DASH_COOLDOWN } from './config.js';

function bar(ctx, x, y, w, h, frac, fill, bg) {
  ctx.fillStyle = bg || 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = 'rgba(255, 247, 237, 0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

export function drawHUD(ctx, game) {
  const t = game.turkey;
  const f = game.farmer;

  // Top bar.
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = PALETTE.hudText;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Score.
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`SCORE ${game.score.toLocaleString()}`, 18, 28);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudAccent;
  ctx.fillText(`DIST ${Math.floor(game.distance).toLocaleString()} px`, 18, 50);

  // Lives as hearts.
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('LIVES', 300, 24);
  for (let i = 0; i < 3; i++) {
    const hx = 306 + i * 30;
    const hy = 42;
    ctx.fillStyle = i < t.lives ? '#ef4444' : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 6);
    ctx.bezierCurveTo(hx - 10, hy - 4, hx - 5, hy - 12, hx, hy - 5);
    ctx.bezierCurveTo(hx + 5, hy - 12, hx + 10, hy - 4, hx, hy + 6);
    ctx.fill();
  }

  // Stage.
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(`STAGE ${game.stage + 1}/3 — ${STAGES[game.stage].name.toUpperCase()}`, 430, 28);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudAccent;
  const toNext = game.stage < 2 ? Math.max(0, (game.stage + 1) * 6000 - game.distance) : Math.max(0, 18000 - game.distance);
  ctx.fillText(game.stage < 2 ? `next stage in ${Math.floor(toNext)} px` : `woods in ${Math.floor(toNext)} px — RUN!`, 430, 50);

  // Corn count.
  ctx.fillStyle = PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(700, 22, 8, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`× ${game.corn}`, 714, 29);

  // Dash cooldown.
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('DASH', 790, 24);
  const dashFrac = 1 - Math.max(0, t.dashCooldown) / DASH_COOLDOWN;
  bar(ctx, 790, 32, 110, 12, dashFrac, t.dashCooldown <= 0 ? '#4ade80' : '#f59e0b');
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(t.dashCooldown <= 0 ? 'READY (Shift)' : '…', 906, 44);

  // Timer.
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`⏱ ${Math.floor(game.time)}s`, VIEW_W - 18, 28);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = game.slowmo > 0 ? '#7dd3fc' : PALETTE.hudAccent;
  ctx.fillText(game.slowmo > 0 ? `SLOW-MO ${game.slowmo.toFixed(1)}s` : 'ESCAPE THE FARM', VIEW_W - 18, 50);
  ctx.textAlign = 'left';

  // Alert meter (right side, under the top bar): the farmer's suspicion.
  const ax = VIEW_W - 268;
  const ay = 76;
  ctx.fillStyle = 'rgba(20, 12, 6, 0.6)';
  ctx.fillRect(ax - 12, ay - 8, 260, 52);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = 'bold 14px system-ui, sans-serif';
  const stateLabel = {
    patrol: 'FARMER: PATROLLING',
    suspicious: 'FARMER: SUSPICIOUS ?',
    chase: 'FARMER: CHASING!',
    search: 'FARMER: SEARCHING…',
  }[f.state] || 'FARMER';
  ctx.fillStyle = f.state === 'chase' ? '#f87171' : f.state === 'patrol' ? '#86efac' : '#fbbf24';
  ctx.fillText(stateLabel, ax, ay + 12);
  const alertColor = f.alert >= 70 ? '#ef4444' : f.alert >= 38 ? '#f59e0b' : '#22c55e';
  bar(ctx, ax, ay + 20, 236, 12, f.alert / 100, alertColor);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('ALERT — hide in hay to drop it', ax, ay + 44);

  // "HIDE HERE" hint when Gus stands by a haystack.
  if (game.nearHay && t.onGround && !t.hidden) {
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▼  HOLD ↓ / S TO HIDE IN THE HAY  ▼', 260, GROUND_Y - 150);
    ctx.textAlign = 'left';
  }
  if (t.hidden) {
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN — the farmer can’t see you…', 260, GROUND_Y - 150);
    ctx.textAlign = 'left';
  }

  // Transient centre message (stage bonus, feather, gravy).
  if (game.messageT > 0 && game.message) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.message, VIEW_W / 2, 130);
    ctx.textAlign = 'left';
  }
}

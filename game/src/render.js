// Gobble Dash — canvas drawing: the turkey, the farmer, the farm, the barn,
// the kitchen, and every menu screen. One job: make the game readable at a
// glance. All art is drawn with canvas paths; no image files exist.

import { VIEW_W, VIEW_H, GROUND_Y, STAGES, PALETTE, PLAYER_SCREEN_X } from './config.js';
import { screenXFor } from './world.js';
import { makeButton } from './input.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ---- Backgrounds (one per stage, parallax by world distance) ----

function drawSky(ctx, game) {
  const cfg = STAGES[game.stage];
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, cfg.skyTop);
  g.addColorStop(0.55, cfg.skyMid);
  g.addColorStop(1, cfg.skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);

  // Sun and clouds only belong to the open farmyard sky.
  if (game.stage === 0) {
    ctx.fillStyle = cfg.sun;
    ellipse(ctx, 1080, 110, 52, 52);
    ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
    ellipse(ctx, 1080, 110, 78, 78);

    // Clouds drift with the world.
    ctx.fillStyle = 'rgba(255, 247, 237, 0.85)';
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 340 - game.turkey.dist * 0.12) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + (i % 3) * 55;
      ellipse(ctx, cx, cy, 62, 20);
      ellipse(ctx, cx + 42, cy + 8, 44, 16);
      ellipse(ctx, cx - 44, cy + 8, 40, 14);
    }
  }

  // Distant hills / barn silhouette (farmyard), rafters (barn), shelves (kitchen).
  if (game.stage === 0) {
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= VIEW_W; x += 80) {
      ctx.lineTo(x, GROUND_Y - 60 - Math.sin((x + game.turkey.dist * 0.2) * 0.008) * 42);
    }
    ctx.lineTo(VIEW_W, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    // Red barn on the horizon.
    const bx = ((900 - game.turkey.dist * 0.25) % 2200 + 2200) % 2200 - 300;
    ctx.fillStyle = '#a4243b';
    ctx.fillRect(bx, GROUND_Y - 150, 190, 150);
    ctx.beginPath();
    ctx.moveTo(bx - 14, GROUND_Y - 150);
    ctx.lineTo(bx + 95, GROUND_Y - 215);
    ctx.lineTo(bx + 204, GROUND_Y - 150);
    ctx.closePath();
    ctx.fillStyle = '#6b4226';
    ctx.fill();
    ctx.fillStyle = '#f7ede2';
    ctx.fillRect(bx + 78, GROUND_Y - 96, 34, 96);
  } else if (game.stage === 1) {
    // Barn interior: beams and a hayloft window with light shafts.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 260 - game.turkey.dist * 0.5) % 1600 + 1600) % 1600 - 160;
      ctx.fillRect(bx, 0, 26, GROUND_Y);
    }
    ctx.fillStyle = 'rgba(255, 209, 102, 0.16)';
    ctx.beginPath();
    ctx.moveTo(300, 0); ctx.lineTo(430, 0); ctx.lineTo(700, GROUND_Y); ctx.lineTo(520, GROUND_Y);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(820, 0); ctx.lineTo(930, 0); ctx.lineTo(1150, GROUND_Y); ctx.lineTo(1010, GROUND_Y);
    ctx.closePath(); ctx.fill();
  } else {
    // Kitchen: tile wall, shelf with pots, window with evening light.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    for (let y = 40; y < GROUND_Y - 40; y += 64) {
      for (let x = ((y / 64) % 2) * 32; x < VIEW_W; x += 64) {
        ctx.fillRect(x, y, 60, 60);
      }
    }
    ctx.fillStyle = '#3f2d20';
    ctx.fillRect(0, 210, VIEW_W, 16);
    for (let i = 0; i < 6; i++) {
      const px = 90 + i * 190;
      ctx.fillStyle = i % 2 ? '#9ca3af' : '#d97706';
      ctx.beginPath();
      ctx.arc(px, 196, 26, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(px - 26, 196, 52, 10);
    }
    // Window (left side, clear of the HUD alert panel on the right).
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(60, 92, 170, 120);
    ctx.fillStyle = '#3f2d20';
    ctx.fillRect(140, 92, 10, 120);
    ctx.fillRect(60, 147, 170, 10);
  }
}

function drawGround(ctx, game) {
  const cfg = STAGES[game.stage];
  ctx.fillStyle = cfg.groundTop;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 14);
  ctx.fillStyle = cfg.ground;
  ctx.fillRect(0, GROUND_Y + 14, VIEW_W, VIEW_H - GROUND_Y - 14);

  if (game.stage === 0) {
    // Fence posts and grass tufts scrolling past.
    ctx.fillStyle = '#6b4226';
    for (let i = 0; i < 9; i++) {
      const fx = ((i * 180 - game.turkey.dist) % 1620 + 1620) % 1620 - 90;
      ctx.fillRect(fx, GROUND_Y - 52, 10, 52);
      ctx.fillRect(fx - 6, GROUND_Y - 58, 22, 10);
    }
    ctx.fillStyle = '#92400e';
    ctx.fillRect(0, GROUND_Y - 8, VIEW_W, 6);
    ctx.strokeStyle = '#65a30d';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const gx = ((i * 130 - game.turkey.dist * 1.0) % 1820 + 1820) % 1820 - 100;
      ctx.beginPath();
      ctx.moveTo(gx, GROUND_Y + 44);
      ctx.lineTo(gx - 8, GROUND_Y + 26);
      ctx.moveTo(gx + 8, GROUND_Y + 44);
      ctx.lineTo(gx + 14, GROUND_Y + 28);
      ctx.stroke();
    }
  } else if (game.stage === 1) {
    // Wood floor planks.
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 2;
    for (let y = GROUND_Y + 30; y < VIEW_H; y += 26) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
    }
    for (let i = 0; i < 10; i++) {
      const fx = ((i * 170 - game.turkey.dist) % 1700 + 1700) % 1700 - 100;
      ctx.beginPath(); ctx.moveTo(fx, GROUND_Y + 14); ctx.lineTo(fx, VIEW_H); ctx.stroke();
    }
  } else {
    // Kitchen checkerboard floor.
    for (let y = 0; y < 3; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#78350f' : '#b45309';
        ctx.fillRect(x * 80, GROUND_Y + 14 + y * 42, 80, 42);
      }
    }
  }
}

// ---- Entities ----

export function drawHaystack(ctx, game, h) {
  const sx = screenXFor(game, h.x);
  if (sx < -160 || sx > VIEW_W + 160) return;
  ctx.fillStyle = PALETTE.hay;
  ctx.beginPath();
  ctx.moveTo(sx - h.w / 2, GROUND_Y);
  ctx.quadraticCurveTo(sx, GROUND_Y - 110, sx + h.w / 2, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(sx + i * 16, GROUND_Y - 18);
    ctx.quadraticCurveTo(sx + i * 20, GROUND_Y - 62, sx + i * 12, GROUND_Y - 96);
    ctx.stroke();
  }
}

export function drawTrap(ctx, game, t) {
  const sx = screenXFor(game, t.x);
  if (sx < -80 || sx > VIEW_W + 80) return;
  if (t.kind === 'bear') {
    ctx.fillStyle = '#374151';
    ctx.beginPath();
    ctx.arc(sx, GROUND_Y - 6, 26, 0, Math.PI, true);
    ctx.fill();
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(sx + i * 10, GROUND_Y - 30);
      ctx.lineTo(sx + i * 10, GROUND_Y - 12);
      ctx.stroke();
    }
    if (t.sprung) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(sx - 24, GROUND_Y - 30);
      ctx.lineTo(sx + 24, GROUND_Y - 30);
      ctx.stroke();
    }
  } else {
    // Rope snare: a loop lying on the floor.
    ctx.strokeStyle = t.armed ? '#d6a860' : '#ef4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(sx, GROUND_Y - 4, 30, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx + 30, GROUND_Y - 4);
    ctx.lineTo(sx + 62, GROUND_Y - 30);
    ctx.stroke();
  }
}

export function drawOven(ctx, game, o) {
  const sx = screenXFor(game, o.x);
  if (sx < -220 || sx > VIEW_W + 220) return;
  const flick = Math.sin(game.time * 9 + o.x) * 6;
  // Heat glow on the floor.
  ctx.fillStyle = 'rgba(255, 109, 0, 0.25)';
  ellipse(ctx, sx, GROUND_Y - 6, o.w / 2 + 30, 18);
  // Oven body.
  ctx.fillStyle = '#1f2937';
  roundRect(ctx, sx - o.w / 2, GROUND_Y - 190, o.w, 190, 10);
  ctx.fill();
  ctx.fillStyle = '#374151';
  roundRect(ctx, sx - o.w / 2 + 10, GROUND_Y - 178, o.w - 20, 60, 6);
  ctx.fill();
  // Fire mouth.
  const fg = ctx.createLinearGradient(0, GROUND_Y - 110, 0, GROUND_Y);
  fg.addColorStop(0, '#fde047');
  fg.addColorStop(0.5, '#f97316');
  fg.addColorStop(1, '#dc2626');
  ctx.fillStyle = fg;
  roundRect(ctx, sx - o.w / 2 + 18, GROUND_Y - 108 + flick * 0.4, o.w - 36, 96, 8);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ellipse(ctx, sx - 18, GROUND_Y - 52, 12 + flick, 20 + flick);
  ellipse(ctx, sx + 22, GROUND_Y - 46, 9 + flick * 0.5, 15 + flick * 0.5);
  // "HOT!" sign.
  ctx.fillStyle = '#fff7ed';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOT OVEN', sx, GROUND_Y - 196);
}

export function drawCollectible(ctx, game, c) {
  const sx = screenXFor(game, c.x);
  if (sx < -60 || sx > VIEW_W + 60 || c.taken) return;
  const bobY = GROUND_Y - c.y + Math.sin(game.time * 3 + c.bob) * 4;
  if (c.kind === 'corn') {
    ctx.fillStyle = '#65a30d';
    ctx.beginPath();
    ctx.moveTo(sx, bobY + 16);
    ctx.lineTo(sx - 12, bobY + 30);
    ctx.lineTo(sx + 12, bobY + 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.corn;
    ellipse(ctx, sx, bobY, 13, 22);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - 8, bobY - 16); ctx.lineTo(sx - 8, bobY + 16);
    ctx.moveTo(sx, bobY - 20); ctx.lineTo(sx, bobY + 20);
    ctx.moveTo(sx + 8, bobY - 16); ctx.lineTo(sx + 8, bobY + 16);
    ctx.stroke();
  } else if (c.kind === 'feather') {
    ctx.save();
    ctx.translate(sx, bobY);
    ctx.rotate(Math.sin(game.time * 2 + c.bob) * 0.3);
    ctx.fillStyle = PALETTE.feather;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff7ed';
    ellipse(ctx, 0, -6, 4, 12);
    ctx.restore();
    ctx.fillStyle = '#fff7ed';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+1 LIFE', sx, bobY - 34);
  } else {
    // Gravy boat.
    ctx.fillStyle = '#f8fafc';
    ellipse(ctx, sx, bobY, 24, 12);
    ctx.fillStyle = PALETTE.gravy;
    ellipse(ctx, sx, bobY - 2, 19, 7);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(sx + 20, bobY - 4);
    ctx.quadraticCurveTo(sx + 36, bobY - 14, sx + 22, bobY - 18);
    ctx.stroke();
    ctx.fillStyle = '#fff7ed';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SLOW-MO', sx, bobY - 30);
  }
}

export function drawTurkey(ctx, game) {
  const t = game.turkey;
  const sx = PLAYER_SCREEN_X;
  const feetY = GROUND_Y - t.y;
  const flash = t.hurtFlash > 0 && Math.floor(t.hurtFlash * 12) % 2 === 0;

  ctx.save();
  if (flash) ctx.globalAlpha = 0.35;
  // Dash trail.
  if (t.dashTime > 0) {
    ctx.fillStyle = 'rgba(255, 209, 102, 0.4)';
    for (let i = 1; i <= 3; i++) ellipse(ctx, sx - t.facing * i * 26, feetY - 26, 26 - i * 5, 20 - i * 4);
  }
  const legSwing = t.onGround ? Math.sin(t.runPhase) * 10 : 6;
  const bob = t.onGround && Math.abs(t.runPhase) > 0 ? Math.abs(Math.sin(t.runPhase)) * 3 : 0;
  const cx = sx;
  const cy = feetY - 30 - bob;

  // Legs.
  ctx.strokeStyle = '#f4842c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy + 22); ctx.lineTo(cx - 10 + legSwing, feetY);
  ctx.moveTo(cx + 8, cy + 22); ctx.lineTo(cx + 10 - legSwing, feetY);
  ctx.stroke();

  if (!t.hidden) {
    // Tail feather fan.
    const cols = [PALETTE.featherRed, PALETTE.featherOrange, PALETTE.featherGold, '#92400e', '#b45309'];
    for (let i = 0; i < 5; i++) {
      const ang = (-0.9 + i * 0.45) * t.facing;
      ctx.save();
      ctx.translate(cx - t.facing * 22, cy - 6);
      ctx.rotate(ang * 0.7);
      ctx.fillStyle = cols[i];
      ctx.beginPath();
      ctx.ellipse(-t.facing * 26, -14, 12, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, cx, cy, 34, 26);
    ctx.fillStyle = PALETTE.turkeyLight;
    ellipse(ctx, cx + t.facing * 8, cy + 6, 20, 15);
    // Wing.
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.beginPath();
    ctx.ellipse(cx - t.facing * 4, cy + 2, 18, 11, -0.4 * t.facing, 0, Math.PI * 2);
    ctx.fill();
    // Neck + head.
    ctx.fillStyle = PALETTE.turkeyLight;
    ellipse(ctx, cx + t.facing * 26, cy - 22, 9, 16);
    ctx.fillStyle = '#e8b98a';
    ellipse(ctx, cx + t.facing * 30, cy - 40, 13, 12);
    // Beak.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(cx + t.facing * 40, cy - 42);
    ctx.lineTo(cx + t.facing * 56, cy - 36);
    ctx.lineTo(cx + t.facing * 40, cy - 32);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = PALETTE.wattle;
    ellipse(ctx, cx + t.facing * 38, cy - 28, 4, 8);
    // Eye (wide with panic when the farmer is close).
    const panic = game.farmer && (game.turkey.dist - game.farmer.dist) < 260;
    ctx.fillStyle = '#fff';
    ellipse(ctx, cx + t.facing * 33, cy - 44, panic ? 5 : 4, panic ? 5 : 4);
    ctx.fillStyle = '#111';
    ellipse(ctx, cx + t.facing * 35, cy - 44, 2.2, 2.2);
    // Little chef-hat-free head feather.
    ctx.strokeStyle = PALETTE.featherRed;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + t.facing * 28, cy - 50);
    ctx.quadraticCurveTo(cx + t.facing * 30, cy - 62, cx + t.facing * 24, cy - 60);
    ctx.stroke();
  } else {
    // Hidden: only a suspicious hay rustle and two eyes in the hay.
    ctx.fillStyle = '#fff';
    ellipse(ctx, cx - 6, cy - 6, 4, 4);
    ellipse(ctx, cx + 8, cy - 6, 4, 4);
    ctx.fillStyle = '#111';
    ellipse(ctx, cx - 6, cy - 6, 2, 2);
    ellipse(ctx, cx + 8, cy - 6, 2, 2);
    ctx.fillStyle = '#fff7ed';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN…', cx, cy - 44);
  }
  ctx.restore();
}

export function drawFarmer(ctx, game) {
  const f = game.farmer;
  const sx = screenXFor(game, f.dist);
  if (sx < -140 || sx > VIEW_W + 140) return;
  const feetY = GROUND_Y - f.y;
  const legSwing = Math.sin(f.runPhase) * 12;
  const cy = feetY - 52;

  ctx.save();
  // Legs (overalls).
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx - 8, cy + 26); ctx.lineTo(sx - 12 + legSwing, feetY);
  ctx.moveTo(sx + 8, cy + 26); ctx.lineTo(sx + 12 - legSwing, feetY);
  ctx.stroke();
  // Body: plaid shirt + overalls.
  ctx.fillStyle = PALETTE.farmerShirt;
  roundRect(ctx, sx - 24, cy - 18, 48, 46, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx - 24, cy - 2); ctx.lineTo(sx + 24, cy - 2);
  ctx.moveTo(sx - 24, cy + 12); ctx.lineTo(sx + 24, cy + 12);
  ctx.moveTo(sx, cy - 18); ctx.lineTo(sx, cy + 28);
  ctx.stroke();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(sx - 20, cy + 6, 40, 22);
  // Arms: one reaching forward, one holding the carving knife when chasing.
  ctx.strokeStyle = PALETTE.farmerSkin;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(sx + 18, cy - 8); ctx.lineTo(sx + 44, cy + 6);
  ctx.stroke();
  if (f.state === 'chase' || f.state === 'suspicious') {
    ctx.beginPath();
    ctx.moveTo(sx - 18, cy - 8); ctx.lineTo(sx - 40, cy - 26);
    ctx.stroke();
    // Carving knife glint.
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx - 40, cy - 26); ctx.lineTo(sx - 62, cy - 52);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ellipse(ctx, sx - 62, cy - 52, 4, 4);
  }
  // Head + beard + straw hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  ellipse(ctx, sx, cy - 32, 16, 15);
  ctx.fillStyle = '#e5e7eb';
  ellipse(ctx, sx + 4, cy - 20, 12, 8);
  // Angry eyes.
  ctx.fillStyle = '#111';
  ellipse(ctx, sx + 6, cy - 36, 2.4, 2.4);
  ellipse(ctx, sx + 14, cy - 36, 2.4, 2.4);
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx + 2, cy - 42); ctx.lineTo(sx + 10, cy - 39);
  ctx.moveTo(sx + 18, cy - 39); ctx.lineTo(sx + 10, cy - 42);
  ctx.stroke();
  // Straw hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ellipse(ctx, sx, cy - 44, 26, 7);
  ctx.beginPath();
  ctx.moveTo(sx - 14, cy - 44);
  ctx.quadraticCurveTo(sx, cy - 66, sx + 14, cy - 44);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Alert state label above the farmer.
  if (f.state === 'chase') {
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', sx, cy - 76);
  } else if (f.state === 'suspicious') {
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', sx, cy - 76);
  } else if (f.state === 'search') {
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('…where did he go?', sx, cy - 76);
  }
}

// Falling and thrown knives.
export function drawKnives(ctx, game) {
  for (const k of game.hazards.falling) {
    const sx = screenXFor(game, k.x);
    if (sx < -60 || sx > VIEW_W + 60) continue;
    const ky = GROUND_Y - k.y;
    ctx.save();
    ctx.translate(sx, ky);
    ctx.rotate(Math.sin(k.wobble + game.time * 2) * 0.08);
    ctx.fillStyle = PALETTE.knife;
    ctx.beginPath();
    ctx.moveTo(0, -34); ctx.lineTo(9, 6); ctx.lineTo(-9, 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(-4, 6, 8, 16);
    if (!k.stuck) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(0, -38); ctx.stroke();
    }
    ctx.restore();
  }
  for (const k of game.hazards.thrown) {
    const sx = screenXFor(game, k.x);
    if (sx < -80 || sx > VIEW_W + 80) continue;
    const ky = GROUND_Y - k.y;
    ctx.save();
    ctx.translate(sx, ky);
    ctx.rotate(k.spin);
    ctx.fillStyle = PALETTE.knife;
    ctx.fillRect(-23, -3, 34, 6);
    ctx.beginPath();
    ctx.moveTo(11, -3); ctx.lineTo(23, 0); ctx.lineTo(11, 3);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(-23, -3, 10, 6);
    ctx.restore();
  }
}

// ---- Screens ----

export function drawButton(ctx, b, hover) {
  ctx.fillStyle = hover ? '#f59e0b' : '#b45309';
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#fff7ed';
  ctx.lineWidth = 2;
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.stroke();
  ctx.fillStyle = '#fff7ed';
  ctx.font = (b.small ? 'bold 18px' : 'bold 22px') + ' system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

function drawTitleCard(ctx, game, hoverBtn) {
  // Dawn farmyard behind the title, with Gus front and center.
  drawSky(ctx, game);
  drawGround(ctx, game);
  drawHaystack(ctx, game, { x: game.turkey.dist + 620, w: 150 });
  drawTurkey(ctx, { ...game, turkey: { ...game.turkey, dist: game.turkey.dist, y: 0, onGround: true, runPhase: 0.6, dashTime: 0, hurtFlash: 0, hidden: false } });

  ctx.fillStyle = 'rgba(20, 12, 6, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('GOBBLE DASH', VIEW_W / 2, 150);
  ctx.fillStyle = '#fff7ed';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('The Great Thanksgiving Escape', VIEW_W / 2, 200);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.fillText('Gus the turkey is on the menu. Run the farmyard, slip the barn,', VIEW_W / 2, 244);
  ctx.fillText('dodge the oven and the carving knife — and make it to the woods.', VIEW_W / 2, 270);

  const best = game.best;
  if (best.score > 0 || best.distance > 0) {
    ctx.fillStyle = '#fff7ed';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(
      `BEST: ${best.score.toLocaleString()} pts  ·  ${Math.floor(best.distance)} px run` +
      (best.escaped ? '  ·  ESCAPED ONCE — stage select unlocked!' : ''),
      VIEW_W / 2, 312,
    );
  }

  const buttons = [
    makeButton(490, 350, 300, 56, '▶  PLAY', 'play', { hot: true }),
    makeButton(490, 418, 300, 56, 'HOW TO PLAY', 'howto'),
    makeButton(490, 486, 300, 56, 'STAGE SELECT', 'stages'),
    makeButton(490, 554, 300, 56, game.muted ? '🔇  SOUND: OFF' : '🔊  SOUND: ON', 'mute'),
  ];
  for (const b of buttons) drawButton(ctx, b, hoverBtn === b);
  ctx.fillStyle = 'rgba(255, 247, 237, 0.8)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Arrows / A D to run · Space to jump · Shift to dash · S to hide in hay · P pause · M mute', VIEW_W / 2, 660);
  ctx.fillText('3 stages · farmer AI · knives, traps & ovens · corn, feathers & gravy', VIEW_W / 2, 686);
  return buttons;
}

function drawHowTo(ctx, hoverBtn) {
  ctx.fillStyle = 'rgba(20, 12, 6, 0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('HOW TO PLAY', VIEW_W / 2, 90);
  ctx.fillStyle = '#fff7ed';
  ctx.font = '20px system-ui, sans-serif';
  const lines = [
    'You are Gus, a turkey who refuses to be Thanksgiving dinner.',
    '',
    '← → / A D — run (keep moving: the farmer never stops)',
    'SPACE / W / ↑ — jump over traps, knives and oven mouths',
    'SHIFT — dash (watch the cooldown bar)',
    '↓ / S — HIDE in a haystack: breaks the farmer’s line of sight',
    'P / ESC — pause ·  M — mute ·  R — restart',
    '',
    'Corn is +50. A golden feather is +1 life (max 3).',
    'A gravy boat slows the whole world down for 4 seconds.',
    'The farmer patrols, gets suspicious, CHASES, then searches',
    'the last place he saw you. Three stages — farmyard, barn,',
    'kitchen — then the woods. Get caught 3 times and it’s dinner.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 150 + i * 32));
  const buttons = [makeButton(490, 640, 300, 56, '←  BACK', 'title')];
  for (const b of buttons) drawButton(ctx, b, hoverBtn === b);
  return buttons;
}

function drawStageSelect(ctx, game, hoverBtn) {
  ctx.fillStyle = 'rgba(20, 12, 6, 0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('STAGE SELECT', VIEW_W / 2, 110);
  ctx.fillStyle = '#fff7ed';
  ctx.font = '20px system-ui, sans-serif';
  if (!game.best.escaped) {
    ctx.fillText('Finish the escape once to unlock stages 2 and 3.', VIEW_W / 2, 160);
  } else {
    ctx.fillText('You escaped once — pick any stage to start from.', VIEW_W / 2, 160);
  }
  const buttons = [];
  const defs = [
    { label: '1 — FARMYARD', sub: 'knives fall, traps snap', locked: false },
    { label: '2 — THE BARN', sub: 'rope snares, faster farmer', locked: !game.best.escaped },
    { label: '3 — THE KITCHEN', sub: 'hot ovens, thrown knives', locked: !game.best.escaped },
  ];
  defs.forEach((d, i) => {
    const y = 220 + i * 110;
    const b = makeButton(390, y, 500, 64, d.label + (d.locked ? '  🔒' : ''), d.locked ? 'locked' : 'stage' + (i + 1));
    buttons.push(b);
    drawButton(ctx, b, hoverBtn === b);
    ctx.fillStyle = 'rgba(255, 247, 237, 0.85)';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(d.sub, VIEW_W / 2, y + 88);
  });
  const back = makeButton(490, 580, 300, 56, '←  BACK', 'title');
  buttons.push(back);
  drawButton(ctx, back, hoverBtn === back);
  return buttons;
}

function drawPause(ctx, hoverBtn) {
  ctx.fillStyle = 'rgba(20, 12, 6, 0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, 260);
  ctx.fillStyle = '#fff7ed';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Gus is holding his breath. The farmer is not.', VIEW_W / 2, 306);
  const buttons = [
    makeButton(490, 360, 300, 56, 'RESUME', 'resume', { hot: true }),
    makeButton(490, 428, 300, 56, 'RESTART RUN', 'restart'),
    makeButton(490, 496, 300, 56, 'QUIT TO TITLE', 'title'),
  ];
  for (const b of buttons) drawButton(ctx, b, hoverBtn === b);
  return buttons;
}

function drawEnd(ctx, game, escaped, hoverBtn) {
  if (escaped) {
    // Woods at dusk: Gus free.
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, '#1e3a2f');
    g.addColorStop(0.6, '#2d5a3d');
    g.addColorStop(1, '#1a2e22');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#14532d';
    for (let i = 0; i < 8; i++) {
      const tx = 60 + i * 170;
      ctx.beginPath();
      ctx.moveTo(tx, GROUND_Y);
      ctx.lineTo(tx + 55, GROUND_Y - 260);
      ctx.lineTo(tx + 110, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#166534';
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    // Gus celebrating in the woods.
    drawTurkey(ctx, { ...game, turkey: { ...game.turkey, y: 0, onGround: true, runPhase: 1.2, dashTime: 0, hurtFlash: 0, hidden: false } });
  } else {
    // The farmer's kitchen, dim and ominous.
    ctx.fillStyle = '#2a1210';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(VIEW_W / 2, 300, 180, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.arc(VIEW_W / 2, 300, 130, 0, Math.PI * 2);
    ctx.fill();
    // A carving knife and fork crossed over the plate.
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(VIEW_W / 2 - 120, 200); ctx.lineTo(VIEW_W / 2 + 120, 400);
    ctx.moveTo(VIEW_W / 2 + 120, 200); ctx.lineTo(VIEW_W / 2 - 120, 400);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(20, 12, 6, 0.5)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  if (escaped) {
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 76px system-ui, sans-serif';
    ctx.fillText('ESCAPED!', VIEW_W / 2, 170);
    ctx.fillStyle = '#fff7ed';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('Gus made it to the woods. No dinner today.', VIEW_W / 2, 220);
  } else {
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 76px system-ui, sans-serif';
    ctx.fillText('CAUGHT!', VIEW_W / 2, 170);
    ctx.fillStyle = '#fff7ed';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText(game.caughtReason || 'The farmer caught Gus. Thanksgiving is on.', VIEW_W / 2, 220);
  }
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`SCORE  ${game.score.toLocaleString()}`, VIEW_W / 2, 300);
  ctx.fillStyle = '#fff7ed';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(
    `Distance ${Math.floor(game.distance).toLocaleString()} px  ·  Corn ${game.corn}  ·  Stage ${game.stage + 1}/3  ·  Time ${Math.floor(game.time)}s`,
    VIEW_W / 2, 340,
  );
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(
    `BEST  ${game.best.score.toLocaleString()} pts  ·  ${Math.floor(game.best.distance).toLocaleString()} px` +
    (game.best.escaped ? '  ·  ESCAPED' : ''),
    VIEW_W / 2, 376,
  );
  const buttons = [
    makeButton(390, 440, 240, 56, '↻  RESTART (R)', 'restart', { hot: true }),
    makeButton(650, 440, 240, 56, 'TITLE', 'title'),
  ];
  for (const b of buttons) drawButton(ctx, b, hoverBtn === b);
  return buttons;
}

// Stage-clear card flashed over play.
function drawStageCard(ctx, game) {
  const cfg = STAGES[game.stage];
  ctx.fillStyle = 'rgba(20, 12, 6, 0.72)';
  ctx.fillRect(0, 240, VIEW_W, 190);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(cfg.title, VIEW_W / 2, 310);
  ctx.fillStyle = '#fff7ed';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(cfg.subtitle, VIEW_W / 2, 352);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`STAGE BONUS  +${500 * game.stage}`, VIEW_W / 2, 396);
}

// ---- Main draw entry ----

export function drawGame(ctx, game, hoverBtn) {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake * 14, (Math.random() - 0.5) * game.shake * 10);
  }

  if (game.state === 'title') {
    const buttons = drawTitleCard(ctx, game, hoverBtn);
    ctx.restore();
    return buttons;
  }
  if (game.state === 'howto') {
    drawSky(ctx, game);
    drawGround(ctx, game);
    const buttons = drawHowTo(ctx, hoverBtn);
    ctx.restore();
    return buttons;
  }
  if (game.state === 'stages') {
    drawSky(ctx, game);
    drawGround(ctx, game);
    const buttons = drawStageSelect(ctx, game, hoverBtn);
    ctx.restore();
    return buttons;
  }
  if (game.state === 'caught') {
    const buttons = drawEnd(ctx, game, false, hoverBtn);
    ctx.restore();
    return buttons;
  }
  if (game.state === 'escaped') {
    const buttons = drawEnd(ctx, game, true, hoverBtn);
    ctx.restore();
    return buttons;
  }

  // Playing or paused: the world.
  drawSky(ctx, game);
  for (const h of game.haystacks) drawHaystack(ctx, game, h);
  for (const o of game.hazards.ovens) drawOven(ctx, game, o);
  for (const t of game.hazards.traps) drawTrap(ctx, game, t);
  drawGround(ctx, game);
  for (const c of game.collectibles) drawCollectible(ctx, game, c);
  drawKnives(ctx, game);
  drawFarmer(ctx, game);
  drawTurkey(ctx, game);

  if (game.state === 'paused') {
    const buttons = drawPause(ctx, hoverBtn);
    ctx.restore();
    return buttons;
  }
  if (game.stageCardT > 0) drawStageCard(ctx, game);
  ctx.restore();
  return [];
}

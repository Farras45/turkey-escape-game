// Gobble Dash — Gus the turkey, the player.
// One job: Gus's movement, jumping, dashing, hiding, and getting hurt.

import {
  GRAVITY, RUN_SPEED, DASH_SPEED, DASH_TIME, DASH_COOLDOWN,
  JUMP_SPEED, GROUND_Y, MAX_LIVES,
} from './config.js';

export function createTurkey() {
  return {
    // World distance (px) run so far; screen x is fixed by the camera.
    dist: 0,
    // Vertical offset above the ground (px). 0 = feet on the ground.
    y: 0,
    vy: 0,
    w: 62,
    h: 54,
    onGround: true,
    facing: 1,
    dashTime: 0,
    dashCooldown: 0,
    hidden: false,
    hidingIn: null, // haystack/bush the turkey is hiding in, or null
    invuln: 0, // seconds of post-hit invulnerability
    hurtFlash: 0,
    lives: MAX_LIVES,
    stepTimer: 0,
    runPhase: 0,
    gobbleTimer: 2.5,
  };
}

// The turkey's screen-space bounding box (for hazard / collectible tests).
export function turkeyRect(turkey, screenX) {
  return {
    x: screenX - turkey.w / 2,
    y: GROUND_Y - turkey.y - turkey.h,
    w: turkey.w,
    h: turkey.h,
  };
}

export function updateTurkey(turkey, input, dt, sfx, hidingSpot) {
  // Timers.
  if (turkey.invuln > 0) turkey.invuln -= dt;
  if (turkey.hurtFlash > 0) turkey.hurtFlash -= dt;
  if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
  turkey.gobbleTimer -= dt;
  if (turkey.gobbleTimer <= 0) {
    turkey.gobbleTimer = 2.2 + Math.random() * 2.4;
    if (sfx) sfx.gobble();
  }

  // Hiding: hold Down/S while standing inside a haystack or bush.
  const wantHide = input.down && hidingSpot && turkey.onGround;
  turkey.hidden = !!wantHide;
  turkey.hidingIn = wantHide ? hidingSpot : null;

  // Horizontal movement. A hidden turkey stays put.
  let speed = 0;
  if (!turkey.hidden) {
    if (input.right) speed = RUN_SPEED;
    else if (input.left) speed = -RUN_SPEED * 0.7;
    if (speed !== 0) turkey.facing = speed > 0 ? 1 : -1;
  }

  // Dash: a burst of speed with a cooldown, shown on the HUD.
  if (input.dashPressed && turkey.dashCooldown <= 0 && !turkey.hidden) {
    turkey.dashTime = DASH_TIME;
    turkey.dashCooldown = DASH_COOLDOWN;
    if (sfx) sfx.dash();
  }
  if (turkey.dashTime > 0) {
    turkey.dashTime -= dt;
    speed = (speed >= 0 ? 1 : -1) * DASH_SPEED;
    if (speed === 0) speed = DASH_SPEED;
  }

  turkey.dist += speed * dt;
  if (turkey.dist < 0) turkey.dist = 0;

  // Jump.
  if (input.jumpPressed && turkey.onGround && !turkey.hidden) {
    turkey.vy = JUMP_SPEED;
    turkey.onGround = false;
    if (sfx) sfx.jump();
  }

  // Gravity.
  if (!turkey.onGround) {
    turkey.vy -= GRAVITY * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y <= 0) {
      turkey.y = 0;
      turkey.vy = 0;
      turkey.onGround = true;
    }
  }

  // Run-cycle animation + footstep sounds.
  if (turkey.onGround && speed !== 0) {
    turkey.runPhase += dt * Math.abs(speed) * 0.045;
    turkey.stepTimer -= dt;
    if (turkey.stepTimer <= 0) {
      turkey.stepTimer = 0.28;
      if (sfx) sfx.step();
    }
  }
}

export function hurtTurkey(turkey, sfx) {
  if (turkey.invuln > 0) return false;
  turkey.lives -= 1;
  turkey.invuln = 1.6;
  turkey.hurtFlash = 0.9;
  turkey.hidden = false;
  turkey.hidingIn = null;
  if (sfx) sfx.hurt();
  return true;
}

export function healTurkey(turkey) {
  if (turkey.lives < MAX_LIVES) {
    turkey.lives += 1;
    return true;
  }
  return false;
}

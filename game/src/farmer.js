// Gobble Dash — the farmer, Gus's pursuer.
// One job: the farmer AI — patrol, suspicious, chase, search, corner —
// plus the alert meter that drives it. He never teleports: he runs.

import { GROUND_Y, STAGES } from './config.js';

// Farmer states.
export const FARMER_PATROL = 'patrol';
export const FARMER_SUSPICIOUS = 'suspicious';
export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';

export function createFarmer() {
  return {
    // World distance (px). He starts 520 px behind Gus.
    dist: -520,
    y: 0,
    w: 58,
    h: 96,
    state: FARMER_PATROL,
    alert: 0, // 0..100, visible on the HUD
    stateTime: 0,
    searchX: 0, // world distance of the last-seen spot
    searchDir: 1,
    throwTimer: 2.0,
    runPhase: 0,
    spotted: false, // true the frame the alert crosses into chase
    speed: 0,
  };
}

export function farmerSpeedFor(farmer, stage) {
  const cfg = STAGES[stage];
  switch (farmer.state) {
    case FARMER_CHASE: return cfg.farmerChase;
    case FARMER_SUSPICIOUS: return 265;
    case FARMER_SEARCH: return 170;
    default: return 205;
  }
}

// Can the farmer see Gus right now? Line of sight breaks when Gus hides
// in a haystack/bush, when Gus is far ahead, or while the farmer searches.
export function farmerCanSee(farmer, turkey, gap) {
  if (turkey.hidden) return false;
  if (gap > 760) return false;
  if (gap < 0) return false; // Gus got behind him: he lost the trail
  return true;
}

export function updateFarmer(farmer, turkey, dt, stage, sfx) {
  farmer.stateTime += dt;
  const cfg = STAGES[stage];
  const gap = turkey.dist - farmer.dist;
  const sees = farmerCanSee(farmer, turkey, gap);

  // Alert meter: rises fast on a clear sighting, falls when Gus is hidden
  // or far away. Hiding is the counter-play to a chase.
  if (sees) farmer.alert += 34 * dt;
  else farmer.alert -= (turkey.hidden ? 26 : 13) * dt;
  if (farmer.alert > 100) farmer.alert = 100;
  if (farmer.alert < 0) farmer.alert = 0;

  farmer.spotted = false;
  const prevState = farmer.state;

  if (farmer.state === FARMER_PATROL || farmer.state === FARMER_SUSPICIOUS) {
    if (farmer.alert >= 70) {
      farmer.state = FARMER_CHASE;
      farmer.spotted = true;
      farmer.stateTime = 0;
      if (sfx) sfx.alert();
    } else if (farmer.alert >= 38) {
      farmer.state = FARMER_SUSPICIOUS;
    } else {
      farmer.state = FARMER_PATROL;
    }
  } else if (farmer.state === FARMER_CHASE) {
    if (farmer.alert < 28) {
      // Lost him: go search the last place Gus was seen.
      farmer.state = FARMER_SEARCH;
      farmer.searchX = turkey.dist;
      farmer.searchDir = 1;
      farmer.stateTime = 0;
      if (sfx) sfx.lost();
    }
  } else if (farmer.state === FARMER_SEARCH) {
    // Sweep back and forth around the last-seen spot, then give up.
    if (farmer.stateTime > cfg.farmerSearch) {
      farmer.state = FARMER_PATROL;
      farmer.alert = 8;
      farmer.stateTime = 0;
    }
  }

  // Movement.
  let speed = farmerSpeedFor(farmer, stage);
  if (farmer.state === FARMER_SEARCH) {
    // Pace around the last-seen spot.
    const target = farmer.searchX + farmer.searchDir * 130;
    const diff = target - farmer.dist;
    if (Math.abs(diff) < 12) farmer.searchDir *= -1;
    speed = diff > 0 ? Math.abs(speed) : -Math.abs(speed);
  } else if (farmer.state === FARMER_PATROL) {
    // Patrol keeps a slow closing pace so dawdling is punished.
    speed = Math.abs(speed);
  } else {
    speed = Math.abs(speed);
  }
  farmer.speed = speed;
  farmer.dist += speed * dt;
  farmer.runPhase += dt * Math.abs(speed) * 0.05;

  // The farmer never falls behind the start of the world.
  if (farmer.dist < -700) farmer.dist = -700;

  // Throw timer: armed only while chasing and close enough.
  if (farmer.state === FARMER_CHASE && gap > 0 && gap < 560) {
    farmer.throwTimer -= dt;
  } else {
    farmer.throwTimer = Math.max(farmer.throwTimer, 0.4);
  }

  return prevState !== farmer.state;
}

// Gap in px between Gus and the farmer. Caught when it closes to a grab.
export function farmerGap(farmer, turkey) {
  return turkey.dist - farmer.dist;
}

export function farmerCatches(farmer, turkey) {
  return farmerGap(farmer, turkey) < 58 && turkey.invuln <= 0;
}

// The farmer's screen-space bounding box.
export function farmerRect(farmer, screenX) {
  return {
    x: screenX - farmer.w / 2,
    y: GROUND_Y - farmer.y - farmer.h,
    w: farmer.w,
    h: farmer.h,
  };
}

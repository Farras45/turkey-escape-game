// Gobble Dash — hazards: falling carving knives, knives the farmer throws,
// oven heat zones (Kitchen stage), and traps (bear traps, rope snares).
// One job: spawn, move, and test every danger. No hazard knows the farmer.

import { GROUND_Y, STAGES, VIEW_W } from './config.js';

export function createHazards() {
  return {
    falling: [], // {x (world dist), y (height above ground), vy, stuck, stuckT}
    thrown: [], // {x, y, vx, vy, spin}
    traps: [], // {x, kind: 'bear'|'snare', armed, sprung}
    ovens: [], // {x, w, heat} — Kitchen stage heat zones
    knifeTimer: 1.2,
    nextTrapAt: 1500,
    nextOvenAt: 12600,
  };
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Deterministic trap / oven layout for a stage, from the run seed.
export function layoutStageHazards(hazards, stage, seed) {
  const rand = mulberry32(seed * 31 + stage * 977 + 13);
  const start = stage * 6000;
  const cfg = STAGES[stage];
  const traps = [];
  let x = start + 1400 + rand() * 500;
  while (x < start + cfg.length - 700) {
    traps.push({ x, kind: stage === 0 ? 'bear' : 'snare', armed: true, sprung: false });
    x += cfg.trapEvery + rand() * 700;
  }
  hazards.traps.push(...traps);
  if (stage === 2) {
    // Kitchen ovens: three glowing heat zones Gus must jump or dash past.
    const ovens = [];
    let ox = start + 1500;
    for (let i = 0; i < 3; i++) {
      ovens.push({ x: ox, w: 150 + rand() * 60, heat: 1 });
      ox += 1500 + rand() * 500;
    }
    hazards.ovens.push(...ovens);
  }
}

export function spawnFallingKnife(hazards, aheadDist, seedJitter) {
  hazards.falling.push({
    x: aheadDist + 260 + seedJitter * 320,
    y: 760,
    vy: 0,
    stuck: false,
    stuckT: 0,
    wobble: seedJitter * 6.28,
  });
}

export function spawnThrownKnife(hazards, fromX, fromY) {
  hazards.thrown.push({
    x: fromX, y: fromY, vx: 560, vy: 60, spin: 0, w: 46, h: 12,
  });
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function updateHazards(hazards, game, dt, sfx) {
  const stage = game.stage;
  const cfg = STAGES[stage];

  // Falling knives rain ahead of Gus, faster in later stages.
  // Uses the game's seeded RNG so ?shot= renders are deterministic.
  hazards.knifeTimer -= dt;
  if (hazards.knifeTimer <= 0) {
    hazards.knifeTimer = cfg.knifeEvery * (0.8 + game.rand() * 0.5);
    spawnFallingKnife(hazards, game.turkey.dist + 700, game.rand());
    if (sfx) sfx.whoosh();
  }

  // Falling knives accelerate down, stick in the ground, then fade.
  for (const k of hazards.falling) {
    if (!k.stuck) {
      k.vy += 2600 * dt;
      k.y -= k.vy * dt;
      if (k.y <= 26) {
        k.y = 26;
        k.stuck = true;
        k.stuckT = 0;
        if (sfx) sfx.thud();
      }
    } else {
      k.stuckT += dt;
    }
  }
  hazards.falling = hazards.falling.filter(
    (k) => k.x > game.turkey.dist - 900 && (!k.stuck || k.stuckT < 2.5),
  );

  // Thrown knives fly flat from the farmer toward Gus.
  for (const k of hazards.thrown) {
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    k.vy -= 500 * dt; // slight arc
    k.spin += dt * 14;
    if (k.y < 10) k.y = 10;
  }
  hazards.thrown = hazards.thrown.filter((k) => k.x < game.turkey.dist + 1400 && k.x > game.turkey.dist - 600);

  // Traps spring shut when Gus runs over one.
  for (const t of hazards.traps) {
    if (!t.armed) continue;
    const dx = game.turkey.dist - t.x;
    if (Math.abs(dx) < 34 && game.turkey.onGround && game.turkey.y < 30) {
      t.armed = false;
      t.sprung = true;
      game.trapHit = t;
    }
  }
}

// Test all hazard collisions against Gus this step.
// Returns 'knife' | 'trap' | 'oven' | null.
export function hazardHit(hazards, game, screenXFor) {
  const turkey = game.turkey;
  const tr = {
    x: screenXFor(turkey.dist) - turkey.w / 2,
    y: GROUND_Y - turkey.y - turkey.h,
    w: turkey.w,
    h: turkey.h,
  };
  if (turkey.invuln > 0 || turkey.hidden) return null;

  for (const k of hazards.falling) {
    const kr = { x: screenXFor(k.x) - 8, y: GROUND_Y - k.y - 56, w: 16, h: 56 };
    if (rectsOverlap(tr, kr)) return 'knife';
  }
  for (const k of hazards.thrown) {
    const kr = { x: screenXFor(k.x) - 23, y: GROUND_Y - k.y - 6, w: 46, h: 12 };
    if (rectsOverlap(tr, kr)) return 'knife';
  }
  for (const t of hazards.traps) {
    if (t.sprung) {
      const sr = { x: screenXFor(t.x) - 30, y: GROUND_Y - 26, w: 60, h: 26 };
      if (rectsOverlap(tr, sr)) return 'trap';
    }
  }
  if (game.stage === 2) {
    for (const o of hazards.ovens) {
      const or = { x: screenXFor(o.x) - o.w / 2, y: GROUND_Y - 84, w: o.w, h: 84 };
      // Heat hurts only while Gus is low over the oven mouth.
      if (turkey.y < 70 && rectsOverlap(tr, or)) return 'oven';
    }
  }
  return null;
}

export { VIEW_W };

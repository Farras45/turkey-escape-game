// Gobble Dash — the world: stages, layouts, collectibles, score, records.
// One job: own the whole game state and the rules that move it between stages.

import { STAGES, STAGE_STARTS, stageAt, ESCAPE_DISTANCE, MAX_LIVES } from './config.js';
import { createTurkey, updateTurkey, hurtTurkey, turkeyRect } from './turkey.js';
import { createFarmer, updateFarmer, farmerCatches, farmerRect } from './farmer.js';
import {
  createHazards, layoutStageHazards, updateHazards, hazardHit, spawnThrownKnife,
} from './hazards.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function loadBest() {
  try {
    const raw = window.localStorage.getItem('gobble-dash-best');
    if (!raw) return { score: 0, distance: 0, escaped: false };
    const parsed = JSON.parse(raw);
    return {
      score: parsed.score || 0,
      distance: parsed.distance || 0,
      escaped: !!parsed.escaped,
    };
  } catch (err) {
    return { score: 0, distance: 0, escaped: false };
  }
}

export function saveBest(best) {
  try {
    window.localStorage.setItem('gobble-dash-best', JSON.stringify(best));
  } catch (err) { /* storage unavailable: records just do not persist */ }
}

export function createGame(seed, startStage) {
  const rand = mulberry32(seed || 20261127);
  const startDist = startStage ? STAGE_STARTS[startStage] : 0;
  const game = {
    seed: seed || 20261127,
    rand,
    state: 'title', // title | howto | stages | playing | paused | caught | escaped
    prevState: 'title',
    turkey: createTurkey(),
    farmer: createFarmer(),
    hazards: createHazards(),
    collectibles: [], // {x, y, kind: 'corn'|'feather'|'gravy', taken}
    haystacks: [], // {x, w} hiding spots
    score: 0,
    corn: 0,
    bonusScore: 0,
    distance: startDist,
    stage: startStage || 0,
    stageCardT: 0,
    stageCardShown: [false, false, false],
    time: 0,
    slowmo: 0, // gravy-boat slow motion timer
    slowmoFactor: 1,
    message: '',
    messageT: 0,
    caughtReason: '',
    best: loadBest(),
    trapHit: null,
    shake: 0,
    flashRed: 0,
    runId: 0,
  };
  game.turkey.dist = startDist;
  game.farmer.dist = startDist - 520;
  game.distance = startDist;

  // Lay out all three stages up front so the world is deterministic.
  for (let s = 0; s < 3; s++) layoutStageHazards(game.hazards, s, game.seed);

  // Haystacks and bushes: hiding spots, one every ~900 px.
  const hayRand = mulberry32(game.seed * 7 + 5);
  for (let x = 900; x < ESCAPE_DISTANCE - 500; x += 850 + hayRand() * 500) {
    game.haystacks.push({ x, w: 120 + hayRand() * 60 });
  }

  // Corn lines: arcs of 3–5 cobs, plus the occasional golden feather
  // and gravy boat. Corn is the economy: it buys score, feathers buy lives.
  const cornRand = mulberry32(game.seed * 13 + 101);
  for (let x = 700; x < ESCAPE_DISTANCE - 300; x += 380 + cornRand() * 260) {
    const n = 3 + Math.floor(cornRand() * 3);
    for (let i = 0; i < n; i++) {
      game.collectibles.push({
        x: x + i * 46,
        y: 26 + Math.sin((i / Math.max(1, n - 1)) * Math.PI) * 90,
        kind: 'corn',
        taken: false,
        bob: cornRand() * 6.28,
      });
    }
    if (cornRand() < 0.12) {
      game.collectibles.push({ x: x + 260, y: 150, kind: 'feather', taken: false, bob: 0 });
    }
    if (cornRand() < 0.09) {
      game.collectibles.push({ x: x + 320, y: 40, kind: 'gravy', taken: false, bob: 0 });
    }
  }

  return game;
}

// Screen x for a world distance, given the camera follows Gus.
export function screenXFor(game, worldDist) {
  return 260 + (worldDist - game.turkey.dist);
}

export function hidingSpotAt(game) {
  const t = game.turkey;
  if (!t.onGround) return null;
  for (const h of game.haystacks) {
    if (Math.abs(t.dist - h.x) < h.w / 2) return h;
  }
  return null;
}

export function stageBonus(stage) {
  return 500 * (stage + 1);
}

// Called every step while playing: stage changes, scoring, pickups.
export function updateWorld(game, dt, sfx) {
  const turkey = game.turkey;
  game.time += dt;
  game.distance = Math.max(game.distance, turkey.dist);

  // Score: distance run + corn. Distance pays 1 point per 10 px.
  game.score = Math.floor(game.distance / 10) + game.corn * 50 + game.bonusScore;

  // Stage transitions: crossing a boundary pays a bonus and shows a card.
  const nowStage = stageAt(turkey.dist);
  if (nowStage !== game.stage) {
    game.stage = nowStage;
    game.bonusScore += stageBonus(nowStage - 1);
    game.stageCardT = 2.2;
    game.stageCardShown[nowStage] = true;
    // The farmer loses the trail a little at every stage change.
    game.farmer.dist = turkey.dist - 620;
    game.farmer.alert = Math.max(10, game.farmer.alert * 0.4);
    game.farmer.state = 'patrol';
    game.message = STAGES[nowStage].title;
    game.messageT = 2.2;
    if (sfx) sfx.stageClear();
  }
  if (game.stageCardT > 0) game.stageCardT -= dt;
  if (game.messageT > 0) game.messageT -= dt;

  // Slow motion from the gravy boat.
  if (game.slowmo > 0) {
    game.slowmo -= dt;
    game.slowmoFactor = 0.45;
  } else {
    game.slowmoFactor = 1;
  }

  // Pickups.
  for (const c of game.collectibles) {
    if (c.taken) continue;
    const dx = Math.abs(turkey.dist - c.x);
    const dy = Math.abs(turkey.y + 30 - c.y);
    if (dx < 44 && dy < 52) {
      c.taken = true;
      if (c.kind === 'corn') {
        game.corn += 1;
        if (sfx) sfx.pickup();
      } else if (c.kind === 'feather') {
        const healed = turkey.lives < MAX_LIVES;
        if (healed) turkey.lives += 1;
        else game.bonusScore += 200;
        if (sfx) sfx.feather();
        game.message = healed ? 'GOLDEN FEATHER — +1 LIFE!' : 'GOLDEN FEATHER — +200!';
        game.messageT = 1.6;
      } else if (c.kind === 'gravy') {
        game.slowmo = 4;
        if (sfx) sfx.gravy();
        game.message = 'GRAVY BOAT — SLOW MOTION!';
        game.messageT = 1.6;
      }
    }
  }

  // Escape: the far door of the kitchen.
  if (turkey.dist >= ESCAPE_DISTANCE) {
    return 'escaped';
  }
  if (turkey.lives <= 0) return 'caught';
  return null;
}

export function finishRun(game, outcome) {
  const best = game.best;
  let newBest = false;
  if (game.score > best.score) { best.score = game.score; newBest = true; }
  if (game.distance > best.distance) { best.distance = game.distance; newBest = true; }
  if (outcome === 'escaped') best.escaped = true;
  if (newBest) saveBest(best);
  game.best = best;
  return newBest;
}

// One fixed step of real play: turkey, farmer, hazards, collisions, world.
// The live loop and the deterministic screenshot autopilot both call this,
// so a screenshot frame is what real play looks like.
export function stepGame(game, input, dt, sfx) {
  const spot = hidingSpotAt(game);
  game.nearHay = !!spot;
  updateTurkey(game.turkey, input, dt, sfx, spot);
  updateFarmer(game.farmer, game.turkey, dt, game.stage, sfx);

  // The farmer throws a carving knife while chasing and close.
  if (game.farmer.throwTimer <= 0 && game.farmer.state === 'chase') {
    spawnThrownKnife(game.hazards, game.farmer.dist + 40, 90);
    game.farmer.throwTimer = 2.8 + game.rand() * 0.8;
    if (sfx) sfx.whoosh();
  }

  updateHazards(game.hazards, game, dt, sfx);

  const hit = hazardHit(game.hazards, game, (d) => screenXFor(game, d));
  if (hit) {
    const wasHurt = hurtTurkey(game.turkey, sfx);
    if (wasHurt) {
      game.shake = 0.6;
      game.caughtReason =
        hit === 'oven'
          ? 'Gus got roasted by the oven. Thanksgiving is on.'
          : hit === 'trap'
            ? 'Gus stepped in a trap — and the farmer heard it.'
            : 'A carving knife found Gus. Thanksgiving is on.';
    }
  }

  // The farmer grabs Gus when the gap closes.
  if (farmerCatches(game.farmer, game.turkey)) {
    const wasHurt = hurtTurkey(game.turkey, sfx);
    if (wasHurt) {
      game.shake = 0.8;
      game.caughtReason = 'The farmer grabbed Gus by the leg!';
      game.farmer.dist = game.turkey.dist - 520;
      game.farmer.alert = 40;
      game.farmer.state = 'patrol';
    }
  }

  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 1.4);

  const outcome = updateWorld(game, dt, sfx);
  if (outcome === 'caught') {
    game.caughtReason = game.caughtReason || 'Gus ran out of lives. Thanksgiving is on.';
  }
  return outcome;
}

export { turkeyRect, farmerRect };

// Gobble Dash: The Great Thanksgiving Escape — shared tuning and stage data.
// One job: every number the rest of the game agrees on lives here.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const GROUND_Y = 668;
export const PLAYER_SCREEN_X = 260;

export const GRAVITY = 2400;
export const RUN_SPEED = 300;
export const DASH_SPEED = 640;
export const DASH_TIME = 0.32;
export const DASH_COOLDOWN = 2.4;
export const JUMP_SPEED = 880;

export const MAX_LIVES = 3;
export const ESCAPE_DISTANCE = 18000;

// Stage boundaries in world distance (px). Stage 1 Farmyard, 2 Barn, 3 Kitchen.
export const STAGES = [
  {
    id: 0,
    name: 'Farmyard',
    title: 'STAGE 1 — THE FARMYARD',
    subtitle: 'Dawn breaks. The farmer is up, and Gus is on the menu.',
    length: 6000,
    skyTop: '#f7b267',
    skyMid: '#f4845f',
    skyBot: '#f7ede2',
    sun: '#ffd166',
    ground: '#8a5a2b',
    groundTop: '#a4713b',
    accent: '#e07a5f',
    knifeEvery: 1.5,
    trapEvery: 1700,
    cornEvery: 420,
    farmerChase: 345,
    farmerSearch: 7,
  },
  {
    id: 1,
    name: 'Barn',
    title: 'STAGE 2 — THE BARN',
    subtitle: 'Hay bales, rope snares, and nowhere to hide for long.',
    length: 6000,
    skyTop: '#3d2b1f',
    skyMid: '#6b4226',
    skyBot: '#a4713b',
    sun: '#ffd166',
    ground: '#6b4226',
    groundTop: '#8a5a2b',
    accent: '#c1121f',
    knifeEvery: 1.15,
    trapEvery: 1300,
    cornEvery: 380,
    farmerChase: 370,
    farmerSearch: 9,
  },
  {
    id: 2,
    name: 'Kitchen',
    title: 'STAGE 3 — THE KITCHEN',
    subtitle: 'The oven is hot, the knife is sharp, the door is right there.',
    length: 6000,
    skyTop: '#7f1d1d',
    skyMid: '#b45309',
    skyBot: '#f59e0b',
    sun: '#ffb703',
    ground: '#5b3a29',
    groundTop: '#7a5230',
    accent: '#ff6d00',
    knifeEvery: 1.0,
    trapEvery: 1050,
    cornEvery: 340,
    farmerChase: 400,
    farmerSearch: 11,
  },
];

export const STAGE_STARTS = [0, 6000, 12000];

export function stageAt(distance) {
  if (distance >= 12000) return 2;
  if (distance >= 6000) return 1;
  return 0;
}

export function stageProgress(distance) {
  const s = stageAt(distance);
  const start = STAGE_STARTS[s];
  return { stage: s, into: distance - start, length: STAGES[s].length };
}

// Autumn farm palette, shared by every drawing routine.
export const PALETTE = {
  turkeyBody: '#8a5a2b',
  turkeyDark: '#6b4226',
  turkeyLight: '#c68b4e',
  featherRed: '#c1121f',
  featherOrange: '#e07a5f',
  featherGold: '#f4a261',
  beak: '#f4842c',
  wattle: '#c1121f',
  farmerShirt: '#b91c1c',
  farmerOveralls: '#1d4ed8',
  farmerHat: '#d9a441',
  farmerSkin: '#e8b98a',
  hay: '#e9c46a',
  corn: '#ffd166',
  feather: '#ffd166',
  gravy: '#7c4a21',
  knife: '#cbd5e1',
  ovenGlow: '#ff6d00',
  danger: '#ef4444',
  safe: '#22c55e',
  hudBg: 'rgba(20, 12, 6, 0.72)',
  hudText: '#fff7ed',
  hudAccent: '#ffd166',
};

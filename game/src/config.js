// Tuning for The Long Road Home: every number the game balances on lives here,
// so a designer can retune the run without touching the code that plays it.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const GROUND_Y = 600;
export const PLAYER_X = 300;
export const RUN_LENGTH = 3000;
export const BOSS_START = 2700;
export const STEP = 1 / 60;
export const BEST_KEY = 'long-road-home-best';

// Metres the turkey covers for each pixel the world scrolls past.
export const PX_PER_METRE = 12;

// Speed band in pixels per second: the player nudges inside it with A/D.
export const SPEED = { base: 300, min: 210, max: 430, boss: 360 };

// The turkey's body box, standing and sliding.
export const TURKEY = {
  width: 74,
  height: 66,
  slideHeight: 34,
  gravity: 2600,
  jumpVelocity: -880,
  doubleJumpVelocity: -780,
  dashSpeed: 760,
  dashTime: 0.22,
  dashCost: 34,
  sprintRefill: 14,
  invulnTime: 1.3,
};

// The farmer's chase: how close he creeps as the heat meter climbs.
export const FARMER = {
  gapCalm: 190,
  gapHot: 64,
  lungeWindup: 0.7,
  lungeTime: 0.45,
  maxSprintTime: 3.0,
};

// Heat: 0 is a lazy farmer, 100 is a sprinting one.
export const HEAT = {
  hit: 26,
  slowPerSecond: 7,
  mudPerSecond: 12,
  dodgeCool: 6,
  cornCool: 4,
  dashGapCool: 10,
  decayPerSecond: 1.5,
  max: 100,
};

export const SCORE = { perMetre: 10, dodge: 15, corn: 50, feather: 120, pie: 80 };
export const START_HEARTS = 3;
export const MAX_HEARTS = 3;

// Zones of the 3000 m run, in order.
export const ZONES = [
  { name: 'FARMYARD', start: 0, end: 1000, label: 'Farmyard — Day' },
  { name: 'BARN', start: 1000, end: 2000, label: 'Barn — Dusk' },
  { name: 'KITCHEN', start: 2000, end: 2700, label: 'Kitchen — Night' },
  { name: 'ESCAPE', start: 2700, end: 3000, label: 'Boss Chase — Dawn' },
];

export function zoneAt(distance) {
  for (let i = 0; i < ZONES.length; i += 1) {
    if (distance < ZONES[i].end) return ZONES[i];
  }
  return ZONES[ZONES.length - 1];
}

// Forks: the metre marks where the road splits high and low.
export const FORKS = [520, 1480, 2420];

// A mulberry32 seeded random: the same seed plays the same run every time.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickFrom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// Screenshot scenes behind ?shot=title|farm|kitchen|escaped. Each one stages
// the real game state and paints it with the real renderer, so every shot is
// a true render of the game's own code: the farm shot plays forward from a
// fresh world with a simple autopilot, the kitchen shot stages a mid-run
// kitchen state with the farmer closing in, and the escaped shot stages the
// winning end screen.
import { STEP, GROUND_Y } from './config.js';
import { KIND_BALE, KIND_CART, KIND_BEAM, KIND_OVEN, KIND_STEAM, KIND_KNIFE, makeHazard, hazardCounter } from './hazards.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;
const FARM_SECONDS = 20;
const MAX_STEPS = 60 * 120;

/** The autopilot's move for this frame: jump, slide, or run on. */
function autopilotBits(state) {
  let bits = 0;
  let slide = false;
  const player = state.player;
  const px = player.x + 74;
  for (const h of state.hazards) {
    if (h.x < px - 20 || h.x > px + 300) continue;
    const counter = hazardCounter(h.kind);
    const near = h.x - px;
    if (counter === 'jump' && near < 240 && player.grounded) bits |= 16;
    if (counter === 'doublejump') {
      if (near < 260 && player.grounded) bits |= 16;
      else if (near < 150 && player.jumps === 1) bits |= 16;
    }
    if (counter === 'slide' && near < 230) slide = true;
    if (counter === 'time') {
      if (h.kind === KIND_OVEN && h.fire > 0 && near < 230 && player.grounded) bits |= 16;
      if (h.kind === KIND_STEAM && h.jet > 0 && near < 210 && player.grounded) bits |= 16;
      if (h.kind === KIND_KNIFE && near < 200 && player.grounded) bits |= 16;
    }
  }
  // A mud patch ahead is worth a hop over when it is close.
  for (const h of state.hazards) {
    if (h.kind === 'mud' && h.x > px && h.x < px + 200 && player.grounded) bits |= 16;
  }
  return { bits, slide };
}

function stubInput(bits, slide) {
  return {
    takeActions() {
      return bits;
    },
    move() {
      return 0;
    },
    down() {
      return slide;
    },
  };
}

function playForward(world, seconds) {
  const state = world.state;
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps && !state.over; i += 1) {
    const { bits, slide } = autopilotBits(state);
    world.step(SAMPLE, stubInput(bits, slide), true);
  }
}

function stageKitchen(world) {
  const state = world.state;
  state.distance = 2240;
  state.score = 12840;
  state.combo = 5;
  state.bestCombo = 7;
  state.dodges = 41;
  state.hearts = 2;
  state.heat = 82;
  state.sprint = 64;
  state.player.y = GROUND_Y - 66;
  state.player.grounded = true;
  state.hazards = [
    makeHazard(KIND_OVEN, 760, state.rng, 'KITCHEN'),
    makeHazard(KIND_KNIFE, 1020, state.rng, 'KITCHEN'),
    makeHazard(KIND_STEAM, 560, state.rng, 'KITCHEN'),
    makeHazard(KIND_CART, 1180, state.rng, 'KITCHEN'),
  ];
  state.hazards[0].fire = 0.5;
  state.hazards[0].timer = 2.4;
  state.hazards[2].jet = 0.6;
  state.hazards[2].timer = 2.4;
  state.pickups = [
    { kind: 'corn', x: 640, y: GROUND_Y - 120, taken: false },
    { kind: 'corn', x: 696, y: GROUND_Y - 120, taken: false },
    { kind: 'feather', x: 880, y: GROUND_Y - 200, taken: false },
  ];
  state.farmer.gap = 96;
  for (let i = 0; i < 12; i += 1) {
    state.leaves.push({
      x: 100 + i * 100,
      y: 80 + (i % 4) * 90,
      vy: 30,
      sway: i,
      hue: '#e8a13c',
      size: 6,
    });
  }
  return state;
}

function stageEscaped(world) {
  const state = world.state;
  state.distance = 3000;
  state.score = 28460;
  state.combo = 9;
  state.bestCombo = 12;
  state.dodges = 87;
  state.hearts = 2;
  state.heat = 100;
  state.over = true;
  state.escaped = true;
  state.cause = 'escaped';
  return state;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Any other name stages the title.
 */
export function stageShot(name, world) {
  world.reset(7);
  if (name === 'farm') {
    playForward(world, FARM_SECONDS);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'kitchen') {
    stageKitchen(world);
    return { screen: SCREEN_PLAY, best: 12840 };
  }
  if (name === 'escaped') {
    stageEscaped(world);
    return { screen: SCREEN_OVER, best: 28460 };
  }
  // Title: let the farm idle behind the panel for a few seconds.
  for (let i = 0; i < 5 / SAMPLE; i += 1) {
    world.step(SAMPLE, stubInput(0, false), true);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}

export { MAX_STEPS };

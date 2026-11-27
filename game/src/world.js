// The world: distance, zones, the spawn director, branching forks, pickups,
// collisions, scoring and the heat economy. One step advances everything.
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  GROUND_Y,
  PX_PER_METRE,
  RUN_LENGTH,
  BOSS_START,
  SPEED,
  TURKEY,
  HEAT,
  SCORE,
  START_HEARTS,
  MAX_HEARTS,
  FORKS,
  zoneAt,
  createRandom,
  pickFrom,
} from './config.js';
import { ACTION_JUMP, ACTION_DASH } from './input.js';
import { createPlayer, updatePlayer, playerBox, hurtPlayer } from './player.js';
import { createFarmer, updateFarmer } from './farmer.js';
import {
  KIND_FENCE,
  KIND_BALE,
  KIND_CART,
  KIND_BEAM,
  KIND_PUMPKIN,
  KIND_MUD,
  KIND_KNIFE,
  KIND_OVEN,
  KIND_STEAM,
  makeHazard,
  updateHazard,
  hazardBox,
  boxesOverlap,
} from './hazards.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_DODGE = 8;

const PICKUP_CORN = 'corn';
const PICKUP_FEATHER = 'feather';
const PICKUP_PIE = 'pie';

function spawnTable(zoneName) {
  if (zoneName === 'FARMYARD') {
    return [KIND_FENCE, KIND_FENCE, KIND_CART, KIND_PUMPKIN, KIND_MUD, KIND_BALE];
  }
  if (zoneName === 'BARN') {
    return [KIND_KNIFE, KIND_BEAM, KIND_BALE, KIND_CART, KIND_PUMPKIN, KIND_MUD];
  }
  return [KIND_OVEN, KIND_STEAM, KIND_KNIFE, KIND_BEAM, KIND_CART, KIND_BALE];
}

export function createWorld(rng, audio) {
  const state = {
    rng,
    audio,
    time: 0,
    distance: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    hearts: START_HEARTS,
    shield: false,
    heat: 8,
    sprint: 100,
    speed: SPEED.base,
    player: createPlayer(),
    farmer: createFarmer(),
    hazards: [],
    pickups: [],
    feathers: [],
    leaves: [],
    forks: FORKS.map((at) => ({ at, x: null, chosen: null, shown: false })),
    lane: 'ground',
    laneUntil: 0,
    beamY: GROUND_Y - 150,
    beamStart: 0,
    beamEnd: 0,
    nextSpawnAt: 420,
    nextPickupAt: 700,
    inMud: false,
    boss: false,
    shake: 0,
    over: false,
    escaped: false,
    cause: '',
    pendingActions: 0,
    events: [],
    forkPrompt: null,
    forkTimer: 0,
    dodges: 0,
    hits: 0,
    seed: 7,
  };
  state.hurtPlayer = () => hurtPlayer(state);
  // The world object carries bound step/reset so callers pass (dt, input)
  // like a method, not the world itself.
  const world = {
    state,
    reset: (seed) => reset(world, seed),
    step: (dt, input, demo) => step(world, dt, input, demo),
  };
  return world;
}

function reset(world, seed) {
  const { state } = world;
  const rng = createRandom(seed ?? 7);
  const fresh = createWorld(rng, state.audio).state;
  fresh.seed = seed ?? 7;
  fresh.audio = state.audio;
  fresh.hurtPlayer = () => hurtPlayer(fresh);
  Object.keys(state).forEach((key) => delete state[key]);
  Object.assign(state, fresh);
  // A few corn cobs near the start so the first seconds teach pickup.
  for (let i = 0; i < 3; i += 1) {
    state.pickups.push({ kind: PICKUP_CORN, x: 620 + i * 70, y: GROUND_Y - 120, taken: false });
  }
  return state;
}

function spawnHazard(state) {
  const zone = zoneAt(state.distance);
  const table = spawnTable(zone.name);
  const kind = pickFrom(state.rng, table);
  const hazard = makeHazard(kind, CANVAS_WIDTH + 80, state.rng, zone.name);
  // The high fork route runs on a beam: hazards there sit on the beam.
  if (state.lane === 'high' && (kind === KIND_FENCE || kind === KIND_PUMPKIN)) {
    hazard.y = state.beamY - hazard.height;
  }
  state.hazards.push(hazard);
  const gap = 380 + state.rng() * 320 - Math.min(140, state.distance / 20);
  state.nextSpawnAt = state.distance + Math.max(300, gap);
}

function spawnPickup(state) {
  const roll = state.rng();
  let kind = PICKUP_CORN;
  if (roll > 0.93 && state.hearts < MAX_HEARTS) kind = PICKUP_PIE;
  else if (roll > 0.86) kind = PICKUP_FEATHER;
  const high = state.lane === 'high' || state.rng() > 0.6;
  const y = high ? GROUND_Y - 200 : GROUND_Y - 110;
  const x = CANVAS_WIDTH + 60;
  const count = kind === PICKUP_CORN ? 3 : 1;
  for (let i = 0; i < count; i += 1) {
    state.pickups.push({ kind, x: x + i * 56, y, taken: false });
  }
  state.nextPickupAt = state.distance + 260 + state.rng() * 320;
}

function updateForks(state, dt) {
  for (const fork of state.forks) {
    if (fork.chosen !== null) continue;
    const forkX = 420;
    const distToFork = fork.at - state.distance;
    if (distToFork < 26 && distToFork > -6) {
      state.forkPrompt = fork;
      state.forkTimer = 1.6;
      if (!fork.shown) {
        fork.shown = true;
        state.audio.forkDing();
      }
    }
  }
  if (state.forkPrompt) {
    state.forkTimer -= dt;
    const fork = state.forkPrompt;
    const actions = state.pendingActions || 0;
    if (actions & ACTION_JUMP) {
      fork.chosen = 'high';
      state.lane = 'high';
      state.laneUntil = state.distance + 240;
      state.beamStart = state.distance;
      state.beamEnd = state.distance + 240;
      state.forkPrompt = null;
      state.events.push('forkhigh');
    } else if (state.player.sliding) {
      fork.chosen = 'low';
      state.lane = 'low';
      state.laneUntil = state.distance + 240;
      state.forkPrompt = null;
      state.events.push('forklow');
    } else if (state.forkTimer <= 0) {
      fork.chosen = 'low';
      state.lane = 'low';
      state.laneUntil = state.distance + 240;
      state.forkPrompt = null;
    }
  }
  if (state.distance > state.laneUntil && state.lane !== 'ground') {
    state.lane = 'ground';
    state.player.onBeam = false;
  }
  // On the high route the turkey runs on the beam while over its span.
  if (state.lane === 'high' && state.distance >= state.beamStart && state.distance <= state.beamEnd) {
    state.player.onBeam = true;
    state.player.beamY = state.beamY;
  } else if (state.player.onBeam && state.player.grounded) {
    state.player.onBeam = false;
  }
}

function step(world, dt, input, demo) {
  const state = world.state;
  const player = state.player;
  state.events = [];
  state.time += dt;
  state.pendingActions = input ? input.takeActions(ACTION_JUMP | ACTION_DASH) : 0;
  if (state.over) return 0;

  const zone = zoneAt(state.distance);
  state.boss = state.distance >= BOSS_START;

  updateForks(state, dt);

  // The player moves; the world scrolls by the turkey's speed.
  updatePlayer(player, input || { move: () => 0, down: () => false }, dt, state);
  const scroll = player.speed * dt * (player.dashTime > 0 ? 1.9 : 1);
  player.dashTime = Math.max(0, player.dashTime - dt);
  state.sprint = Math.min(100, state.sprint + TURKEY.sprintRefill * dt);
  state.distance += scroll / PX_PER_METRE;
  state.score += (scroll / PX_PER_METRE) * SCORE.perMetre * (1 + state.combo * 0.05);
  state.score = Math.round(state.score * 100) / 100;

  // Heat: creep up when the turkey dawdles, bleed off when it runs clean.
  if (player.speed < SPEED.base * 0.82) {
    state.heat = Math.min(HEAT.max, state.heat + HEAT.slowPerSecond * dt);
  } else {
    state.heat = Math.max(0, state.heat - HEAT.decayPerSecond * dt);
  }
  if (state.boss) {
    state.heat = Math.min(HEAT.max, state.heat + 3.5 * dt);
  }
  updateFarmer(state.farmer, state, dt);
  state.shake = state.heat >= HEAT.max ? 5 : state.farmer.lunging ? 8 : 0;

  // Spawning, faster and denser the further the run goes.
  if (state.distance >= state.nextSpawnAt) spawnHazard(state);
  if (state.distance >= state.nextPickupAt && !state.boss) spawnPickup(state);

  // Hazards advance, telegraph, and leave the screen.
  const box = playerBox(player);
  state.inMud = false;
  for (let i = state.hazards.length - 1; i >= 0; i -= 1) {
    const h = state.hazards[i];
    updateHazard(h, dt, scroll);
    if (h.x < -220) {
      state.hazards.splice(i, 1);
      continue;
    }
    if (h.kind === KIND_MUD && boxesOverlap(box, hazardBox(h))) {
      state.inMud = true;
      state.heat = Math.min(HEAT.max, state.heat + HEAT.mudPerSecond * dt);
    }
    if (h.kind === KIND_OVEN && h.fire > 0 && h.telegraph !== 2) {
      h.telegraph = 2;
      state.audio.ovenRoar();
    }
    if (h.kind === KIND_STEAM && h.jet > 0 && h.telegraph !== 2) {
      h.telegraph = 2;
      state.audio.steam();
    }
    if (h.kind === KIND_KNIFE && Math.abs(Math.sin(h.phase)) > 0.995 && h.telegraph !== 2) {
      h.telegraph = 2;
      state.audio.knifeSwish();
    }
    // A clean pass: the hazard slides behind the turkey untouched.
    if (!h.passed && h.x + (h.width || 60) < player.x - 10) {
      h.passed = true;
      if (h.kind !== KIND_MUD) {
        state.combo += 1;
        state.bestCombo = Math.max(state.bestCombo, state.combo);
        state.dodges += 1;
        state.heat = Math.max(0, state.heat - HEAT.dodgeCool);
        state.score += SCORE.dodge * Math.max(1, state.combo);
        state.events.push('dodge');
      }
    }
    // A hit, unless the turkey is invulnerable, the hazard is harmless now,
    // or this is a demo/attract run where nothing is allowed to hurt.
    if (!demo && player.invuln <= 0 && h.kind !== KIND_MUD) {
      const hb = hazardBox(h);
      if (hb.width > 0 && boxesOverlap(box, hb)) {
        const lost = hurtPlayer(state);
        if (lost) state.hits += 1;
        state.events.push('hit');
        if (state.hearts <= 0) {
          state.over = true;
          state.escaped = false;
          state.cause = 'caught';
          state.audio.stopMusic();
          state.audio.sadTrombone();
          return EVENT_HIT | EVENT_OVER;
        }
        break;
      }
    }
  }

  // Pickups: corn cools the heat, a feather shields, pie heals.
  for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
    const p = state.pickups[i];
    p.x -= scroll;
    if (p.x < -80) {
      state.pickups.splice(i, 1);
      continue;
    }
    if (
      !p.taken &&
      Math.abs(p.x + 20 - (box.x + box.width / 2)) < 44 &&
      Math.abs(p.y + 18 - (box.y + box.height / 2)) < 56
    ) {
      p.taken = true;
      state.pickups.splice(i, 1);
      if (p.kind === PICKUP_CORN) {
        state.score += SCORE.corn;
        state.heat = Math.max(0, state.heat - HEAT.cornCool);
        state.audio.gobble();
      } else if (p.kind === PICKUP_FEATHER) {
        state.shield = true;
        state.score += SCORE.feather;
        state.audio.feather();
      } else if (p.kind === PICKUP_PIE) {
        state.hearts = Math.min(MAX_HEARTS, state.hearts + 1);
        state.score += SCORE.pie;
        state.audio.pickup();
      }
      state.events.push('pickup');
    }
  }

  // Leaves and feather particles drift for atmosphere.
  if (state.leaves.length < 45 && state.rng() < 0.06) {
    state.leaves.push({
      x: CANVAS_WIDTH + 20,
      y: state.rng() * 420,
      vy: 20 + state.rng() * 30,
      sway: state.rng() * Math.PI * 2,
      hue: pickFrom(state.rng, ['#e8a13c', '#c96a2e', '#d94f2b', '#f2c14e']),
      size: 5 + state.rng() * 6,
    });
  }
  for (let i = state.leaves.length - 1; i >= 0; i -= 1) {
    const leaf = state.leaves[i];
    leaf.x -= scroll * 0.4 + 30 * dt;
    leaf.y += leaf.vy * dt;
    leaf.sway += dt * 2;
    if (leaf.x < -30 || leaf.y > CANVAS_HEIGHT) state.leaves.splice(i, 1);
  }
  for (let i = state.feathers.length - 1; i >= 0; i -= 1) {
    const f = state.feathers[i];
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.vy += 300 * dt;
    f.life -= dt;
    if (f.life <= 0) state.feathers.splice(i, 1);
  }

  // The finish line: 3000 m, through the kitchen window, into the dawn.
  // (A demo run never ends: the attract screen idles forever.)
  if (!demo && state.distance >= RUN_LENGTH) {
    state.distance = RUN_LENGTH;
    state.over = true;
    state.escaped = true;
    state.cause = 'escaped';
    state.score += 500 + state.combo * 25;
    state.audio.stopMusic();
    state.audio.victory();
    return EVENT_ESCAPED | EVENT_OVER;
  }

  return state.events.includes('hit') ? EVENT_HIT : 0;
}

export { PICKUP_CORN, PICKUP_FEATHER, PICKUP_PIE };

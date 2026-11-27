// The turkey, Gobble: run, jump, double-jump, slide and dash. The player
// object lives on the world state; this module owns how it moves.
import { GROUND_Y, SPEED, TURKEY } from './config.js';
import { ACTION_JUMP, ACTION_DASH } from './input.js';

export function createPlayer() {
  return {
    x: 300,
    y: GROUND_Y - TURKEY.height,
    vy: 0,
    grounded: true,
    jumps: 0,
    sliding: false,
    slideTime: 0,
    dashTime: 0,
    dashCooldown: 0,
    invuln: 0,
    squash: 0,
    stepPhase: 0,
    speed: SPEED.base,
    onBeam: false,
    beamY: GROUND_Y,
  };
}

// The floor under the turkey's feet: the ground, or a high beam on the
// high fork route. Returns the y of the floor surface.
export function floorY(player) {
  return player.onBeam ? player.beamY : GROUND_Y;
}

export function playerBox(player) {
  const height = player.sliding ? TURKEY.slideHeight : TURKEY.height;
  return {
    x: player.x,
    y: player.y + (TURKEY.height - height),
    width: TURKEY.width,
    height,
  };
}

export function updatePlayer(player, input, dt, state) {
  // Nudge the cruising speed inside its band; mud drags it down too.
  const move = input.move();
  let target = SPEED.base + move * 70;
  if (state.inMud) target *= 0.55;
  if (state.boss) target = SPEED.boss + move * 60;
  player.speed += (target - player.speed) * Math.min(1, dt * 4);
  player.stepPhase += dt * (player.speed / 40);

  // Slide: hold DOWN to duck low beams and carts; it ends on release.
  const wantSlide = input.down() && player.grounded;
  if (wantSlide && !player.sliding) {
    player.sliding = true;
    player.slideTime = 0;
    state.audio.slide();
  }
  if (!wantSlide) player.sliding = false;
  if (player.sliding) player.slideTime += dt;

  // Jump and double-jump, read as one-shot actions so a held key jumps once.
  const actions = state.pendingActions || 0;
  if (actions & ACTION_JUMP) {
    if (player.grounded) {
      player.vy = TURKEY.jumpVelocity;
      player.grounded = false;
      player.jumps = 1;
      player.squash = -0.25;
      state.audio.jump();
      state.events.push('jump');
    } else if (player.jumps < 2) {
      player.vy = TURKEY.doubleJumpVelocity;
      player.jumps = 2;
      player.squash = -0.3;
      state.audio.doubleJump();
      state.events.push('doublejump');
      state.feathers.push({ x: player.x + 20, y: player.y + 50, vx: -60, vy: 40, life: 0.6 });
    }
  }

  // Dash: a short burst that spends sprint meter and cools the heat a little
  // when it threads a gap; it also lets the turkey dodge a farmer lunge.
  if ((actions & ACTION_DASH) && player.dashCooldown <= 0 && state.sprint >= TURKEY.dashCost) {
    player.dashTime = TURKEY.dashTime;
    player.dashCooldown = 0.45;
    state.sprint -= TURKEY.dashCost;
    state.audio.dash();
    state.events.push('dash');
    for (let i = 0; i < 8; i += 1) {
      state.feathers.push({
        x: player.x + 10,
        y: player.y + 20 + i * 4,
        vx: -140 - i * 12,
        vy: -20 + i * 8,
        life: 0.4,
      });
    }
  }
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);

  // Gravity and landing, with squash-and-stretch on the landing frame.
  const floor = floorY(player);
  if (!player.grounded) {
    player.vy += TURKEY.gravity * dt;
    player.y += player.vy * dt;
    if (player.y >= floor - TURKEY.height) {
      player.y = floor - TURKEY.height;
      player.vy = 0;
      player.grounded = true;
      player.jumps = 0;
      player.squash = 0.22;
      state.audio.step();
    }
  } else {
    player.y = floor - TURKEY.height;
  }

  player.squash += (0 - player.squash) * Math.min(1, dt * 10);
  player.invuln = Math.max(0, player.invuln - dt);
  return player;
}

// A hit knocks the turkey forward with brief invulnerability; a shield
// feather absorbs it instead. Returns true when a heart was actually lost.
export function hurtPlayer(state) {
  const player = state.player;
  if (player.invuln > 0) return false;
  if (state.shield) {
    state.shield = false;
    player.invuln = TURKEY.invulnTime;
    state.audio.feather();
    state.events.push('shield');
    return false;
  }
  state.hearts -= 1;
  state.combo = 0;
  state.heat = Math.min(100, state.heat + 26);
  player.invuln = TURKEY.invulnTime;
  player.speed = Math.min(SPEED.max, player.speed + 130);
  state.audio.hit();
  state.events.push('hit');
  for (let i = 0; i < 10; i += 1) {
    state.feathers.push({
      x: player.x + 30,
      y: player.y + 30,
      vx: -80 + i * 22,
      vy: -140 + i * 26,
      life: 0.7,
    });
  }
  return true;
}

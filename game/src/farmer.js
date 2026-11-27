// Farmer Bram and his HEAT meter: he chases behind the turkey, closes in
// as heat climbs, and at full heat he sprints and lunges. Dropping the heat
// with clean dodges is how the turkey keeps him at bay.
import { FARMER, HEAT } from './config.js';
import { hurtPlayer } from './player.js';

export function createFarmer() {
  return {
    gap: FARMER.gapCalm,
    lunging: false,
    lungeTimer: 0,
    windup: 0,
    sprintTimer: 0,
    stung: false,
    stride: 0,
  };
}

// How far behind the turkey Bram runs, from the heat alone.
export function farmerGap(heat) {
  const t = Math.max(0, Math.min(1, heat / HEAT.max));
  return FARMER.gapCalm + (FARMER.gapHot - FARMER.gapCalm) * t * t;
}

export function updateFarmer(farmer, state, dt) {
  const targetGap = farmerGap(state.heat);
  farmer.gap += (targetGap - farmer.gap) * Math.min(1, dt * 2.5);
  farmer.stride += dt * (10 + state.heat / 8);

  // At full heat Bram sprints: the screen shakes, the music quickens, and
  // after a short wind-up he lunges. Dashing as he lunges threads the gap.
  if (state.heat >= HEAT.max && !farmer.lunging) {
    farmer.sprintTimer += dt;
    if (!farmer.stung) {
      farmer.stung = true;
      state.audio.heatSting();
      state.events.push('heatmax');
    }
    if (farmer.sprintTimer > 1.2 && farmer.windup <= 0) {
      farmer.windup = FARMER.lungeWindup;
      state.events.push('lungewindup');
    }
  } else if (state.heat < HEAT.max - 12) {
    farmer.sprintTimer = 0;
    farmer.stung = false;
  }

  if (farmer.windup > 0) {
    farmer.windup -= dt;
    if (farmer.windup <= 0) {
      farmer.lunging = true;
      farmer.lungeTimer = FARMER.lungeTime;
      state.audio.knifeSwish();
      state.events.push('lunge');
    }
  }

  if (farmer.lunging) {
    farmer.lungeTimer -= dt;
    farmer.gap = Math.max(10, farmer.gap - 900 * dt);
    // A dash through the lunge cools the heat hard: the dodge that saves you.
    if (state.player.dashTime > 0) {
      state.heat = Math.max(0, state.heat - HEAT.dashGapCool * 2);
      farmer.lunging = false;
      farmer.gap = 180;
      state.events.push('lungedodge');
      state.combo += 1;
      state.score += 15 * Math.max(1, state.combo);
    } else if (farmer.gap <= 26) {
      farmer.lunging = false;
      farmer.gap = 170;
      state.events.push('lunged');
      hurtByFarmer(state);
    }
    if (farmer.lungeTimer <= 0 && farmer.lunging) {
      farmer.lunging = false;
      farmer.gap = 170;
    }
  }
  return farmer;
}

// The farmer's touch costs a heart, like any hazard, and spikes the heat.
export function hurtByFarmer(state) {
  hurtPlayer(state);
}

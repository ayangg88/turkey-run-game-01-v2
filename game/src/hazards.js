// Hazards: fences, hay bales, carts, pumpkins, mud, swinging carving knives,
// oven doors and steam jets. Every hazard telegraphs before it hurts: a
// flash, a rattle, a glow or a wind-up the player can read at a glance.
export const KIND_FENCE = 'fence';
export const KIND_BALE = 'bale';
export const KIND_CART = 'cart';
export const KIND_BEAM = 'beam';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_MUD = 'mud';
export const KIND_KNIFE = 'knife';
export const KIND_OVEN = 'oven';
export const KIND_STEAM = 'steam';

export const HAZARD_LABELS = {
  fence: 'Fence — jump it',
  bale: 'Tall hay bale — double-jump',
  cart: 'Hay cart — slide under',
  beam: 'Low beam — slide under',
  pumpkin: 'Rolling pumpkin — jump it',
  mud: 'Mud — slows you, raises heat',
  knife: 'Swinging carving knife — time it',
  oven: 'Oven door — fire bursts out',
  steam: 'Boiling pot — steam jet',
};

// A hazard's solid box, in world (screen) coordinates.
export function hazardBox(h) {
  if (h.kind === KIND_KNIFE) {
    // The knife hangs and swings; only the blade near the floor can hit.
    const swing = Math.sin(h.phase) * h.swing;
    return { x: h.x + swing - 8, y: h.y, width: 16, height: h.blade };
  }
  if (h.kind === KIND_OVEN) {
    // The oven only hurts while its fire tongue is out.
    if (h.fire <= 0) return { x: h.x, y: h.y, width: 0, height: 0 };
    return { x: h.x + 30, y: h.y - 26, width: 74, height: 26 };
  }
  if (h.kind === KIND_STEAM) {
    if (h.jet <= 0) return { x: h.x, y: h.y, width: 0, height: 0 };
    return { x: h.x - 14, y: h.y - h.jetHeight, width: 28, height: h.jetHeight };
  }
  if (h.kind === KIND_MUD) {
    return { x: h.x, y: h.y - 4, width: h.width, height: 8 };
  }
  return { x: h.x, y: h.y, width: h.width, height: h.height };
}

export function makeHazard(kind, x, rng, zone) {
  const base = { kind, x, phase: rng() * Math.PI * 2, passed: false, telegraph: 0 };
  switch (kind) {
    case KIND_FENCE:
      return { ...base, y: 600 - 58, width: 46, height: 58 };
    case KIND_BALE:
      return { ...base, y: 600 - 104, width: 78, height: 104 };
    case KIND_CART:
      return { ...base, y: 600 - 64, width: 110, height: 64, clearance: 40 };
    case KIND_BEAM:
      return { ...base, y: 600 - 92, width: 60, height: 92, clearance: 36 };
    case KIND_PUMPKIN:
      return { ...base, y: 600 - 44, width: 44, height: 44, vx: 120 + rng() * 80, spin: 0 };
    case KIND_MUD:
      return { ...base, y: 600, width: 130 + rng() * 90, height: 8 };
    case KIND_KNIFE:
      return {
        ...base,
        y: 600 - 150,
        blade: 96,
        swing: 70 + rng() * 40,
        speed: 1.6 + rng() * 0.9 + (zone === 'KITCHEN' ? 0.6 : 0),
      };
    case KIND_OVEN:
      return {
        ...base,
        y: 600 - 120,
        width: 110,
        height: 120,
        timer: 1.2 + rng() * 1.4,
        fire: 0,
        rattling: 0,
      };
    case KIND_STEAM:
      return {
        ...base,
        y: 600 - 96,
        width: 70,
        height: 96,
        timer: 0.9 + rng() * 1.2,
        jet: 0,
        jetHeight: 150,
      };
    default:
      return { ...base, y: 600 - 58, width: 46, height: 58 };
  }
}

// Timers, swings and rolls advance here; the world moves hazards left.
export function updateHazard(h, dt, scroll) {
  h.x -= scroll;
  h.phase += dt * (h.speed || 1.4);
  if (h.kind === KIND_PUMPKIN) {
    h.x -= (h.vx || 0) * dt;
    h.spin += dt * 6;
  }
  if (h.kind === KIND_OVEN) {
    h.timer -= dt;
    if (h.fire > 0) {
      h.fire -= dt;
    } else if (h.timer < 0.55) {
      h.rattling = 0.55 - Math.max(0, h.timer);
      if (h.rattling > 0 && h.telegraph === 0) {
        h.telegraph = 1;
      }
    }
    if (h.timer <= 0) {
      h.fire = 0.65;
      h.timer = 2.1 + Math.random() * 0.4;
      h.telegraph = 0;
    }
  }
  if (h.kind === KIND_STEAM) {
    h.timer -= dt;
    if (h.jet > 0) {
      h.jet -= dt;
    } else if (h.timer <= 0) {
      h.jet = 0.8;
      h.timer = 2.3;
    }
  }
  return h;
}

// Does a hazard need a jump, a slide, or timing? The autopilot and the
// on-screen hint arrows both read this.
export function hazardCounter(kind) {
  if (kind === KIND_FENCE || kind === KIND_PUMPKIN) return 'jump';
  if (kind === KIND_BALE) return 'doublejump';
  if (kind === KIND_CART || kind === KIND_BEAM) return 'slide';
  if (kind === KIND_KNIFE || kind === KIND_OVEN || kind === KIND_STEAM) return 'time';
  return 'none';
}

// AABB overlap, with a little forgiveness so near misses feel fair.
export function boxesOverlap(a, b) {
  const pad = 8;
  return (
    a.x + pad < b.x + b.width &&
    a.x + a.width - pad > b.x &&
    a.y + pad < b.y + b.height &&
    a.y + a.height - pad > b.y
  );
}

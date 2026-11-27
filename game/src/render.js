// All drawing: the farm, the barn, the kitchen, the dawn woods, Gobble the
// turkey and Farmer Bram, every frame painted in canvas vector art.
import { CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_Y, BOSS_START, RUN_LENGTH, zoneAt } from './config.js';
import { KIND_FENCE, KIND_BALE, KIND_CART, KIND_BEAM, KIND_PUMPKIN, KIND_MUD, KIND_KNIFE, KIND_OVEN, KIND_STEAM } from './hazards.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const SKIES = {
  FARMYARD: ['#ffd98a', '#ff9d5c', '#f7b733'],
  BARN: ['#5a3a28', '#8a5a33', '#c97e3f'],
  KITCHEN: ['#1d2b4a', '#2e3d63', '#4a2e4a'],
  ESCAPE: ['#ffb36b', '#ff7e5f', '#feb47b'],
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, zone, time) {
  const cols = SKIES[zone.name] || SKIES.FARMYARD;
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, cols[0]);
  grad.addColorStop(0.55, cols[1]);
  grad.addColorStop(1, cols[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Sun or moon, low and warm.
  const sunX = 1050;
  const sunY = zone.name === 'KITCHEN' ? 110 : 120;
  ctx.fillStyle = zone.name === 'KITCHEN' ? '#f5ead0' : '#fff3c4';
  ctx.beginPath();
  ctx.arc(sunX, sunY, zone.name === 'KITCHEN' ? 34 : 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 243, 196, 0.25)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 78, 0, Math.PI * 2);
  ctx.fill();
  if (zone.name === 'ESCAPE') {
    // Dawn sunrise over the woods.
    ctx.fillStyle = '#fff8e0';
    ctx.beginPath();
    ctx.arc(640, 420, 90, 0, Math.PI * 2);
    ctx.fill();
  }
  void time;
}

function drawHills(ctx, zone, offset) {
  const far = zone.name === 'KITCHEN' ? '#3a2c4a' : zone.name === 'BARN' ? '#4a2c1c' : '#c98a3a';
  const near = zone.name === 'KITCHEN' ? '#2c2138' : zone.name === 'BARN' ? '#3a2113' : '#a86428';
  ctx.fillStyle = far;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  for (let x = 0; x <= CANVAS_WIDTH; x += 80) {
    ctx.lineTo(x, 470 + Math.sin((x + offset * 0.3) * 0.008) * 26);
  }
  ctx.lineTo(CANVAS_WIDTH, 620);
  ctx.lineTo(0, 620);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = near;
  ctx.beginPath();
  ctx.moveTo(0, 560);
  for (let x = 0; x <= CANVAS_WIDTH; x += 80) {
    ctx.lineTo(x, 530 + Math.sin((x + offset * 0.6) * 0.01 + 2) * 20);
  }
  ctx.lineTo(CANVAS_WIDTH, 620);
  ctx.lineTo(0, 620);
  ctx.closePath();
  ctx.fill();
}

function drawFarmProps(ctx, zone, offset) {
  // A red barn on the horizon, a windmill, fence posts scrolling by.
  const barnX = 900 - ((offset * 0.2) % 1400);
  ctx.fillStyle = '#a33327';
  ctx.fillRect(barnX, 380, 170, 130);
  ctx.fillStyle = '#7c241c';
  ctx.beginPath();
  ctx.moveTo(barnX - 12, 384);
  ctx.lineTo(barnX + 85, 320);
  ctx.lineTo(barnX + 182, 384);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5ead0';
  ctx.fillRect(barnX + 66, 440, 38, 70);
  ctx.strokeStyle = '#f5ead0';
  ctx.lineWidth = 4;
  ctx.strokeRect(barnX + 66, 440, 38, 70);
  if (zone.name === 'BARN') {
    // Hanging lamps with warm pools of light.
    for (let i = 0; i < 4; i += 1) {
      const lx = 200 + i * 300 - ((offset * 0.5) % 300);
      ctx.strokeStyle = '#2a1a10';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, 90);
      ctx.stroke();
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath();
      ctx.arc(lx, 104, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 217, 138, 0.18)';
      ctx.beginPath();
      ctx.arc(lx, 300, 120, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (zone.name === 'KITCHEN') {
    // Tiled wall and a glowing window at the far end.
    ctx.fillStyle = 'rgba(255, 190, 90, 0.10)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, 200);
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 2;
    for (let x = 0; x < CANVAS_WIDTH; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 420);
      ctx.stroke();
    }
    for (let y = 0; y < 420; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }
  }
}

function drawGround(ctx, zone, offset, state) {
  const floor = zone.name === 'KITCHEN' ? '#5b4636' : zone.name === 'BARN' ? '#6b4423' : '#8a6a2f';
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);
  ctx.fillStyle = zone.name === 'KITCHEN' ? '#4a382a' : zone.name === 'BARN' ? '#54331a' : '#755522';
  for (let x = -((offset) % 90); x < CANVAS_WIDTH; x += 90) {
    ctx.fillRect(x, GROUND_Y + 46, 54, 6);
  }
  // The high beam, when the turkey chose the high fork: a raised hayloft
  // walkway on posts, so it reads as a structure, not a floating stripe.
  if (state && state.lane === 'high') {
    ctx.fillStyle = '#5d3413';
    for (let x = -((offset * 0.5) % 260); x < CANVAS_WIDTH; x += 260) {
      ctx.fillRect(x, state.beamY + 18, 16, GROUND_Y - state.beamY - 18);
    }
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(0, state.beamY, CANVAS_WIDTH, 18);
    ctx.fillStyle = '#93592a';
    ctx.fillRect(0, state.beamY, CANVAS_WIDTH, 6);
  }
  // The glowing kitchen window: the finish line, 300 m out.
  if (state && state.distance >= BOSS_START) {
    const progress = (state.distance - BOSS_START) / (RUN_LENGTH - BOSS_START);
    const wx = CANVAS_WIDTH - 120 - progress * 700;
    ctx.save();
    ctx.shadowColor = '#ffd98a';
    ctx.shadowBlur = 60;
    ctx.fillStyle = '#ffe9a8';
    rr(ctx, wx, 300, 110, 150, 40);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#5b4636';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(wx + 55, 300);
    ctx.lineTo(wx + 55, 450);
    ctx.moveTo(wx, 375);
    ctx.lineTo(wx + 110, 375);
    ctx.stroke();
  }
}

function drawTurkey(ctx, player, state, time) {
  const squash = player.squash || 0;
  const w = 74 * (1 + squash * 0.4);
  const h = 66 * (1 - squash * 0.4);
  const cx = player.x + 37;
  const feetY = player.y + 66;
  const blink = state.heat > 80 && Math.sin(time * 14) > 0.6;
  ctx.save();
  if (player.invuln > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.translate(cx, feetY);
  // Tail feathers, fanned.
  ctx.fillStyle = '#8a5a2b';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.32 - 0.5);
    ctx.beginPath();
    ctx.ellipse(-14, -h + 6, 12, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#c98a3a';
  for (let i = -1; i <= 1; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.3 - 0.5);
    ctx.beginPath();
    ctx.ellipse(-12, -h + 10, 9, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body, plump and brown.
  ctx.fillStyle = '#7c4a21';
  ctx.beginPath();
  ctx.ellipse(0, -h / 2 - 4, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a86428';
  ctx.beginPath();
  ctx.ellipse(4, -h / 2 - 2, w / 2 - 8, h / 2 - 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing, flapping with the run: a shade lighter than the body so it reads
  // as a wing, not a hole.
  const flap = player.grounded ? Math.sin(player.stepPhase * 2) * 6 : -14;
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(-6, -h / 2 - 2 + flap * 0.4, 20, 14, -0.4 + flap * 0.02, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d3413';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-6, -h / 2 - 2 + flap * 0.4, 20, 14, -0.4 + flap * 0.02, 0, Math.PI * 2);
  ctx.stroke();
  // Neck and head.
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(w / 2 - 14, -h - 22, 16, 30);
  ctx.fillStyle = '#c96a2e';
  ctx.beginPath();
  ctx.arc(w / 2 - 4, -h - 26, 15, 0, Math.PI * 2);
  ctx.fill();
  // Beak, wattle and panicked eye.
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath();
  ctx.moveTo(w / 2 + 8, -h - 28);
  ctx.lineTo(w / 2 + 26, -h - 22);
  ctx.lineTo(w / 2 + 8, -h - 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d94f2b';
  ctx.beginPath();
  ctx.ellipse(w / 2 + 2, -h - 12, 5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(w / 2 + 2, -h - 30, blink ? 2 : 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(w / 2 + 3, -h - 30, blink ? 1 : 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Legs, mid-stride, thick enough to read at a glance.
  const stride = player.grounded ? Math.sin(player.stepPhase) * 10 : 6;
  ctx.strokeStyle = '#e8a13c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.lineTo(-8 + stride, 0);
  ctx.moveTo(8, -6);
  ctx.lineTo(8 - stride, 0);
  ctx.stroke();
  // A shield feather glints when the turkey carries one.
  if (state.shield) {
    ctx.strokeStyle = 'rgba(120, 200, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -h / 2, 52, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFarmer(ctx, state, time) {
  const farmer = state.farmer;
  const gap = farmer.gap + (farmer.lunging ? -40 : 0);
  const x = state.player.x - gap;
  const y = GROUND_Y;
  const stride = Math.sin(farmer.stride) * 12;
  const hot = state.heat >= 80;
  ctx.save();
  ctx.translate(x + 40, y);
  if (farmer.windup > 0) {
    // Wind-up: he rears back, net raised, about to lunge.
    ctx.rotate(-0.12);
  }
  // Legs.
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-6, -58);
  ctx.lineTo(-6 + stride, 0);
  ctx.moveTo(6, -58);
  ctx.lineTo(6 - stride, 0);
  ctx.stroke();
  // Body: big, in blue overalls.
  ctx.fillStyle = '#2e4a6b';
  rr(ctx, -26, -128, 52, 76, 12);
  ctx.fill();
  ctx.fillStyle = '#d94f2b';
  ctx.fillRect(-26, -128, 52, 14);
  // Arms reaching forward with the net.
  ctx.strokeStyle = '#e8b98a';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(18, -116);
  ctx.lineTo(52, -92 + Math.sin(time * 6) * 4);
  ctx.stroke();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(72, -88, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(138, 90, 43, 0.7)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(72 - 24, -88 + i * 10);
    ctx.lineTo(72 + 24, -88 + i * 10);
    ctx.stroke();
  }
  // Head with flat cap and moustache.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -146, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a5a2e';
  ctx.beginPath();
  ctx.ellipse(0, -162, 24, 8, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-24, -168, 48, 8);
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(-12, -152, 24, 5);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-7, -150, 3, 0, Math.PI * 2);
  ctx.arc(7, -150, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(-7, -150, 1.5, 0, Math.PI * 2);
  ctx.arc(7, -150, 1.5, 0, Math.PI * 2);
  ctx.fill();
  if (hot) {
    ctx.fillStyle = '#d94f2b';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -190);
  }
  ctx.restore();
}

function drawHazard(ctx, h, time) {
  ctx.save();
  if (h.kind === KIND_FENCE) {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(h.x, h.y, 8, h.height);
    ctx.fillRect(h.x + h.width - 8, h.y, 8, h.height);
    ctx.fillStyle = '#a86428';
    ctx.fillRect(h.x - 4, h.y + 6, h.width + 8, 10);
    ctx.fillRect(h.x - 4, h.y + 28, h.width + 8, 10);
  } else if (h.kind === KIND_BALE) {
    ctx.fillStyle = '#d9a83c';
    ctx.beginPath();
    ctx.arc(h.x + h.width / 2, h.y + h.height / 2, h.width / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a86428';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(h.x + h.width / 2, h.y + h.height / 2, h.width / 2 - 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(h.x + h.width / 2, h.y + h.height / 2, h.width / 4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (h.kind === KIND_CART) {
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(h.x, h.y + 18, h.width, 34);
    ctx.fillStyle = '#d9a83c';
    ctx.beginPath();
    ctx.ellipse(h.x + h.width / 2, h.y + 14, h.width / 2 - 6, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2c1c';
    ctx.beginPath();
    ctx.arc(h.x + 22, h.y + h.height - 4, 12, 0, Math.PI * 2);
    ctx.arc(h.x + h.width - 22, h.y + h.height - 4, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a13c';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SLIDE!', h.x + h.width / 2, h.y - 8);
  } else if (h.kind === KIND_BEAM) {
    ctx.fillStyle = '#5d3413';
    ctx.fillRect(h.x, h.y, h.width, h.height);
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(h.x - 6, h.y, h.width + 12, 12);
    ctx.fillStyle = '#e8a13c';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DUCK!', h.x + h.width / 2, h.y + h.height + 18);
  } else if (h.kind === KIND_PUMPKIN) {
    ctx.save();
    ctx.translate(h.x + 22, h.y + 22);
    ctx.rotate(h.spin || 0);
    ctx.fillStyle = '#e8641c';
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b34a10';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (h.kind === KIND_MUD) {
    ctx.fillStyle = '#5d3a1a';
    ctx.beginPath();
    ctx.ellipse(h.x + h.width / 2, h.y + 2, h.width / 2, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath();
    ctx.ellipse(h.x + h.width / 2 - 20, h.y, h.width / 4, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (h.kind === KIND_KNIFE) {
    const swing = Math.sin(h.phase) * h.swing;
    const pivotX = h.x + swing * 0.3;
    const tipX = h.x + swing;
    ctx.strokeStyle = '#3a2c1c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pivotX, 60);
    ctx.lineTo(tipX, h.y);
    ctx.stroke();
    ctx.save();
    ctx.translate(tipX, h.y);
    ctx.rotate(Math.sin(h.phase) * 0.5);
    ctx.fillStyle = '#d8dee6';
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.lineTo(4, h.blade - 18);
    ctx.lineTo(0, h.blade);
    ctx.lineTo(-4, h.blade - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d3413';
    ctx.fillRect(-9, -16, 18, 18);
    ctx.restore();
  } else if (h.kind === KIND_OVEN) {
    const rattling = h.rattling > 0 ? Math.sin(time * 40) * 3 : 0;
    ctx.fillStyle = '#3a3a44';
    rr(ctx, h.x, h.y, h.width, h.height, 8);
    ctx.fill();
    ctx.fillStyle = h.fire > 0 ? '#ff9d2e' : '#1d1d22';
    rr(ctx, h.x + 12 + rattling, h.y + 18, h.width - 24, 62, 6);
    ctx.fill();
    if (h.rattling > 0 && h.fire <= 0) {
      ctx.fillStyle = '#ff5a1c';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', h.x + h.width / 2, h.y - 12);
    }
    if (h.fire > 0) {
      ctx.fillStyle = '#ff6a1c';
      ctx.beginPath();
      ctx.moveTo(h.x + 30, h.y + 40);
      ctx.quadraticCurveTo(h.x + 70, h.y - 40 - Math.sin(time * 20) * 8, h.x + 104, h.y + 40);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd23c';
      ctx.beginPath();
      ctx.moveTo(h.x + 46, h.y + 40);
      ctx.quadraticCurveTo(h.x + 68, h.y - 12, h.x + 90, h.y + 40);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#e8a13c';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OVEN!', h.x + h.width / 2, h.y - 8);
  } else if (h.kind === KIND_STEAM) {
    ctx.fillStyle = '#8a8a96';
    rr(ctx, h.x, h.y + 30, h.width, h.height - 30, 8);
    ctx.fill();
    ctx.fillStyle = '#5a5a64';
    ctx.beginPath();
    ctx.ellipse(h.x + h.width / 2, h.y + 30, h.width / 2, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    if (h.jet > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 3; i += 1) {
        const jx = h.x + h.width / 2 + (i - 1) * 12 + Math.sin(time * 9 + i) * 6;
        ctx.beginPath();
        ctx.ellipse(jx, h.y - h.jetHeight / 2 + 20, 12, h.jetHeight / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (h.timer < 0.6) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('~ ~', h.x + h.width / 2, h.y - 6);
    }
  }
  ctx.restore();
}

function drawPickup(ctx, p, time) {
  ctx.save();
  const bob = Math.sin(time * 4 + p.x * 0.05) * 4;
  if (p.kind === 'corn') {
    ctx.translate(p.x + 20, p.y + 18 + bob);
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 18, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a7a2e';
    ctx.beginPath();
    ctx.moveTo(-8, 12);
    ctx.lineTo(-16, 26);
    ctx.lineTo(0, 18);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'feather') {
    ctx.translate(p.x + 20, p.y + 18 + bob);
    ctx.rotate(Math.sin(time * 3) * 0.3);
    ctx.fillStyle = '#7cc8ff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 20, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, 18);
    ctx.stroke();
  } else if (p.kind === 'pie') {
    ctx.translate(p.x + 20, p.y + 18 + bob);
    ctx.fillStyle = '#d94f2b';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.arc(0, -2, 13, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+1', 0, 26);
  }
  ctx.restore();
}

function drawForkSign(ctx, state) {
  const fork = state.forkPrompt;
  if (!fork) return;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 14, 8, 0.72)';
  rr(ctx, 440, 120, 400, 110, 14);
  ctx.fill();
  ctx.strokeStyle = '#e8a13c';
  ctx.lineWidth = 3;
  rr(ctx, 440, 120, 400, 110, 14);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THE ROAD FORKS!', 640, 158);
  ctx.font = '20px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('UP = high beams, more corn   •   DOWN = low road, more cover', 640, 192);
  ctx.fillStyle = '#e8a13c';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('↑ HIGH        ↓ LOW', 640, 218);
  ctx.restore();
}

function drawLeaves(ctx, state) {
  for (const leaf of state.leaves) {
    ctx.save();
    ctx.translate(leaf.x, leaf.y + Math.sin(leaf.sway) * 6);
    ctx.rotate(leaf.sway * 0.5);
    ctx.fillStyle = leaf.hue;
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.size, leaf.size * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const f of state.feathers) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.life * 1.4);
    ctx.translate(f.x, f.y);
    ctx.fillStyle = '#c98a3a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4, f.x * 0.01, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = CANVAS_WIDTH * dpr;
    canvas.height = CANVAS_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  return {
    draw(state, screen, best) {
      const zone = zoneAt(state.distance);
      const offset = state.distance * 12;
      const shakeX = state.shake > 0 ? Math.sin(state.time * 47) * state.shake : 0;
      const shakeY = state.shake > 0 ? Math.cos(state.time * 39) * state.shake : 0;
      ctx.save();
      ctx.translate(shakeX, shakeY);
      drawSky(ctx, zone, state.time);
      drawHills(ctx, zone, offset);
      drawFarmProps(ctx, zone, offset);
      drawGround(ctx, zone, offset, state);
      drawLeaves(ctx, state);
      for (const p of state.pickups) drawPickup(ctx, p, state.time);
      for (const h of state.hazards) drawHazard(ctx, h, state.time);
      drawFarmer(ctx, state, state.time);
      drawTurkey(ctx, state.player, state, state.time);
      drawForkSign(ctx, state);
      ctx.restore();
      return { zone };
    },
  };
}

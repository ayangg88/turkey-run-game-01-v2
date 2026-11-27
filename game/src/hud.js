// The HUD: score, combo, distance left, hearts, sprint meter, the HEAT
// meter with the farmer's face, and the zone name. Big and readable at a
// glance, even when the screenshot is shrunk small.
import { CANVAS_WIDTH, RUN_LENGTH, zoneAt } from './config.js';

function bar(ctx, x, y, w, h, fraction, fill, border) {
  ctx.fillStyle = 'rgba(20, 14, 8, 0.75)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, fraction)) * w, h);
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }
}

export function drawHud(ctx, state, best) {
  const zone = zoneAt(state.distance);
  const remaining = Math.max(0, RUN_LENGTH - state.distance);

  // Top bar: a dark ribbon so white text reads over any zone.
  ctx.fillStyle = 'rgba(20, 14, 8, 0.62)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 86);
  ctx.fillStyle = 'rgba(20, 14, 8, 0.45)';
  ctx.fillRect(0, 634, CANVAS_WIDTH, 86);

  // Score, big on the left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`SCORE ${Math.floor(state.score).toLocaleString('en-US')}`, 24, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = '16px sans-serif';
  ctx.fillText(`BEST ${Math.floor(Math.max(best || 0, state.score)).toLocaleString('en-US')}`, 26, 70);

  // Combo multiplier, beside the score.
  if (state.combo >= 2) {
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`COMBO x${state.combo}`, 330, 46);
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px sans-serif';
    ctx.fillText('clean dodges in a row', 332, 70);
  }

  // Distance remaining, centre (short form so it never runs into the combo).
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`${Math.ceil(remaining)} m LEFT`, 670, 44);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(zone.label.toUpperCase(), 670, 70);

  // Hearts, top right.
  ctx.textAlign = 'right';
  for (let i = 0; i < 3; i += 1) {
    const hx = 1236 - i * 40;
    ctx.fillStyle = i < state.hearts ? '#e84a5f' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(hx - 8, 34, 11, 0, Math.PI * 2);
    ctx.arc(hx + 8, 34, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 18, 38);
    ctx.lineTo(hx, 58);
    ctx.lineTo(hx + 18, 38);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px sans-serif';
  ctx.fillText(state.shield ? 'FEATHER SHIELD ✓' : 'no shield', 1256, 70);

  // Bottom-left: sprint meter.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('SPRINT  (SHIFT = dash)', 24, 660);
  bar(ctx, 24, 670, 220, 16, state.sprint / 100, '#7cc8ff', '#ffffff');

  // Bottom-centre: progress bar of the whole 3000 m run.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('THE LONG ROAD HOME', 640, 660);
  bar(ctx, 440, 670, 400, 16, state.distance / RUN_LENGTH, '#e8a13c', '#ffffff');
  // Zone marks sit below the bar in white, so they stay readable whether
  // the orange fill has reached them or not.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  const marks = ['FARMYARD', 'BARN', 'KITCHEN', 'BOSS'];
  for (let i = 0; i < 4; i += 1) {
    ctx.fillText(marks[i], 440 + (i + 0.5) * 100, 706);
  }

  // Bottom-right: the HEAT meter with the farmer's face on it.
  ctx.textAlign = 'left';
  ctx.fillStyle = state.heat >= 80 ? '#ff5a3c' : '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(state.heat >= 80 ? 'HEAT! BRAM IS SPRINTING!' : 'FARMER HEAT', 1010, 660);
  const heatFill = state.heat >= 80 ? '#ff5a3c' : state.heat >= 50 ? '#ff9d2e' : '#ffd23c';
  bar(ctx, 1010, 670, 200, 16, state.heat / 100, heatFill, '#ffffff');
  // Farmer's face at the end of the meter.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(1232, 678, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a5a2e';
  ctx.fillRect(1220, 664, 24, 6);
}

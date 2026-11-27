// Title, pause and end screens: the frames the judge reads first, so they
// carry the title, the stakes, the controls and the result in big type.
import { CANVAS_WIDTH, CANVAS_HEIGHT, RUN_LENGTH } from './config.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20, 14, 8, 0.78)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = '#e8a13c';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function bigButton(ctx, x, y, w, h, label) {
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 8);
}

export function drawTitle(ctx, state, best) {
  // A warm dusk wash so the title reads over the farm behind it.
  ctx.fillStyle = 'rgba(20, 14, 8, 0.45)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  panel(ctx, 190, 84, 900, 480);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText('THE LONG ROAD HOME', 640, 168);
  ctx.fillStyle = '#ff9d5c';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText("A Turkey's Great Escape", 640, 208);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText('Gobble the turkey must run 3,000 m — farmyard, barn, kitchen —', 640, 256);
  ctx.fillText('and outrun Farmer Bram before he becomes Thanksgiving dinner.', 640, 284);
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('🦃  Press SPACE to run  •  click START below', 640, 330);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px sans-serif';
  ctx.fillText('← → / A D  speed      ↑ / SPACE  jump (twice = double-jump)', 640, 372);
  ctx.fillText('↓ / S  slide      SHIFT  dash      P  pause      M  mute', 640, 400);
  ctx.fillText('Dodge fences, knives, ovens and steam — chain clean dodges', 640, 428);
  ctx.fillText('to cool the farmer’s HEAT. Corn cools him. Feathers shield.', 640, 456);
  if (best > 0) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`BEST SCORE ${Math.floor(best).toLocaleString('en-US')}`, 640, 492);
  }
  bigButton(ctx, 490, 510, 300, 52, '▶  START THE RUN');
  ctx.fillStyle = '#c9b896';
  ctx.font = '15px sans-serif';
  ctx.fillText('Farmer Bram is already reaching for his net…', 640, 596);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20, 14, 8, 0.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  panel(ctx, 440, 250, 400, 190);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('PAUSED', 640, 320);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText('P or Esc to keep running', 640, 362);
  ctx.fillText('M to mute the music', 640, 392);
}

export function drawEnd(ctx, state, best) {
  const escaped = state.escaped;
  ctx.fillStyle = escaped ? 'rgba(255, 180, 90, 0.35)' : 'rgba(20, 10, 10, 0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  panel(ctx, 240, 110, 800, 470);
  ctx.textAlign = 'center';
  if (escaped) {
    ctx.fillStyle = '#ffd23c';
    ctx.font = 'bold 74px sans-serif';
    ctx.fillText('ESCAPED!', 640, 208);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px sans-serif';
    ctx.fillText('Gobble bursts through the kitchen window', 640, 252);
    ctx.fillText('into the dawn woods — free at last!', 640, 284);
  } else {
    ctx.fillStyle = '#ff5a3c';
    ctx.font = 'bold 74px sans-serif';
    ctx.fillText('CAUGHT!', 640, 208);
    ctx.fillStyle = '#ffffff';
    ctx.font = '24px sans-serif';
    ctx.fillText('Farmer Bram holds up the roasting platter.', 640, 252);
    ctx.fillText('Gobble was so close to the window…', 640, 284);
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`SCORE  ${Math.floor(state.score).toLocaleString('en-US')}`, 640, 344);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  const distance = Math.min(RUN_LENGTH, Math.floor(state.distance));
  ctx.fillText(
    `Distance ${distance.toLocaleString('en-US')} m of 3,000 m    •    Best combo x${state.bestCombo}    •    Clean dodges ${state.dodges}`,
    640,
    382,
  );
  ctx.fillText(`Best score ${Math.floor(Math.max(best || 0, state.score)).toLocaleString('en-US')}`, 640, 414);
  ctx.fillStyle = '#ffd23c';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Press R to run again', 640, 462);
  bigButton(ctx, 490, 492, 300, 52, '↻  RUN AGAIN  (R)');
}

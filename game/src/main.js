// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. Screens: title,
// play, paused, and the end screen (escaped or caught).
//
// ?seed=N fixes the run's random pattern. ?shot=title|farm|kitchen|escaped
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP, createRandom } from './config.js';
import { createWorld, EVENT_OVER, EVENT_ESCAPED } from './world.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { drawHud } from './hud.js';
import { drawTitle, drawPaused, drawEnd } from './screens.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const world = createWorld(createRandom(seed), audio);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    if (scene.screen === SCREEN_PLAY) drawHud(canvas.getContext('2d'), world.state, scene.best);
    if (scene.screen === SCREEN_TITLE) drawTitle(canvas.getContext('2d'), world.state, scene.best);
    if (scene.screen === SCREEN_OVER) drawEnd(canvas.getContext('2d'), world.state, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let muted = false;

  // A handle for play-testing and for the screenshot tooling: the live state,
  // the screen, and two debug jumps straight to either ending.
  window.__game = {
    get state() {
      return world.state;
    },
    get screen() {
      return screen;
    },
    get best() {
      return best;
    },
    start() {
      startGame();
    },
    escape() {
      world.state.distance = 3000;
      world.state.over = true;
      world.state.escaped = true;
      world.state.cause = 'escaped';
      endGame();
    },
    caught() {
      world.state.hearts = 0;
      world.state.over = true;
      world.state.escaped = false;
      world.state.cause = 'caught';
      endGame();
    },
  };

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset(seed);
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.startMusic();
    announce('Playing. Three hearts. Outrun Farmer Bram.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = Math.floor(world.state.score);
      saveBest(best);
    }
    audio.stopMusic();
    if (world.state.escaped) {
      audio.victory();
      announce(`Escaped! Score ${Math.floor(world.state.score)}. Best ${best}.`);
    } else {
      audio.sadTrombone();
      announce(`Caught. Score ${Math.floor(world.state.score)}. Best ${best}.`);
    }
  }

  function handleActions() {
    const actions = input.takeActions(ACTION_CONFIRM | ACTION_PAUSE | ACTION_MUTE | ACTION_RESTART);
    if (actions & ACTION_MUTE) {
      muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
      if (!muted && screen === SCREEN_PLAY) audio.startMusic();
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_RESTART && screen === SCREEN_OVER) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      audio.startMusic();
      announce('Playing.');
    }
    // Clicking the big button on the title or end screen starts the run.
    if (input.takeClick() && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // Attract mode: the farm idles behind the title panel, nothing hurts.
      world.step(STEP, null, true);
      return;
    }
    const events = world.step(STEP, input, false);
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_ESCAPED) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
    if (screen === SCREEN_PLAY) drawHud(canvas.getContext('2d'), world.state, best);
    if (screen === SCREEN_TITLE) drawTitle(canvas.getContext('2d'), world.state, best);
    if (screen === SCREEN_PAUSED) drawPaused(canvas.getContext('2d'));
    if (screen === SCREEN_OVER) drawEnd(canvas.getContext('2d'), world.state, best);
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch up unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      announce('Paused.');
    }
  });

  announce("The Long Road Home. Press Space or click to start Gobble's run.");
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// Boot, the frame loop, and the screen machine for Starfall Salvage.
// With ?shot=title|play|wave|over&seed=N the game stages that scene once,
// draws it, and sets window.__shotReady — the screenshots are real renders
// of the game's own code, staged deterministically.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput, endFrame, pressed } from './input.js';
import { createWorld, resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '7') || 7;

const input = createInput(canvas);
const audio = createAudio();
const world = createWorld(seed, shotName === 'title');
let screen = shotName === 'title' ? SCREEN_TITLE : SCREEN_PLAY;
let best = 0;
try {
  best = Number(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
} catch {
  best = 0;
}

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  // Letterbox the logical field: the canvas keeps the field's aspect ratio
  // and centres itself, so nothing is ever stretched.
  canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  canvas.style.margin = 'auto';
  const width = Math.round(FIELD.width * scale * dpr);
  const height = Math.round(FIELD.height * scale * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}

window.addEventListener('resize', fitCanvas);
fitCanvas();

function saveBest() {
  if (world.score <= best) return;
  best = world.score;
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // A browser that refuses storage still keeps the score on screen.
  }
}

function startGame() {
  resetWorld(world, (Math.random() * 1e9) | 0, false);
  world.best = best;
  screen = SCREEN_PLAY;
  audio.unlock();
  audio.click();
}

function describe() {
  if (screen === SCREEN_TITLE) return 'Starfall Salvage. Press Enter or click to launch.';
  if (screen === SCREEN_OVER) return `Game over. Final score ${world.score}. Press R to fly again.`;
  if (screen === SCREEN_PAUSED) return 'Paused. Press P to resume.';
  return `Score ${world.score}. Wave ${world.wave}. Lives ${world.lives}.`;
}

function frame(now) {
  fitCanvas();
  const dt = STEP;
  if (screen === SCREEN_TITLE) {
    stepWorld(world, dt, { keys: new Set(), justPressed: new Set(), mouse: { x: FIELD.width / 2, y: FIELD.height / 2, down: false, clicked: false } }, null);
    if (pressed(input, 'Enter') || pressed(input, 'Space') || input.mouse.clicked) startGame();
  } else if (screen === SCREEN_PLAY) {
    if (pressed(input, 'KeyP') || pressed(input, 'Escape')) {
      screen = SCREEN_PAUSED;
    } else {
      stepWorld(world, dt, input, audio);
      if (world.over) {
        saveBest();
        screen = SCREEN_OVER;
      }
    }
  } else if (screen === SCREEN_PAUSED) {
    if (pressed(input, 'KeyP') || pressed(input, 'Escape') || input.mouse.clicked) screen = SCREEN_PLAY;
  } else if (screen === SCREEN_OVER) {
    if (pressed(input, 'KeyR') || pressed(input, 'Enter') || input.mouse.clicked) startGame();
  }
  if (pressed(input, 'KeyM')) {
    audio.setMuted(!audio.muted);
    if (!audio.muted) audio.unlock();
  }
  if (pressed(input, 'KeyR') && screen === SCREEN_PLAY) startGame();
  render(ctx, world, screen, best);
  status.textContent = describe();
  endFrame(input);
  requestAnimationFrame(frame);
}

if (shotName) {
  fitCanvas();
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  if (screen === SCREEN_OVER) saveBest();
  render(ctx, world, screen, best);
  status.textContent = describe();
  window.__starfall = { world, screen, best };
  window.__shotReady = true;
} else {
  window.__starfall = { world, screen, best };
  requestAnimationFrame(frame);
}

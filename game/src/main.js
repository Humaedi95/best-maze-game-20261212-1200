// Lantern Maze bootstrap: canvas, game loop, screens and screenshot mode.
// One job: wire the pieces together and drive the frame. All rules live in
// world.js, all pixels in render.js.
import { TILE } from './config.js';
import { createSound } from './audio.js';
import { createInput } from './input.js';
import { createWorld, SCREEN_LEVEL_WIN, SCREEN_OVER, SCREEN_PLAY, SCREEN_RUN_WIN, SCREEN_TITLE } from './world.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const world = createWorld();
const sound = createSound();
world.sound = sound;
const input = createInput(canvas);

function mazeOffset() {
  const mazeWidth = world.cols * TILE;
  const mazeHeight = world.rows * TILE;
  return {
    x: Math.round((canvas.width - mazeWidth) / 2),
    y: Math.round((canvas.height - mazeHeight) / 2) + 14,
  };
}

/** Translate a pointer point into a maze cell, or null outside the maze. */
input.pointToCell = (clientX, clientY) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * canvas.width;
  const y = ((clientY - rect.top) / rect.height) * canvas.height;
  const offset = mazeOffset();
  const cellX = Math.floor((x - offset.x) / TILE);
  const cellY = Math.floor((y - offset.y) / TILE);
  if (cellX < 0 || cellY < 0 || cellX >= world.cols || cellY >= world.rows) return null;
  return { x: cellX, y: cellY };
};

function announce(text) {
  if (status) status.textContent = text;
}

/** Advance one frame: screen changes on confirm, then the world's rules. */
function frame(dt, time) {
  const confirm = input.confirmPressed || input.clickCell !== null;
  if (world.screen === SCREEN_TITLE && confirm) {
    input.confirmPressed = false;
    input.clickCell = null;
    sound.ensure();
    world.startRun();
    announce('Level 1: Firefly Glade. Find the glowing exit.');
  } else if (world.screen === SCREEN_LEVEL_WIN && confirm) {
    input.confirmPressed = false;
    input.clickCell = null;
    world.nextLevel();
  } else if (world.screen === SCREEN_OVER && confirm) {
    input.confirmPressed = false;
    input.clickCell = null;
    world.retryLevel();
  } else if (world.screen === SCREEN_RUN_WIN && confirm) {
    input.confirmPressed = false;
    input.clickCell = null;
    world.startRun();
  }
  if (world.screen === SCREEN_PLAY) world.update(dt, input);
  else {
    input.direction = null;
    input.clickCell = null;
    input.confirmPressed = false;
  }
  render(ctx, canvas, world, time);
}

// Screenshot mode: ?shot=start|play|key|win stages one deterministic frame
// and stops — the frame is what the camera captures, nothing animates.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  sound.enabled = false;
  stageShot(shot, world);
  render(ctx, canvas, world, 1.234);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let elapsed = 0;
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;
    frame(dt, elapsed);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// For automated playtests: the live world, one frame step and one render.
window.__game = {
  world,
  input,
  step(dt, time) {
    frame(dt, time);
  },
  render(time) {
    render(ctx, canvas, world, time);
  },
};

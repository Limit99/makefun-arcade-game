// Lumen Tether — game loop, screen flow, and the playtest hook.
//
// The loop reads input, steps the world at a capped delta, plays the sound
// events the step returns, and renders. In ?shot= mode the scene is staged
// once and then frozen, so a screenshot catches the exact staged frame.
import { createAudio, playGameOver, playHit, playOrb, playPulse, playSlice, playWave, toggleMute } from './audio.js';
import { ARENA } from './config.js';
import { attachInput, createInput, moveVector } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { DEFAULT_SEED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, beginGame, createWorld, snapshot, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = ARENA.width;
canvas.height = ARENA.height;

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const seed = Number.isFinite(seedParam) ? seedParam : DEFAULT_SEED;
const shotName = params.get('shot');

const world = createWorld(seed);
const input = createInput();
const audio = createAudio();
attachInput(input);

if (shotName) {
  stageShot(shotName, world);
} else {
  world.screen = SCREEN_TITLE;
}

let last = performance.now();
let visualTime = 0;

// Play one step's sound events. 'slice-hurt' is silent: only kills sing.
function playEvents(events) {
  for (const event of events) {
    if (event === 'slice' || event === 'pulse-kill') playSlice(audio, world.combo);
    else if (event === 'orb') playOrb(audio, world.multiplier);
    else if (event === 'pulse') playPulse(audio);
    else if (event === 'hit') playHit(audio);
    else if (event === 'wave' || event === 'wave-clear') playWave(audio, world.wave);
    else if (event === 'over') playGameOver(audio);
  }
}

function frame(now) {
  const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
  last = now;
  visualTime += dt;

  // Edge-triggered keys, consumed once per frame.
  if (input.muteQueued) {
    input.muteQueued = false;
    toggleMute(audio);
  }
  if (input.pauseQueued) {
    input.pauseQueued = false;
    if (world.screen === SCREEN_PLAY) world.paused = !world.paused;
  }
  if (input.startQueued) {
    input.startQueued = false;
    if (world.screen === SCREEN_TITLE) beginGame(world);
  }
  if (input.restartQueued) {
    input.restartQueued = false;
    if (world.screen === SCREEN_OVER) beginGame(world);
  }

  const move = moveVector(input);
  const pulse = input.pulseQueued;
  input.pulseQueued = false;

  if (!shotName) {
    const events = stepWorld(world, dt, { mx: move.x, my: move.y, pulse });
    playEvents(events);
  }
  render(ctx, world, visualTime);
  requestAnimationFrame(frame);
}

// The playtest hook: the real world object, live, for real assertions.
window.__lumen = {
  world,
  snapshot: () => snapshot(world),
  begin: () => beginGame(world),
};
requestAnimationFrame(frame);

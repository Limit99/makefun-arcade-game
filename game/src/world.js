// Lumen Tether — the world: waves, wisps, orbs, collisions, scoring.
//
// One state object holds the whole game. `step` advances it by dt seconds
// from an input vector; it returns the list of sound events that happened
// ('slice', 'orb', 'hit', 'wave', 'over', 'pulse', ...) so the loop can
// play them without the world knowing about audio.
import {
  ARENA, LIVES_START, MULTIPLIER_MAX, ORB_LIFETIME_SECONDS, ORB_SPAWN_SECONDS,
  SCORE_ORB_FAR, SCORE_ORB_NEAR, SCORE_WAVE_CLEAR, SHIP, STAR,
  waveCount, waveKinds, wavePattern, waveSpawnGap, wispBody, wispColor, wispSpeed,
} from './config.js';
import { makeRng, pick, range } from './random.js';
import { burst, clampToArena, firePulse, floatText, sliceTether, stepPulse } from './tether.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const DEFAULT_SEED = 20261201;

// A fresh world: title screen, a few decorative wisps orbiting the star.
export function createWorld(seed) {
  const state = {
    seed: seed || DEFAULT_SEED,
    rng: makeRng(seed || DEFAULT_SEED),
    time: 0,
    screen: SCREEN_TITLE,
    paused: false,
    score: 0,
    best: 0,
    combo: 0,
    bestCombo: 0,
    multiplier: 1,
    lives: LIVES_START,
    wave: 0,
    waveState: 'idle',
    waveTimer: 0,
    spawnQueue: [],
    spawnTimer: 0,
    orbTimer: 2,
    ship: {
      x: 640, y: 540, vx: 0, vy: 0, angle: -Math.PI / 2,
      invuln: 0, pulseCd: 0, pulseAnim: 0,
    },
    wisps: [],
    orbs: [],
    particles: [],
    texts: [],
    pulseRing: null,
    sliced: 0,
    orbsCollected: 0,
    starDim: 0,
    // Brief mercy after a star hit: a cluster arriving together costs one
    // life, not three.
    starGrace: 0,
    shake: 0,
    flash: 0,
    hitStop: 0,
    deathReason: '',
    deathTimer: 0,
  };
  seedDecor(state);
  return state;
}

export function resetWorld(state) {
  const seed = state.seed;
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

// Decorative wisps that drift around the star behind the title screen.
function seedDecor(state) {
  for (let i = 0; i < 7; i += 1) {
    const angle = (i / 7) * Math.PI * 2;
    const radius = 150 + state.rng() * 220;
    state.wisps.push({
      kind: 'ember',
      x: STAR.x + Math.cos(angle) * radius,
      y: STAR.y + Math.sin(angle) * radius,
      vx: 0, vy: 0, radius: 14, hp: 1, alive: true, flash: 0,
      color: '#ffcf5c', spin: state.rng() * Math.PI * 2, age: 0,
      orbit: angle, orbitRadius: radius, orbitSpeed: 0.25 + state.rng() * 0.3,
    });
  }
  for (let i = 0; i < 3; i += 1) {
    state.orbs.push({
      x: STAR.x + range(state.rng, -260, 260),
      y: STAR.y + range(state.rng, -180, 180),
      vx: range(state.rng, -12, 12), vy: range(state.rng, -12, 12),
      radius: 11, life: ORB_LIFETIME_SECONDS, age: 0, phase: state.rng() * Math.PI * 2,
    });
  }
}

// Start a fresh run from the title screen.
export function beginGame(state) {
  resetWorld(state);
  // The decorative title wisps stay on the title screen: a real run starts
  // with an empty arena and only the wave's own wisps.
  state.wisps = [];
  state.screen = SCREEN_PLAY;
  state.wave = 0;
  startWave(state, 1);
}

// Build one wave's spawn queue from its readable pattern.
export function startWave(state, wave) {
  state.wave = wave;
  state.waveState = 'banner';
  state.waveTimer = 2.2;
  state.spawnQueue = [];
  state.spawnTimer = 0;
  const pattern = wavePattern(wave);
  const count = waveCount(wave);
  const kinds = waveKinds(wave);
  const gap = waveSpawnGap(wave);
  const queue = [];
  if (pattern === 'ring') {
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + state.rng() * 0.4;
      queue.push({
        delay: 0.2 + i * 0.16,
        kind: pickKind(state, kinds, i),
        x: STAR.x + Math.cos(angle) * 470,
        y: STAR.y + Math.sin(angle) * 470,
      });
    }
  } else if (pattern === 'stream') {
    const edge = pick(state.rng, ['top', 'bottom', 'left', 'right']);
    const base = edgePoint(state, edge);
    for (let i = 0; i < count; i += 1) {
      queue.push({
        delay: 0.2 + i * gap,
        kind: pickKind(state, kinds, i),
        x: base.x + range(state.rng, -90, 90),
        y: base.y + range(state.rng, -90, 90),
      });
    }
  } else if (pattern === 'spiral') {
    for (let i = 0; i < count; i += 1) {
      const angle = i * 0.85;
      queue.push({
        delay: 0.2 + i * 0.24,
        kind: pickKind(state, kinds, i),
        x: STAR.x + Math.cos(angle) * 470,
        y: STAR.y + Math.sin(angle) * 470,
      });
    }
  } else {
    // cross: four streams, one from each side, arriving together.
    const edges = ['top', 'bottom', 'left', 'right'];
    const per = Math.max(1, Math.round(count / 4));
    for (const edge of edges) {
      const base = edgePoint(state, edge);
      for (let i = 0; i < per; i += 1) {
        queue.push({
          delay: 0.2 + i * gap * 1.4,
          kind: pickKind(state, kinds, i),
          x: base.x + range(state.rng, -70, 70),
          y: base.y + range(state.rng, -70, 70),
        });
      }
    }
  }
  state.spawnQueue = queue;
}

// Later waves may field the newer kinds; the first of a pattern stays an ember.
function pickKind(state, kinds, index) {
  if (index === 0) return 'ember';
  const roll = state.rng();
  if (kinds.includes('bulwark') && roll < 0.16) return 'bulwark';
  if (kinds.includes('dart') && roll < 0.38) return 'dart';
  if (kinds.includes('splitter') && roll < 0.62) return 'splitter';
  return 'ember';
}

function edgePoint(state, edge) {
  if (edge === 'top') return { x: range(state.rng, 80, ARENA.width - 80), y: -24 };
  if (edge === 'bottom') return { x: range(state.rng, 80, ARENA.width - 80), y: ARENA.height + 24 };
  if (edge === 'left') return { x: -24, y: range(state.rng, 80, ARENA.height - 80) };
  return { x: ARENA.width + 24, y: range(state.rng, 80, ARENA.height - 80) };
}

function spawnWisp(state, spec) {
  const body = wispBody(spec.kind);
  const dx = STAR.x - spec.x;
  const dy = STAR.y - spec.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = wispSpeed(state.wave, spec.kind);
  state.wisps.push({
    kind: spec.kind,
    x: spec.x, y: spec.y,
    vx: (dx / dist) * speed, vy: (dy / dist) * speed,
    radius: body.radius, hp: body.hp, alive: true, flash: 0,
    color: wispColor(spec.kind), spin: state.rng() * Math.PI * 2, age: 0,
  });
}

function spawnOrb(state) {
  const near = state.rng() < 0.35;
  let x;
  let y;
  if (near) {
    const angle = state.rng() * Math.PI * 2;
    const r = range(state.rng, 90, STAR.nearRadius);
    x = STAR.x + Math.cos(angle) * r;
    y = STAR.y + Math.sin(angle) * r;
  } else {
    x = range(state.rng, 90, ARENA.width - 90);
    y = range(state.rng, 90, ARENA.height - 90);
  }
  state.orbs.push({
    x, y,
    vx: range(state.rng, -14, 14), vy: range(state.rng, -14, 14),
    radius: 11, life: ORB_LIFETIME_SECONDS, age: 0, phase: state.rng() * Math.PI * 2,
  });
}

// One hit on the skiff or the star. The reason is always spelled out on
// screen, the world freezes for a beat, and the combo resets.
function takeHit(state, reason, events) {
  if (state.ship.invuln > 0 && reason.startsWith('HULL')) return;
  state.lives -= 1;
  state.combo = 0;
  state.multiplier = 1;
  state.deathReason = reason;
  state.deathTimer = 1.0;
  state.hitStop = 0.85;
  state.shake = 14;
  state.flash = 0.55;
  state.ship.invuln = SHIP.invulnSeconds;
  if (reason.startsWith('THE STAR')) {
    state.starDim = 1;
    state.starGrace = 2.5;
  }
  burst(state, state.ship.x, state.ship.y, '#ff5e78', 22, 320);
  floatText(state, state.ship.x, state.ship.y - 30, reason, '#ff8fa3');
  // Clear wisps crowding the skiff so the player can breathe after a hit.
  for (const wisp of state.wisps) {
    if (!wisp.alive) continue;
    if (Math.hypot(wisp.x - state.ship.x, wisp.y - state.ship.y) < 190) {
      wisp.alive = false;
      burst(state, wisp.x, wisp.y, wisp.color, 8, 200);
    }
  }
  events.push('hit');
  if (state.lives <= 0) {
    state.screen = SCREEN_OVER;
    state.best = Math.max(state.best, state.score);
    events.push('over');
  }
}

function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 2.4 * dt;
    p.vy *= 1 - 2.4 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const t of state.texts) {
    t.y -= 34 * dt;
    t.life -= dt;
  }
  state.texts = state.texts.filter((t) => t.life > 0);
  state.shake = Math.max(0, state.shake - 30 * dt);
  state.flash = Math.max(0, state.flash - 1.4 * dt);
  state.starDim = Math.max(0, state.starDim - 0.25 * dt);
}

// Advance the world by dt seconds. `input` is {mx, my, pulse}.
export function stepWorld(state, dt, input) {
  const events = [];
  state.time += dt;
  updateParticles(state, dt);
  if (state.screen === SCREEN_TITLE) {
    // Decorative wisps orbit the star behind the title.
    for (const wisp of state.wisps) {
      if (wisp.orbit === undefined) continue;
      wisp.orbit += wisp.orbitSpeed * dt;
      wisp.x = STAR.x + Math.cos(wisp.orbit) * wisp.orbitRadius;
      wisp.y = STAR.y + Math.sin(wisp.orbit) * wisp.orbitRadius;
      wisp.age += dt;
    }
    for (const orb of state.orbs) orb.phase += dt;
    return events;
  }
  if (state.screen !== SCREEN_PLAY || state.paused) return events;

  // Hit freeze: the world holds still for a beat after a death.
  if (state.hitStop > 0) {
    state.hitStop -= dt;
    state.deathTimer -= dt;
    return events;
  }
  state.deathTimer = Math.max(0, state.deathTimer - dt);

  const ship = state.ship;
  ship.invuln = Math.max(0, ship.invuln - dt);
  state.starGrace = Math.max(0, state.starGrace - dt);
  ship.pulseCd = Math.max(0, ship.pulseCd - dt);
  ship.pulseAnim = Math.max(0, ship.pulseAnim - dt);

  // Ship movement: accelerate toward the held direction, then damp.
  ship.vx += input.mx * SHIP.accel * dt;
  ship.vy += input.my * SHIP.accel * dt;
  const damp = Math.max(0, 1 - 5.2 * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  clampToArena(ship, SHIP.radius);
  if (speed > 20) ship.angle = Math.atan2(ship.vy, ship.vx);

  if (input.pulse && ship.pulseCd <= 0) firePulse(state, events);
  stepPulse(state, dt, events);

  // Wave banner counts down, then the spawn queue drains.
  if (state.waveState === 'banner') {
    state.waveTimer -= dt;
    if (state.waveTimer <= 0) {
      state.waveState = 'active';
      events.push('wave');
    }
  } else if (state.waveState === 'active') {
    state.spawnTimer -= dt;
    while (state.spawnQueue.length > 0 && state.spawnQueue[0].delay <= 0) {
      spawnWisp(state, state.spawnQueue.shift());
    }
    for (const spec of state.spawnQueue) spec.delay -= dt;
    if (state.spawnQueue.length === 0 && state.wisps.filter((w) => w.alive).length === 0) {
      const bonus = SCORE_WAVE_CLEAR * state.wave;
      state.score += bonus;
      floatText(state, STAR.x, STAR.y - 90, `WAVE ${state.wave} CLEAR  +${bonus}`, '#8ef7ff');
      events.push('wave-clear');
      startWave(state, state.wave + 1);
    }
  }

  // Orbs drift in and fade out.
  state.orbTimer -= dt;
  if (state.orbTimer <= 0) {
    state.orbTimer = ORB_SPAWN_SECONDS;
    if (state.orbs.length < 7) spawnOrb(state);
  }
  for (const orb of state.orbs) {
    orb.age += dt;
    orb.phase += dt;
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;
    if (orb.x < 30 || orb.x > ARENA.width - 30) orb.vx *= -1;
    if (orb.y < 30 || orb.y > ARENA.height - 30) orb.vy *= -1;
  }
  state.orbs = state.orbs.filter((o) => o.age < o.life);

  // Wisps hunt the star, curving gently; darts fly straight and fast.
  for (const wisp of state.wisps) {
    if (!wisp.alive) continue;
    wisp.age += dt;
    wisp.flash = Math.max(0, wisp.flash - dt);
    if (wisp.kind !== 'dart') {
      const dx = STAR.x - wisp.x;
      const dy = STAR.y - wisp.y;
      const dist = Math.hypot(dx, dy) || 1;
      const speed = wispSpeed(state.wave, wisp.kind);
      const steer = 2.2 * dt;
      wisp.vx += ((dx / dist) * speed - wisp.vx) * steer;
      wisp.vy += ((dy / dist) * speed - wisp.vy) * steer;
    }
    wisp.x += wisp.vx * dt;
    wisp.y += wisp.vy * dt;
  }

  // The tether slices anything it crosses.
  sliceTether(state, events);

  // Ship collisions and star collisions, after slicing.
  for (const wisp of state.wisps) {
    if (!wisp.alive) continue;
    const dShip = Math.hypot(wisp.x - ship.x, wisp.y - ship.y);
    if (dShip < wisp.radius + SHIP.radius - 2 && ship.invuln <= 0) {
      wisp.alive = false;
      burst(state, wisp.x, wisp.y, wisp.color, 14, 240);
      takeHit(state, 'HULL BREACH — wisp impact', events);
      break;
    }
    const dStar = Math.hypot(wisp.x - STAR.x, wisp.y - STAR.y);
    if (dStar < wisp.radius + STAR.radius - 6) {
      wisp.alive = false;
      burst(state, STAR.x, STAR.y, '#ff9f43', 18, 260);
      if (state.starGrace <= 0) takeHit(state, 'THE STAR DIMS — wisp reached the Heart', events);
      else floatText(state, STAR.x, STAR.y - 60, 'STAR GRACE', '#ffd94d');
      break;
    }
  }
  state.wisps = state.wisps.filter((w) => w.alive);

  // Orb pickups: near the star they pay triple, and every pickup feeds combo.
  for (const orb of state.orbs) {
    const d = Math.hypot(orb.x - ship.x, orb.y - ship.y);
    if (d < orb.radius + SHIP.radius + 6) {
      orb.age = Infinity;
      const near = Math.hypot(orb.x - STAR.x, orb.y - STAR.y) < STAR.nearRadius;
      const gained = (near ? SCORE_ORB_NEAR : SCORE_ORB_FAR) * state.multiplier;
      state.score += gained;
      state.combo += 1;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      state.multiplier = Math.min(MULTIPLIER_MAX, 1 + Math.floor(state.combo / 5));
      state.orbsCollected += 1;
      burst(state, orb.x, orb.y, near ? '#ffd94d' : '#8ef7ff', 12, 200);
      floatText(state, orb.x, orb.y - 16, near ? `+${gained} CLOSE!` : `+${gained}`, near ? '#ffd94d' : '#8ef7ff');
      events.push('orb');
    }
  }
  state.orbs = state.orbs.filter((o) => o.age !== Infinity);

  return events;
}

// A compact snapshot for playtests and the HUD.
export function snapshot(state) {
  return {
    screen: state.screen,
    score: state.score,
    lives: state.lives,
    wave: state.wave,
    waveState: state.waveState,
    combo: state.combo,
    bestCombo: state.bestCombo,
    multiplier: state.multiplier,
    ship: { x: Math.round(state.ship.x), y: Math.round(state.ship.y) },
    wisps: state.wisps.filter((w) => w.alive).length,
    orbs: state.orbs.length,
    orbsCollected: state.orbsCollected,
    sliced: state.sliced,
    deathReason: state.deathReason,
  };
}

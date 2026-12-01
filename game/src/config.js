// Lumen Tether — every tuning number in one place.
//
// The arena is a fixed 1280x720 stage. The Heart Star sits in the middle and
// never moves; everything else (waves, speeds, scoring) is derived from the
// wave number so difficulty reads as a pattern, not a surprise.
export const ARENA = { width: 1280, height: 720 };

export const STAR = {
  x: 640,
  y: 360,
  radius: 34,
  // Orbs picked up inside this radius pay triple: the risk zone.
  nearRadius: 210,
};

export const SHIP = {
  radius: 14,
  accel: 2600,
  maxSpeed: 440,
  // Seconds of mercy after a hit, while the skiff blinks.
  invulnSeconds: 2.0,
};

export const PULSE = {
  radius: 230,
  cooldown: 1.2,
  duration: 0.35,
};

export const LIVES_START = 3;
export const ORB_SPAWN_SECONDS = 2.1;
export const ORB_LIFETIME_SECONDS = 12;
export const COMBO_PER_MULTIPLIER = 5;
export const MULTIPLIER_MAX = 5;

export const SCORE_SLICE = 10;
export const SCORE_ORB_FAR = 10;
export const SCORE_ORB_NEAR = 30;
export const SCORE_PULSE_KILL = 15;
export const SCORE_WAVE_CLEAR = 25;

// Wave patterns rotate in a fixed, readable order so the player can learn
// what is coming: ring, stream, spiral, cross, then again, denser.
export const WAVE_PATTERNS = ['ring', 'stream', 'spiral', 'cross'];

export function wavePattern(wave) {
  return WAVE_PATTERNS[(wave - 1) % WAVE_PATTERNS.length];
}

// How many wisps a wave throws, and how fast they arrive.
export function waveCount(wave) {
  return 5 + wave * 3;
}

export function waveSpawnGap(wave) {
  return Math.max(0.12, 0.5 - wave * 0.03);
}

// Base drift speed of a wisp hunting the Heart Star. Slow enough that a
// new player can sweep the tether across a wave before it arrives.
export function wispSpeed(wave, kind) {
  const base = 44 + wave * 7;
  if (kind === 'dart') return base * 1.9;
  if (kind === 'bulwark') return base * 0.62;
  if (kind === 'mini') return base * 1.25;
  return base;
}

// Which kinds a wave may field. New kinds arrive on a schedule the HUD
// announces: splitters at wave 3, darts at wave 5, bulwarks at wave 7.
export function waveKinds(wave) {
  const kinds = ['ember'];
  if (wave >= 3) kinds.push('splitter');
  if (wave >= 5) kinds.push('dart');
  if (wave >= 7) kinds.push('bulwark');
  return kinds;
}

// Radius and hit points per wisp kind.
export function wispBody(kind) {
  if (kind === 'splitter') return { radius: 17, hp: 1 };
  if (kind === 'dart') return { radius: 11, hp: 1 };
  if (kind === 'bulwark') return { radius: 22, hp: 2 };
  if (kind === 'mini') return { radius: 9, hp: 1 };
  return { radius: 14, hp: 1 };
}

// Colour of each kind, so the nearest threat reads at a glance.
export function wispColor(kind) {
  if (kind === 'splitter') return '#ff9f43';
  if (kind === 'dart') return '#ff5e78';
  if (kind === 'bulwark') return '#b388ff';
  if (kind === 'mini') return '#ffb84d';
  return '#ffcf5c';
}

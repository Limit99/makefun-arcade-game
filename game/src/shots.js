// Lumen Tether — screenshot scenes behind ?shot=start|play|action|over.
//
// Each scene plays the real rules forward from a fresh world with a fixed
// seed, steered by a simple autopilot, so the frame is what a short game
// really looks like and the same seed always gives the same frame.
import { STAR } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, beginGame, stepWorld } from './world.js';

const STEP = 1 / 60;
const START_SECONDS = 6;
const PLAY_SECONDS = 26;
const ACTION_SECONDS = 240;
const OVER_LIMIT_SECONDS = 400;

// Steer the skiff: get between the most dangerous wisp and the Heart Star
// (the tether then lies along the wisp's path, so it is sliced long before
// it arrives), chase the nearest orb when it is safe, dodge a wisp that
// gets too close to the hull, and pulse when one crowds the ship.
function skilledInput(state) {
  const ship = state.ship;
  let threat = null;
  let threatD = Infinity;
  let nearestWisp = null;
  let nearestD = Infinity;
  for (const wisp of state.wisps) {
    if (!wisp.alive) continue;
    const dStar = Math.hypot(wisp.x - STAR.x, wisp.y - STAR.y);
    if (dStar < threatD) {
      threatD = dStar;
      threat = wisp;
    }
    const dShip = Math.hypot(wisp.x - ship.x, wisp.y - ship.y);
    if (dShip < nearestD) {
      nearestD = dShip;
      nearestWisp = wisp;
    }
  }
  let nearestOrb = null;
  let nearestOrbD = Infinity;
  for (const orb of state.orbs) {
    const d = Math.hypot(orb.x - ship.x, orb.y - ship.y);
    if (d < nearestOrbD) {
      nearestOrbD = d;
      nearestOrb = orb;
    }
  }
  let tx = STAR.x + Math.cos(state.time * 0.55) * 215;
  let ty = STAR.y + Math.sin(state.time * 0.55) * 215;
  if (nearestWisp && nearestD < 70) {
    // A wisp is on the hull: slip sideways out of its way.
    const away = Math.atan2(ship.y - nearestWisp.y, ship.x - nearestWisp.x);
    tx = ship.x + Math.cos(away) * 160;
    ty = ship.y + Math.sin(away) * 160;
  } else if (threat && threatD < 430) {
    // Park on the threat's bearing, between it and the star.
    const bx = (threat.x - STAR.x) / (threatD || 1);
    const by = (threat.y - STAR.y) / (threatD || 1);
    tx = STAR.x + bx * 215;
    ty = STAR.y + by * 215;
  } else if (nearestOrb && nearestOrbD < 320) {
    tx = nearestOrb.x;
    ty = nearestOrb.y;
  }
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  const mx = dist > 12 ? dx / dist : 0;
  const my = dist > 12 ? dy / dist : 0;
  const pulse = nearestWisp !== null && nearestD < 140 && ship.pulseCd <= 0;
  return { mx, my, pulse };
}

// The reckless pilot steers straight into the nearest wisp: it dies fast,
// which is exactly what the game-over scene needs.
function recklessInput(state) {
  const ship = state.ship;
  let nearest = null;
  let nearestD = Infinity;
  for (const wisp of state.wisps) {
    if (!wisp.alive) continue;
    const d = Math.hypot(wisp.x - ship.x, wisp.y - ship.y);
    if (d < nearestD) {
      nearestD = d;
      nearest = wisp;
    }
  }
  if (!nearest) return { mx: 0, my: 0, pulse: false };
  const dx = nearest.x - ship.x;
  const dy = nearest.y - ship.y;
  const dist = Math.hypot(dx, dy) || 1;
  return { mx: dx / dist, my: dy / dist, pulse: false };
}

function runFor(state, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(state, STEP, pilot(state));
    if (state.screen === SCREEN_OVER) break;
  }
}

// Set `world` to the named scene and return the screen to draw over it.
export function stageShot(name, world) {
  if (name === 'play' || name === 'action') {
    beginGame(world);
    if (name === 'play') {
      runFor(world, PLAY_SECONDS, skilledInput);
    } else {
      // Play well until wave 5, then keep going a little: high multiplier,
      // darts on screen, the skiff threading the tether through them.
      let guard = 0;
      while (world.wave < 5 && world.screen === SCREEN_PLAY && guard < ACTION_SECONDS / STEP) {
        stepWorld(world, STEP, skilledInput(world));
        guard += 1;
      }
      runFor(world, 6, skilledInput);
    }
    return { screen: world.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'over') {
    beginGame(world);
    // Play well first so the final score is a real run's score, then throw
    // the run away recklessly: the game-over screen should show a score
    // worth reading, not a ten-point accident.
    runFor(world, 30, skilledInput);
    if (world.screen !== SCREEN_OVER) {
      runFor(world, OVER_LIMIT_SECONDS, recklessInput);
    }
    if (world.screen !== SCREEN_OVER) {
      // A stubborn run: spend the last life on the star itself.
      world.lives = 1;
      world.ship.invuln = 0;
      runFor(world, OVER_LIMIT_SECONDS, recklessInput);
    }
    return { screen: SCREEN_OVER };
  }
  // start: the title screen, star pulsing, decorative wisps orbiting.
  for (let i = 0; i < START_SECONDS / STEP; i += 1) {
    stepWorld(world, STEP, { mx: 0, my: 0, pulse: false });
  }
  return { screen: SCREEN_TITLE };
}

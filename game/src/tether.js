// Lumen Tether — the tether slice and the pulse shockwave.
//
// The tether is the glowing line between the skiff and the Heart Star. Any
// wisp whose body crosses that line is sliced. The pulse is a shockwave
// around the skiff that hurts every wisp it touches. Both go through one
// damage path so a kill always pays the same score, particles and sound.
import { ARENA, PULSE, SCORE_PULSE_KILL, SCORE_SLICE, STAR } from './config.js';

// Distance from point (px, py) to the segment (ax, ay)-(bx, by), plus how
// far along the segment from (ax, ay) the closest point sits.
export function pointSegmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 0) t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return { d: Math.hypot(px - cx, py - cy), along: Math.hypot(cx - ax, cy - ay) };
}

export function burst(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = state.rng() * Math.PI * 2;
    const v = speed * (0.3 + state.rng() * 0.7);
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: 0.5 + state.rng() * 0.4,
      maxLife: 0.9,
      color,
      size: 2 + state.rng() * 3.5,
    });
  }
}

export function floatText(state, x, y, text, color) {
  state.texts.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

// Hurt one wisp. Returns 'killed', 'hurt' or 'none'. A kill pays score,
// grows the combo, bursts particles and, for a splitter, births two minis.
export function damageWisp(state, wisp, amount, cause) {
  if (!wisp.alive) return 'none';
  wisp.hp -= amount;
  wisp.flash = 0.12;
  if (wisp.hp > 0) {
    burst(state, wisp.x, wisp.y, '#ffffff', 4, 120);
    return 'hurt';
  }
  wisp.alive = false;
  const gained = (cause === 'pulse' ? SCORE_PULSE_KILL : SCORE_SLICE) * state.multiplier;
  state.score += gained;
  state.combo += 1;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  state.multiplier = Math.min(5, 1 + Math.floor(state.combo / 5));
  state.sliced += 1;
  burst(state, wisp.x, wisp.y, wisp.color, 16, 260);
  floatText(state, wisp.x, wisp.y - 14, `+${gained}`, '#ffe9a8');
  if (wisp.kind === 'splitter') {
    for (let i = 0; i < 2; i += 1) {
      const angle = state.rng() * Math.PI * 2;
      state.wisps.push({
        kind: 'mini', x: wisp.x, y: wisp.y,
        vx: Math.cos(angle) * 170, vy: Math.sin(angle) * 170,
        radius: 9, hp: 1, alive: true, flash: 0,
        color: '#ffb84d', spin: state.rng() * Math.PI * 2, age: 0,
      });
    }
  }
  return 'killed';
}

// Slice every wisp touching the tether line this frame. The blade starts
// 48 px out from the skiff: a wisp that slips inside that ring can reach
// the hull, so the ship is never a safe shield by itself.
export function sliceTether(state, events) {
  const s = state.ship;
  for (const wisp of state.wisps) {
    if (!wisp.alive) continue;
    const hit = pointSegmentDistance(wisp.x, wisp.y, s.x, s.y, STAR.x, STAR.y);
    if (hit.d < wisp.radius + 16 && hit.along > 48) {
      if (damageWisp(state, wisp, 1, 'slice') === 'killed') events.push('slice');
      else events.push('slice-hurt');
    }
  }
}

// Fire the pulse: an expanding ring that hurts wisps it passes over.
export function firePulse(state, events) {
  const s = state.ship;
  s.pulseCd = PULSE.cooldown;
  s.pulseAnim = 0;
  state.pulseRing = { x: s.x, y: s.y, radius: 0, life: PULSE.duration };
  events.push('pulse');
}

// Advance the pulse ring and hurt wisps inside its leading edge.
export function stepPulse(state, dt, events) {
  const ring = state.pulseRing;
  if (!ring) return;
  ring.life -= dt;
  ring.radius = PULSE.radius * (1 - ring.life / PULSE.duration);
  for (const wisp of state.wisps) {
    if (!wisp.alive || wisp.pulsed) continue;
    const d = Math.hypot(wisp.x - ring.x, wisp.y - ring.y);
    if (d < ring.radius + wisp.radius) {
      wisp.pulsed = true;
      if (damageWisp(state, wisp, 1, 'pulse') === 'killed') events.push('pulse-kill');
    }
  }
  if (ring.life <= 0) {
    state.pulseRing = null;
    for (const wisp of state.wisps) wisp.pulsed = false;
  }
}

// Keep the skiff inside the arena walls.
export function clampToArena(body, radius) {
  body.x = Math.max(radius, Math.min(ARENA.width - radius, body.x));
  body.y = Math.max(radius, Math.min(ARENA.height - radius, body.y));
}

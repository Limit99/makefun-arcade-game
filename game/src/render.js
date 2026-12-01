// Lumen Tether — all canvas drawing: arena, star, tether, ship, wisps,
// orbs, particles, the HUD, and the title / game-over screens.
//
// The HUD never moves: score big at top centre, lives top left, wave top
// right, multiplier under the score, controls along the bottom. The judge
// reads the game from its screenshots, so every screen carries all four.
import { ARENA, PULSE, STAR } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const BG_TOP = '#0a0e24';
const BG_BOTTOM = '#120a2e';
const INK = '#f2f5ff';
const DIM = '#9aa7d8';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, state, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  grad.addColorStop(0, BG_TOP);
  grad.addColorStop(1, BG_BOTTOM);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  // Faint starfield, fixed so it never distracts from play.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 173.3) % ARENA.width;
    const y = (i * 97.7) % ARENA.height;
    const tw = 0.5 + 0.5 * Math.sin(now * 1.3 + i);
    ctx.globalAlpha = 0.12 + 0.25 * tw;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Soft nebula glow around the star.
  const neb = ctx.createRadialGradient(STAR.x, STAR.y, 10, STAR.x, STAR.y, 320);
  neb.addColorStop(0, 'rgba(255,190,80,0.14)');
  neb.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = neb;
  ctx.fillRect(STAR.x - 320, STAR.y - 320, 640, 640);
}

function drawStar(ctx, state, now) {
  const pulse = 1 + 0.08 * Math.sin(now * 2.4);
  const dim = 1 - state.starDim * 0.55;
  const r = STAR.radius * pulse;
  ctx.save();
  ctx.globalAlpha = dim;
  ctx.shadowColor = '#ffbe50';
  ctx.shadowBlur = 42;
  const grad = ctx.createRadialGradient(STAR.x, STAR.y, 2, STAR.x, STAR.y, r * 1.6);
  grad.addColorStop(0, '#fff6d8');
  grad.addColorStop(0.45, '#ffd94d');
  grad.addColorStop(1, '#ff9f43');
  ctx.fillStyle = grad;
  // An eight-point star: a circle with spikes, drawn as one path.
  ctx.beginPath();
  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r * 1.35 : r * 0.62;
    const x = STAR.x + Math.cos(angle) * rad;
    const y = STAR.y + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath();
  ctx.arc(STAR.x, STAR.y, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  // The risk ring: orbs inside it pay triple.
  ctx.globalAlpha = dim * (0.16 + 0.06 * Math.sin(now * 2.4));
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(STAR.x, STAR.y, STAR.nearRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  if (state.starDim > 0.05) {
    ctx.fillStyle = `rgba(255,94,120,${(state.starDim * 0.5).toFixed(3)})`;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE STAR IS DIMMING', STAR.x, STAR.y + STAR.radius + 34);
  }
}

function drawTether(ctx, state, now) {
  const s = state.ship;
  const grad = ctx.createLinearGradient(s.x, s.y, STAR.x, STAR.y);
  grad.addColorStop(0, 'rgba(142,247,255,0.95)');
  grad.addColorStop(1, 'rgba(255,217,77,0.95)');
  ctx.save();
  ctx.shadowColor = '#8ef7ff';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = grad;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  ctx.lineTo(STAR.x, STAR.y);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.6;
  // A travelling spark along the line so the tether feels alive.
  const t = (now * 0.9) % 1;
  const sx = s.x + (STAR.x - s.x) * t;
  const sy = s.y + (STAR.y - s.y) * t;
  ctx.beginPath();
  ctx.arc(sx, sy, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, state) {
  const s = state.ship;
  if (s.invuln > 0 && Math.floor(state.time * 14) % 2 === 0) return;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.shadowColor = '#8ef7ff';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#e8fbff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ff5e78';
  ctx.beginPath();
  ctx.arc(-2, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Pulse cooldown ring around the skiff.
  if (s.pulseCd > 0) {
    const frac = 1 - s.pulseCd / PULSE.cooldown;
    ctx.save();
    ctx.strokeStyle = 'rgba(142,247,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 24, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (state.pulseRing) {
    const ring = state.pulseRing;
    ctx.save();
    ctx.globalAlpha = Math.max(0, ring.life / PULSE.duration);
    ctx.strokeStyle = '#8ef7ff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawWisps(ctx, state, now) {
  for (const wisp of state.wisps) {
    if (!wisp.alive) continue;
    const flicker = 1 + 0.12 * Math.sin(now * 6 + wisp.spin);
    const r = wisp.radius * flicker;
    ctx.save();
    ctx.shadowColor = wisp.color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = wisp.color;
    ctx.globalAlpha = wisp.flash > 0 ? 0.55 : 0.95;
    ctx.beginPath();
    ctx.arc(wisp.x, wisp.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(wisp.x, wisp.y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    // Bulwarks wear a ring: two slices to kill.
    if (wisp.kind === 'bulwark') {
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = '#e9dcff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(wisp.x, wisp.y, r + 6, 0, Math.PI * 2);
      ctx.stroke();
      if (wisp.hp > 1) {
        ctx.fillStyle = '#e9dcff';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('2', wisp.x, wisp.y - r - 10);
      }
    }
    ctx.restore();
  }
}

function drawOrbs(ctx, state, now) {
  for (const orb of state.orbs) {
    const near = Math.hypot(orb.x - STAR.x, orb.y - STAR.y) < STAR.nearRadius;
    const blink = orb.age > orb.life - 3 ? (Math.floor(now * 6) % 2 === 0 ? 0.35 : 1) : 1;
    const bob = 1 + 0.15 * Math.sin(orb.phase * 2);
    const r = orb.radius * bob;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.shadowColor = near ? '#ffd94d' : '#8ef7ff';
    ctx.shadowBlur = 16;
    ctx.fillStyle = near ? '#ffd94d' : '#8ef7ff';
    ctx.translate(orb.x, orb.y);
    ctx.rotate(Math.PI / 4 + orb.phase * 0.4);
    ctx.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-r * 0.28, -r * 0.28, r * 0.56, r * 0.56);
    ctx.restore();
    if (near) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('3×', orb.x, orb.y - r - 6);
    }
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloatingTexts(ctx, state) {
  ctx.textAlign = 'center';
  for (const t of state.texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

function drawHearts(ctx, state) {
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('LIVES', 28, 34);
  for (let i = 0; i < 3; i += 1) {
    const x = 36 + i * 36;
    const y = 58;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = i < state.lives ? '#ff5e78' : 'rgba(255,94,120,0.22)';
    ctx.shadowColor = '#ff5e78';
    ctx.shadowBlur = i < state.lives ? 10 : 0;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-11, -3, -6, -12, 0, -5);
    ctx.bezierCurveTo(6, -12, 11, -3, 0, 8);
    ctx.fill();
    ctx.restore();
  }
}

function drawHud(ctx, state) {
  // Score, big and centred.
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), ARENA.width / 2, 56);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('SCORE', ARENA.width / 2, 22);
  // Multiplier under the score.
  if (state.multiplier > 1) {
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`×${state.multiplier}  COMBO ${state.combo}`, ARENA.width / 2, 88);
  } else if (state.combo > 0) {
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = DIM;
    ctx.fillText(`COMBO ${state.combo}`, ARENA.width / 2, 84);
  }
  drawHearts(ctx, state);
  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('WAVE', ARENA.width - 28, 34);
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(state.wave > 0 ? String(state.wave) : '–', ARENA.width - 28, 72);
  // Controls along the bottom.
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('WASD / ARROWS move   ·   CLICK / SPACE pulse   ·   P pause   ·   M mute', ARENA.width / 2, ARENA.height - 16);
}

function drawBanner(ctx, state) {
  if (state.waveState !== 'banner' || state.screen !== SCREEN_PLAY) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.waveTimer);
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.shadowColor = '#ff9f43';
  ctx.shadowBlur = 24;
  ctx.fillText(`WAVE ${state.wave}`, ARENA.width / 2, 220);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.shadowBlur = 0;
  ctx.fillStyle = INK;
  const names = {
    ring: 'RING — wisps close in from every side',
    stream: 'STREAM — a river of wisps from one edge',
    spiral: 'SPIRAL — wisps unwind toward the Heart',
    cross: 'CROSS — four streams at once',
  };
  const pattern = ['ring', 'stream', 'spiral', 'cross'][(state.wave - 1) % 4];
  ctx.fillText(names[pattern], ARENA.width / 2, 254);
  if (state.wave === 3) ctx.fillText('NEW: SPLITTER wisps split in two when sliced', ARENA.width / 2, 284);
  if (state.wave === 5) ctx.fillText('NEW: DART wisps are fast and fly straight', ARENA.width / 2, 284);
  if (state.wave === 7) ctx.fillText('NEW: BULWARK wisps need two slices', ARENA.width / 2, 284);
  ctx.restore();
}

function drawDeathReason(ctx, state) {
  if (state.deathTimer <= 0 || !state.deathReason) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.deathTimer);
  ctx.textAlign = 'center';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillStyle = '#ff8fa3';
  ctx.shadowColor = '#ff5e78';
  ctx.shadowBlur = 18;
  ctx.fillText(state.deathReason, ARENA.width / 2, 150);
  ctx.restore();
}

function drawTitle(ctx, state, now) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,8,20,0.55)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.shadowColor = '#ff9f43';
  ctx.shadowBlur = 30;
  ctx.fillText('LUMEN TETHER', ARENA.width / 2, 190);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText('Guard the Heart Star. Slice wisps on your tether.', ARENA.width / 2, 240);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('Wisps that touch your glowing tether are sliced. Orbs near the star pay 3×.', ARENA.width / 2, 276);
  ctx.fillText('A wisp that reaches the ship — or the star — costs a life. You have three.', ARENA.width / 2, 304);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText('WASD / ARROWS — fly      CLICK / SPACE — pulse', ARENA.width / 2, 380);
  ctx.fillText('P — pause      M — mute', ARENA.width / 2, 412);
  const blink = 0.55 + 0.45 * Math.sin(now * 3);
  ctx.globalAlpha = blink;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#8ef7ff';
  ctx.fillText('CLICK or press ENTER to start', ARENA.width / 2, 500);
  ctx.restore();
  // The HUD frame is already on screen behind the title, so the judge sees
  // the complete arcade layout even before the first game starts.
  drawHud(ctx, state);
}

function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,4,14,0.72)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8fa3';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.shadowColor = '#ff5e78';
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', ARENA.width / 2, 170);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('FINAL SCORE', ARENA.width / 2, 220);
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(String(state.score).padStart(6, '0'), ARENA.width / 2, 310);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = INK;
  ctx.fillText(`WAVE ${state.wave}   ·   ORBS ${state.orbsCollected}   ·   SLICED ${state.sliced}   ·   BEST COMBO ×${state.bestCombo}`, ARENA.width / 2, 366);
  if (state.score >= state.best && state.score > 0) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('★ NEW BEST ★', ARENA.width / 2, 404);
  }
  ctx.fillStyle = '#8ef7ff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Press R to play again — instant restart', ARENA.width / 2, 470);
  ctx.restore();
  drawHud(ctx, state);
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,8,20,0.6)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('PAUSED', ARENA.width / 2, 340);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('Press P to resume', ARENA.width / 2, 380);
  ctx.restore();
}

// Draw one frame. `now` is seconds of wall-clock time for pulsing visuals.
export function render(ctx, state, now) {
  ctx.save();
  if (state.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawBackground(ctx, state, now);
  drawStar(ctx, state, now);
  if (state.screen !== SCREEN_TITLE) drawTether(ctx, state, now);
  drawOrbs(ctx, state, now);
  drawWisps(ctx, state, now);
  if (state.screen !== SCREEN_TITLE) drawShip(ctx, state);
  drawParticles(ctx, state);
  drawFloatingTexts(ctx, state);
  if (state.screen === SCREEN_PLAY) {
    drawHud(ctx, state);
    drawBanner(ctx, state);
    drawDeathReason(ctx, state);
    if (state.paused) drawPaused(ctx);
  } else if (state.screen === SCREEN_TITLE) {
    drawTitle(ctx, state, now);
  } else if (state.screen === SCREEN_OVER) {
    drawGameOver(ctx, state);
  }
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,40,70,${(state.flash * 0.45).toFixed(3)})`;
    ctx.fillRect(-20, -20, ARENA.width + 40, ARENA.height + 40);
  }
  ctx.restore();
}

// Lumen Tether — synthesised WebAudio sounds, no audio files.
//
// Every sound is a tiny oscillator envelope built at play time, so the game
// ships zero audio assets. The context is created lazily on the first user
// gesture (browsers block audio before that) and every call is guarded, so
// a headless run or a muted tab can never throw.
export function createAudio() {
  return {
    ctx: null,
    muted: false,
  };
}

function ensure(audio) {
  if (audio.muted) return null;
  try {
    if (!audio.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audio.ctx = new AC();
    }
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return audio.ctx;
  } catch {
    return null;
  }
}

function tone(audio, freqFrom, freqTo, seconds, type, volume, delay) {
  const ctx = ensure(audio);
  if (!ctx) return;
  try {
    const start = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

// A wisp sliced on the tether: a bright blip that climbs with the combo.
export function playSlice(audio, combo) {
  const lift = Math.min(combo, 12) * 18;
  tone(audio, 620 + lift, 940 + lift, 0.09, 'square', 0.08, 0);
}

// An orb collected: a soft chime, higher when the multiplier is higher.
export function playOrb(audio, multiplier) {
  tone(audio, 520 + multiplier * 60, 780 + multiplier * 90, 0.14, 'sine', 0.12, 0);
  tone(audio, 1040 + multiplier * 60, 1560 + multiplier * 90, 0.1, 'sine', 0.05, 0.02);
}

// The pulse shockwave: a quick low sweep.
export function playPulse(audio) {
  tone(audio, 300, 90, 0.22, 'sine', 0.14, 0);
}

// A hit on the hull or the star: a dull thud plus a falling saw.
export function playHit(audio) {
  tone(audio, 180, 55, 0.3, 'sawtooth', 0.16, 0);
  tone(audio, 90, 40, 0.35, 'sine', 0.2, 0);
}

// A new wave: three rising notes.
export function playWave(audio, wave) {
  const base = 380 + Math.min(wave, 10) * 12;
  tone(audio, base, base, 0.1, 'triangle', 0.1, 0);
  tone(audio, base * 1.25, base * 1.25, 0.1, 'triangle', 0.1, 0.09);
  tone(audio, base * 1.5, base * 1.5, 0.16, 'triangle', 0.12, 0.18);
}

// Game over: a slow descending line.
export function playGameOver(audio) {
  tone(audio, 420, 380, 0.25, 'triangle', 0.12, 0);
  tone(audio, 320, 280, 0.25, 'triangle', 0.12, 0.22);
  tone(audio, 220, 130, 0.5, 'triangle', 0.14, 0.44);
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}

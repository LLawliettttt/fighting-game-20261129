// Procedural sound: every effect is synthesised with WebAudio, so the game
// ships no audio files. A soft taiko-style drum loop runs under the fight.
export function createAudio() {
  return {
    ctx: null,
    muted: false,
    drumTimer: 0,
    drumStep: 0,
    enabled: false,
  };
}

function ensureCtx(audio) {
  if (!audio.ctx) {
    try {
      audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      audio.ctx = null;
    }
  }
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio.ctx;
}

function tone(audio, freq, duration, type, volume, slideTo) {
  const ctx = ensureCtx(audio);
  if (!ctx || audio.muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function noise(audio, duration, volume, filterFreq, slideTo) {
  const ctx = ensureCtx(audio);
  if (!ctx || audio.muted) return;
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

export const sfx = {
  jab(audio) { noise(audio, 0.08, 0.25, 900, 300); tone(audio, 180, 0.07, 'triangle', 0.2, 90); },
  kick(audio) { noise(audio, 0.12, 0.35, 500, 150); tone(audio, 120, 0.12, 'sine', 0.35, 55); },
  slash(audio) { noise(audio, 0.22, 0.3, 3200, 500); tone(audio, 700, 0.18, 'sawtooth', 0.08, 180); },
  slam(audio) { noise(audio, 0.25, 0.5, 250, 80); tone(audio, 90, 0.3, 'sine', 0.5, 40); },
  block(audio) { tone(audio, 1250, 0.06, 'square', 0.12, 900); tone(audio, 1900, 0.05, 'square', 0.07); },
  jump(audio) { tone(audio, 300, 0.12, 'sine', 0.1, 520); },
  bell(audio) { tone(audio, 880, 0.7, 'sine', 0.25); tone(audio, 1318, 0.5, 'sine', 0.12); },
  ko(audio) { noise(audio, 0.6, 0.6, 400, 60); tone(audio, 70, 0.7, 'sine', 0.6, 30); },
  win(audio) { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(audio, f, 0.35, 'triangle', 0.2), i * 130)); },
};

// One soft drum hit per beat while a fight runs; called from the game loop
// with the frame delta so the loop stays in step with the match.
export function tickDrums(audio, dt, fighting) {
  if (!audio.enabled || audio.muted || !fighting) return;
  audio.drumTimer -= dt;
  if (audio.drumTimer > 0) return;
  audio.drumTimer = 0.42;
  audio.drumStep += 1;
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  if (audio.drumStep % 4 === 1) tone(audio, 95, 0.18, 'sine', 0.22, 45);
  else if (audio.drumStep % 2 === 0) noise(audio, 0.05, 0.08, 1800, 1200);
}

export function unlockAudio(audio) {
  audio.enabled = true;
  ensureCtx(audio);
}

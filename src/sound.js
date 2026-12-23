// Sound effects synthesized with Web Audio, so there are no audio files to load.
let ctx = null;
let master = null;
let muted = localStorage.getItem('muted') === '1';

export const isMuted = () => muted;
export function setMuted(value) {
  muted = value;
  localStorage.setItem('muted', value ? '1' : '0');
}

function tone(at, freq, length, { type = 'triangle', to = freq, vol = 0.3 } = {}) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(vol, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(master);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

function noise(at, length, { freq = 1200, to = freq, q = 1, vol = 0.3 } = {}) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = q;
  filter.frequency.setValueAtTime(freq, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(gain).connect(master);
  source.start(at);
}

const clank = (t, pitch = 1) => {
  tone(t, 520 * pitch, 0.18, { type: 'square', vol: 0.07 });
  tone(t, 1370 * pitch, 0.25, { vol: 0.12 });
  noise(t, 0.05, { freq: 3000, vol: 0.35 });
};
const melody = (t, notes, step, options) =>
  notes.forEach((n, i) => tone(t + i * step, n, step * 1.8, options));

const SOUNDS = {
  select: (t) => tone(t, 660, 0.06, { vol: 0.12, to: 880 }),
  turn: (t) => melody(t, [660, 880], 0.1, { type: 'sine', vol: 0.22 }),
  chat: (t) => melody(t, [420, 610, 500], 0.06, { type: 'square', vol: 0.05 }),
  start: (t) => { for (let i = 0; i < 7; i++) noise(t + i * 0.06, 0.05, { freq: 2200 + i * 150, vol: 0.3 }); },
  swap: (t) => { for (let i = 0; i < 3; i++) noise(t + i * 0.08, 0.07, { freq: 1800, to: 3200, vol: 0.3 }); },
  // Ratchet clicks, then the part locks in
  install: (t) => {
    for (let i = 0; i < 4; i++) noise(t + i * 0.045, 0.025, { freq: 2600, q: 4, vol: 0.5 });
    clank(t + 0.2);
  },
  fault: (t) => {
    for (let i = 0; i < 5; i++) tone(t + i * 0.055, 900 - i * 130, 0.05, { type: 'sawtooth', to: 120, vol: 0.16 });
    noise(t, 0.3, { freq: 4500, to: 700, vol: 0.25 });
  },
  block: (t) => { clank(t, 1.5); tone(t + 0.05, 2100, 0.4, { type: 'sine', vol: 0.12 }); },
  scrap: (t) => {
    noise(t, 0.5, { freq: 900, to: 120, vol: 0.7 });
    [1, 0.7, 0.85, 0.5].forEach((p, i) => clank(t + 0.08 + i * 0.1, p));
  },
  patch: (t) => { clank(t, 1.2); clank(t + 0.13, 1.35); },
  repair: (t) => { noise(t, 0.18, { freq: 1500, to: 3500, q: 5, vol: 0.4 }); melody(t + 0.15, [523, 784], 0.09); },
  lock: (t) => { clank(t, 0.8); clank(t + 0.14, 0.6); melody(t + 0.25, [392, 587, 784], 0.07); },
  magnet: (t) => { tone(t, 90, 0.45, { type: 'sawtooth', to: 420, vol: 0.16 }); clank(t + 0.45); },
  storm: (t) => {
    noise(t, 1, { freq: 500, to: 90, vol: 0.8 });
    noise(t + 0.12, 0.1, { freq: 5000, vol: 0.4 });
  },
  turbo: (t) => { tone(t, 140, 0.5, { type: 'sawtooth', to: 1100, vol: 0.14 }); noise(t, 0.5, { freq: 600, to: 4000, vol: 0.25 }); },
  win: (t) => melody(t, [523, 659, 784, 1047, 784, 1047], 0.12, { type: 'square', vol: 0.12 }),
  // Whistle up, then a crackling bang, three times
  fireworks: (t) => {
    for (let i = 0; i < 3; i++) {
      const at = t + i * 0.55;
      tone(at, 500 + i * 120, 0.35, { type: 'sine', to: 1900, vol: 0.06 });
      noise(at + 0.36, 0.45, { freq: 700, to: 150, vol: 0.5 });
      for (let k = 0; k < 6; k++) noise(at + 0.45 + k * 0.05, 0.03, { freq: 5000, vol: 0.2 });
    }
  },
  lose: (t) => melody(t, [392, 330, 262], 0.2, { vol: 0.22 }),
};

export function playSound(name, delay = 0) {
  if (muted || !SOUNDS[name]) return;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.6;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    SOUNDS[name](ctx.currentTime + 0.01 + delay);
  } catch { /* the game works fine without audio */ }
}

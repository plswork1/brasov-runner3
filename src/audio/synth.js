// Synthesis primitives and the sound-effect recipes. Everything here takes an explicit start time `t` and a
// destination node and works on ANY BaseAudioContext, so the same code runs live and in the offline check
// (scripts/audio_check.py renders it through an OfflineAudioContext and measures the result).
// Every voice disconnects itself when it ends (`onended`): a long session must not accumulate nodes.

export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

/** Small deterministic PRNG (used by the offline check and by the generative music). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const noiseCache = new WeakMap();
/** Two seconds of white noise per context (deterministic, so offline renders are reproducible). */
export function noiseBuffer(ctx) {
  let b = noiseCache.get(ctx);
  if (!b) {
    const len = Math.floor(ctx.sampleRate * 2);
    b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    const r = mulberry32(12345);
    for (let i = 0; i < len; i++) d[i] = r() * 2 - 1;
    noiseCache.set(ctx, b);
  }
  return b;
}

/** Synthesis environment: the context, a random source, the shared noise and the music pitch control. */
export function makeEnv(ctx, { rng = Math.random, pitch = null } = {}) {
  return { ctx, rng, noise: noiseBuffer(ctx), pitch, live: 0 };
}

/** 1 +- pct, for small random variation so repeats do not sound mechanical. */
export const jit = (env, pct) => 1 + (env.rng() * 2 - 1) * pct;

function finish(env, src, nodes) {
  env.live++;
  src.onended = () => {
    env.live--;
    src.disconnect();
    for (const n of nodes) n.disconnect();
  };
}

/**
 * One oscillator voice.
 * o: t, f0, f1 (glide target), glide (s), dur, type, vol, attack, sustain (hold until near the end instead of
 *    decaying), release, lp / lp1 (lowpass cutoff, sweeping to lp1 over the duration), detune (cents),
 *    pan (-1..1), pitched (follows the music pitch control: slow-motion), delay is already included in t.
 */
export function tone(env, dest, o) {
  const { ctx } = env;
  const t = o.t;
  const dur = o.dur ?? 0.12;
  const atk = Math.min(o.attack ?? 0.008, dur * 0.5);
  const vol = o.vol ?? 0.1;
  const f0 = o.f0;
  const f1 = o.f1 ?? f0;
  const osc = ctx.createOscillator();
  osc.type = o.type ?? 'sine';
  osc.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + (o.glide ?? dur));
  if (o.detune) osc.detune.value = o.detune;
  if (o.pitched && env.pitch) env.pitch.connect(osc.detune);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + atk);
  if (o.sustain) {
    const rel = Math.min(o.release ?? dur * 0.3, dur - atk);
    g.gain.setValueAtTime(vol, t + dur - rel);
  }
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const nodes = [g];
  let head = osc;
  if (o.lp) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(o.lp, t);
    if (o.lp1) f.frequency.exponentialRampToValueAtTime(o.lp1, t + dur);
    f.Q.value = o.q ?? 0.7;
    head.connect(f);
    head = f;
    nodes.push(f);
  }
  head.connect(g);
  let out = g;
  if (o.pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = o.pan;
    g.connect(p);
    out = p;
    nodes.push(p);
  }
  out.connect(dest);
  osc.start(t);
  osc.stop(t + dur + 0.03);
  finish(env, osc, nodes);
}

/**
 * A burst of filtered noise.
 * o: t, dur, vol, freq (filter), f1 (sweep target), q, type ('lowpass' | 'highpass' | 'bandpass'), attack, pan
 */
export function noiseBurst(env, dest, o) {
  const { ctx } = env;
  const t = o.t;
  const dur = o.dur ?? 0.2;
  const atk = Math.min(o.attack ?? 0.004, dur * 0.5);
  const src = ctx.createBufferSource();
  src.buffer = env.noise;
  const f = ctx.createBiquadFilter();
  f.type = o.type ?? 'lowpass';
  f.frequency.setValueAtTime(o.freq ?? 800, t);
  if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
  f.Q.value = o.q ?? 0.7;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(o.vol ?? 0.2, t + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g);
  const nodes = [f, g];
  let out = g;
  if (o.pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = o.pan;
    g.connect(p);
    out = p;
    nodes.push(p);
  }
  out.connect(dest);
  // random start offset: two identical hits never use the same slice of noise
  src.start(t, env.rng() * 0.9);
  src.stop(t + dur + 0.03);
  finish(env, src, nodes);
}

// ---- sound effects --------------------------------------------------------------------------------
// 3.9: every effect is soft on purpose. Rounded attacks, no squares or saws, no hiss above ~4 kHz, and the
// frequent ones (coin, flake, lane, tap) are short, low and quiet, because they are heard thousands of times.
// MIDI notes of a C major pentatonic ladder: the coin sound climbs it with the streak.
export const COIN_LADDER = [67, 69, 72, 74, 76, 79, 81, 84];

/** A wooden, marimba-like note: the voice of almost every effect. */
const mallet = (env, d, t, m, vol = 0.08, dur = 0.3) => {
  const f = mtof(m);
  tone(env, d, { t, f0: f, dur, vol, attack: 0.006 });
  tone(env, d, { t, f0: f * 2, dur: dur * 0.45, vol: vol * 0.16, attack: 0.006 });
};
/** Several mallet notes one after the other, ringing into each other. */
const run = (env, d, t, notes, { gap = 0.075, vol = 0.07, dur = 0.42 } = {}) => notes.forEach((m, i) => mallet(env, d, t + i * gap, m, vol, dur));
/** A puff of air: filtered low noise that swells and fades. */
const puff = (env, d, t, dur, vol, freq, f1 = freq) => noiseBurst(env, d, { t, dur, vol, freq, f1, type: 'lowpass', attack: dur * 0.35 });

export const EFFECTS = {
  /** A coin: one quiet wooden note; the pitch climbs with the streak and then swings around the top. */
  coin(env, d, t, streak = 1) {
    const n = Math.max(1, streak | 0) - 1;
    const last = COIN_LADDER.length - 1;
    const i = n <= last ? n : last - [0, 2, 1, 3][(n - last) % 4];
    mallet(env, d, t, COIN_LADDER[i], 0.075, 0.22);
  },
  /** A snowflake in the sleigh event: they come in long lines, so it is hardly more than a drip. */
  flake(env, d, t, streak = 1) {
    mallet(env, d, t, [67, 72, 74, 79, 76, 72, 81, 79][Math.max(0, streak | 0) % 8], 0.055, 0.22);
  },
  boost(env, d, t) {
    puff(env, d, t, 0.55, 0.12, 500, 1700);
    run(env, d, t, [60, 67, 72], { gap: 0.05, vol: 0.06, dur: 0.4 });
  },
  bump(env, d, t) {
    tone(env, d, { t, f0: 120, f1: 60, dur: 0.24, vol: 0.2, attack: 0.008 });
    puff(env, d, t, 0.2, 0.09, 700, 300);
  },
  nearMiss(env, d, t, chain = 1) {
    const k = 1 + 0.05 * Math.min(Math.max(1, chain | 0) - 1, 6);
    puff(env, d, t, 0.24, 0.1, 600 * k, 1500 * k);
  },
  /** Milestone of a coin streak (10, 20, 30...). */
  combo(env, d, t, streak = 10) {
    const root = 60 + Math.min(Math.floor(streak / 10), 5) * 2;
    run(env, d, t, [root, root + 4, root + 7, root + 12], { gap: 0.07, vol: 0.06 });
  },
  powerUp(env, d, t, type) {
    const root = { magnet: 60, board: 62, jetpack: 64, shield: 57, slowmo: 55 }[type] ?? 60;
    run(env, d, t, [root, root + 7, root + 12, root + 16], { gap: 0.08, vol: 0.075, dur: 0.5 });
    if (type === 'jetpack') puff(env, d, t + 0.1, 0.6, 0.13, 300, 1100);
    if (type === 'slowmo') tone(env, d, { t, f0: 440, f1: 220, dur: 0.6, vol: 0.05, attack: 0.05 });
  },
  shieldBreak(env, d, t) {
    run(env, d, t, [76, 71, 64], { gap: 0.06, vol: 0.075, dur: 0.35 });
    tone(env, d, { t, f0: 150, f1: 70, dur: 0.24, vol: 0.14, attack: 0.01 });
  },
  crown(env, d, t) {
    run(env, d, t, [67, 71, 74, 79, 83], { gap: 0.08, vol: 0.06, dur: 0.7 });
  },
  claim(env, d, t) {
    run(env, d, t, [64, 71, 76], { gap: 0.08, vol: 0.07, dur: 0.5 });
  },
  revive(env, d, t) {
    puff(env, d, t, 0.5, 0.08, 400, 1500);
    run(env, d, t, [60, 64, 67, 72, 76], { gap: 0.09, vol: 0.075, dur: 0.75 });
  },
  deny(env, d, t) {
    mallet(env, d, t, 55, 0.08, 0.16);
    mallet(env, d, t + 0.1, 52, 0.08, 0.22);
  },
  tap(env, d, t) {
    mallet(env, d, t, 69, 0.065, 0.1);
  },
  powerEnd(env, d, t) {
    run(env, d, t, [67, 62, 57], { gap: 0.09, vol: 0.055, dur: 0.35 });
  },
  superJump(env, d, t) {
    tone(env, d, { t, f0: 200, f1: 480, dur: 0.32, vol: 0.09, attack: 0.03 });
    puff(env, d, t, 0.45, 0.13, 500, 1900);
  },
  warp(env, d, t) {
    puff(env, d, t, 1, 0.14, 300, 2000);
    tone(env, d, { t, f0: 150, f1: 450, dur: 0.8, vol: 0.06, attack: 0.2 });
    run(env, d, t + 0.3, [60, 64, 67, 71, 74], { gap: 0.09, vol: 0.06, dur: 0.8 });
  },
  splash(env, d, t) {
    puff(env, d, t, 0.38, 0.14, 1800, 500);
    tone(env, d, { t, f0: 240, f1: 110, dur: 0.18, vol: 0.07, attack: 0.01 });
  },
  jump(env, d, t) {
    const k = jit(env, 0.03);
    tone(env, d, { t, f0: 230 * k, f1: 380 * k, dur: 0.16, vol: 0.075, attack: 0.015 });
  },
  slide(env, d, t) {
    puff(env, d, t, 0.26, 0.09, 1300 * jit(env, 0.05), 600);
  },
  lane(env, d, t) {
    puff(env, d, t, 0.09, 0.075, 900 * jit(env, 0.06), 600);
  },
  hit(env, d, t) {
    tone(env, d, { t, f0: 120, f1: 45, dur: 0.34, vol: 0.28, attack: 0.006 });
    puff(env, d, t, 0.26, 0.16, 900, 250);
  },
  growl(env, d, t) {
    const s = t + 0.1;
    tone(env, d, { t: s, f0: 92, f1: 62, dur: 0.75, type: 'triangle', vol: 0.14, lp: 320, attack: 0.12 });
    tone(env, d, { t: s, f0: 96, f1: 65, dur: 0.75, type: 'sawtooth', vol: 0.045, lp: 260, attack: 0.12, detune: 14 });
    puff(env, d, s, 0.7, 0.06, 260);
  },
  escape(env, d, t) {
    run(env, d, t, [64, 67, 72], { gap: 0.1, vol: 0.075, dur: 0.45 });
  },
  start(env, d, t) {
    run(env, d, t, [55, 62, 67], { gap: 0.11, vol: 0.08, dur: 0.5 });
  },
  gameOver(env, d, t) {
    run(env, d, t, [67, 64, 60, 55], { gap: 0.2, vol: 0.075, dur: 0.6 });
  },
};

/**
 * A looping noise bed (wind or jetpack): returns { src, gain, filter }. The caller owns it and must stop it.
 */
export function noiseLoop(env, dest, { type = 'lowpass', freq = 500, q = 0.7 } = {}) {
  const { ctx } = env;
  const src = ctx.createBufferSource();
  src.buffer = env.noise;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  src.connect(filter).connect(gain).connect(dest);
  src.start();
  return { src, gain, filter };
}

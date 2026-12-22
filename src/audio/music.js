// The soundtrack (all new in 3.9): one written song per level, played by a step sequencer (16 steps per bar).
// Works on any BaseAudioContext (live engine and the offline check render the very same code).
//
//  * every song has an 8-bar chord progression and two written 4-bar tunes, A and B (nothing is random);
//  * FORM decides which tune plays; in some parts the melody rests, so the loop does not get tiring;
//  * only warm voices: electric piano, nylon, flute, marimba, a dark pad, a round bass and brushed drums;
//  * layers (pad, bass, arp, drums, melody, tension) fade in and out with the run, never the notes themselves.
import { mtof, tone, noiseBurst } from './synth.js';
import { MUSIC_GAIN } from './mixer.js';

export const LAYERS = ['pad', 'bass', 'arp', 'drums', 'mel', 'tension'];
const QUAL = { maj: [0, 4, 7], min: [0, 3, 7], maj7: [0, 4, 7, 11], min7: [0, 3, 7, 10], add9: [0, 4, 7, 14] };
const PITCH = { c: 0, cs: 1, d: 2, eb: 3, e: 4, f: 5, fs: 6, g: 7, gs: 8, ab: 8, a: 9, bb: 10, b: 11 };

/** Lowest MIDI note >= lo with the given pitch class. */
const place = (pc, lo) => lo + ((((pc - lo) % 12) + 12) % 12);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (x, a, b) => clamp01((x - a) / (b - a));

/** 'fs:maj7' -> { pc, q } */
const chords = (text) => text.split(' ').map((c) => ({ pc: PITCH[c.split(':')[0]], q: c.split(':')[1] ?? 'maj' }));
/** A tune: bars split by '|', notes as name + octave / length in eighths ('r' = rest) -> [slot]: { m, slots }. */
export function tune(text) {
  const out = [];
  for (const bar of text.split('|')) {
    let used = 0;
    for (const token of bar.trim().split(/\s+/)) {
      const [name, len] = token.split('/');
      const slots = +len;
      const note = name === 'r' ? null : { m: 12 * (+name.slice(-1) + 1) + PITCH[name.slice(0, -1)], slots };
      out.push(note, ...new Array(slots - 1).fill(null));
      used += slots;
    }
    if (used !== 8) throw new Error(`A bar has ${used} eighths: ${bar}`);
  }
  return out;
}

const FORM = ['A', 'B', 'A', 'B', '-', 'B', 'A', '-']; // 4 bars each; A = first half of the chords, B = second half

// Rhythm strings: one char per step, 'x' = hit, 'o' = soft hit, '.' = nothing. Arp digits index the chord tones
// (past the last one: the same an octave up).
export const LEVELS = {
  // Poiana: a mug of hot chocolate by the slope. D major, electric piano.
  partie: {
    bpm: 98, swing: 0.12,
    chords: chords('d:add9 b:min7 g:maj7 a:maj g:maj7 a:maj fs:min7 b:min7'),
    A: tune('fs5/3 e5/1 d5/2 a4/2 | b4/3 d5/1 fs5/4 | g5/3 fs5/1 e5/2 d5/2 | e5/6 r/2'),
    B: tune('b4/2 d5/2 g5/2 fs5/2 | e5/3 cs5/1 a4/4 | a4/2 cs5/2 fs5/2 e5/2 | d5/6 r/2'),
    bass: 'x.....o.x.......', arp: '0...2...1...3...', arpInstr: 'nylon', melInstr: 'epiano',
    kick: 'x.......x.o.....', snare: '....x.......x...', hat: 'o.x.o.x.o.x.o.x.',
    padVol: 0.04, arpVol: 0.05, melVol: 0.085, bassVol: 0.17,
  },
  // The sleigh: wide, hopeful, always moving forward. G major, flute over nylon.
  polar: {
    bpm: 116, swing: 0,
    chords: chords('c:maj7 g:maj d:add9 e:min7 c:maj7 g:maj a:min7 d:maj'),
    A: tune('e5/2 g5/2 g5/1 a5/1 b5/2 | b5/3 a5/1 g5/2 d5/2 | fs5/2 a5/2 a5/1 b5/1 a5/2 | g5/4 e5/2 r/2'),
    B: tune('g5/3 e5/1 c5/2 e5/2 | d5/3 b4/1 g4/4 | a4/2 c5/2 e5/2 g5/2 | fs5/4 r/2 d5/2'),
    bass: 'x..x..x.x..x..x.', arp: '0.1.2.1.3.2.1.2.', arpInstr: 'nylon', melInstr: 'flute',
    kick: 'x...x...x...x...', snare: '....o.......o...', hat: '..x...x...x...x.',
    padVol: 0.042, arpVol: 0.045, melVol: 0.07, bassVol: 0.16,
  },
  // Republicii: an evening walk among the terraces. A minor, a soft folk nylon.
  republicii: {
    bpm: 94, swing: 0.1,
    chords: chords('a:min f:maj c:maj g:maj d:min7 a:min e:maj a:min'),
    A: tune('a4/2 c5/1 d5/1 e5/3 c5/1 | f5/2 e5/1 d5/1 c5/2 a4/2 | e5/2 g5/2 e5/1 d5/1 c5/2 | d5/3 b4/1 g4/2 r/2'),
    B: tune('d5/2 f5/2 a5/2 f5/2 | e5/3 c5/1 a4/4 | b4/2 gs4/2 b4/2 d5/2 | c5/2 b4/2 a4/2 r/2'),
    bass: 'x.......o.......', arp: '..1.2...0.1.2...', arpInstr: 'marimba', melInstr: 'nylon',
    kick: 'x.......x.......', snare: '....o.......o...', hat: 'o...x...o...x...',
    padVol: 0.036, arpVol: 0.045, melVol: 0.095, bassVol: 0.17,
  },
  // Tractorul: a warm, lazy afternoon. F major seventh chords.
  tractorul: {
    bpm: 86, swing: 0.16,
    chords: chords('f:maj7 d:min7 bb:maj7 c:maj bb:maj7 a:min7 g:min7 c:maj'),
    A: tune('a4/3 c5/1 e5/2 c5/2 | d5/3 c5/1 a4/2 f4/2 | bb4/2 d5/2 f5/3 d5/1 | e5/2 d5/1 c5/1 g4/2 r/2'),
    B: tune('d5/3 f5/1 a5/2 f5/2 | e5/3 c5/1 a4/2 c5/2 | d5/2 bb4/2 g4/2 bb4/2 | c5/6 r/2'),
    bass: 'x.....x.o.......', arp: '0..1..2...3.2...', arpInstr: 'epiano', melInstr: 'marimba',
    kick: 'x.....o.x.......', snare: '....x.......x...', hat: 'o.x.o.x.o.x.o.x.',
    padVol: 0.04, arpVol: 0.045, melVol: 0.09, bassVol: 0.17,
  },
  // AFI: a relaxed dance floor. C major / A minor.
  afi: {
    bpm: 108, swing: 0.04,
    chords: chords('a:min7 d:min7 g:maj c:maj7 f:maj7 g:maj e:min7 a:min7'),
    A: tune('e5/1 r/1 e5/1 g5/1 a5/2 g5/2 | f5/2 d5/2 a4/3 r/1 | b4/1 r/1 d5/1 e5/1 g5/2 d5/2 | e5/4 c5/2 r/2'),
    B: tune('a5/3 g5/1 f5/2 c5/2 | d5/3 e5/1 g5/4 | g5/3 e5/1 b4/2 d5/2 | c5/2 a4/4 r/2'),
    bass: 'x..o..x...x.o...', arp: '..1...2...1...3.', arpInstr: 'epiano', melInstr: 'marimba',
    kick: 'x...x...x...x...', snare: '....o.......o...', hat: '..x...x...x...x.',
    padVol: 0.038, arpVol: 0.055, melVol: 0.085, bassVol: 0.16,
  },
  // Noua: the lake at dusk. E flat major, slow flute, almost no drums.
  noua: {
    bpm: 74, swing: 0,
    chords: chords('eb:maj7 c:min7 ab:maj7 bb:maj ab:maj7 g:min7 f:min7 bb:maj'),
    A: tune('g4/4 bb4/2 eb5/2 | d5/3 c5/1 g4/4 | c5/4 eb5/2 g5/2 | f5/6 r/2'),
    B: tune('eb5/4 c5/2 ab4/2 | bb4/4 d5/4 | c5/2 ab4/2 f4/2 c5/2 | bb4/6 r/2'),
    bass: 'x...............', arp: '0...1...2...3...', arpInstr: 'epiano', melInstr: 'flute',
    kick: 'x...............', snare: '................', hat: '....o.......o...',
    padVol: 0.046, arpVol: 0.05, melVol: 0.075, bassVol: 0.15,
  },
};
export const LEVEL_IDS = Object.keys(LEVELS);

// ---- instruments (all "pitched": they follow the slow-motion pitch bend) ------------------------------
const INSTR = {
  epiano(env, d, t, m, dur, vol) {
    const f = mtof(m);
    tone(env, d, { t, f0: f, dur: Math.max(0.7, dur * 1.2), vol, attack: 0.012, pitched: true });
    tone(env, d, { t, f0: f * 2, dur: 0.3, vol: vol * 0.14, attack: 0.01, pitched: true });
    tone(env, d, { t, f0: f * 1.003, dur: 0.6, vol: vol * 0.3, type: 'triangle', lp: 900, attack: 0.012, pitched: true });
  },
  nylon(env, d, t, m, dur, vol) {
    const f = mtof(m);
    tone(env, d, { t, f0: f, dur: 0.65, vol, type: 'triangle', lp: 1700, lp1: 420, attack: 0.007, pitched: true });
    tone(env, d, { t, f0: f, dur: 0.4, vol: vol * 0.4, attack: 0.007, pitched: true });
  },
  marimba(env, d, t, m, dur, vol) {
    const f = mtof(m);
    tone(env, d, { t, f0: f, dur: 0.5, vol, attack: 0.006, pitched: true });
    tone(env, d, { t, f0: f * 2, dur: 0.16, vol: vol * 0.13, attack: 0.006, pitched: true });
  },
  flute(env, d, t, m, dur, vol) {
    const f = mtof(m);
    const len = Math.max(0.28, dur * 0.98);
    tone(env, d, { t, f0: f, dur: len, vol, attack: 0.06, sustain: true, release: len * 0.45, pitched: true });
    tone(env, d, { t, f0: f * 1.004, dur: len, vol: vol * 0.4, type: 'triangle', lp: 1300, attack: 0.08, sustain: true, release: len * 0.45, pitched: true });
  },
};

const DRUM = {
  kick(env, d, t, v) {
    tone(env, d, { t, f0: 105, f1: 46, dur: 0.2, vol: 0.26 * v, attack: 0.006 });
  },
  // a brush, not a snare drum
  snare(env, d, t, v) {
    noiseBurst(env, d, { t, dur: 0.13, vol: 0.06 * v, freq: 1500, type: 'bandpass', q: 0.6, attack: 0.012 });
  },
  // a small shaker
  hat(env, d, t, v) {
    noiseBurst(env, d, { t, dur: 0.05, vol: 0.022 * v, freq: 4200, type: 'bandpass', q: 0.8, attack: 0.012 });
  },
};

/** The layer mix (0..1 each) for the state of the run. */
export function layerMix({ state = 'playing', speedK = 0, chasing = false } = {}) {
  const playing = state === 'playing' || state === 'dying';
  const k = clamp01(speedK);
  if (!playing) {
    const menu = state === 'menu';
    return { pad: 1, bass: menu ? 0.6 : 0.5, arp: 0.8, drums: 0, mel: menu ? 0.8 : 0.3, tension: 0 };
  }
  return {
    pad: 1,
    bass: 0.75 + 0.25 * k,
    arp: 0.7 + 0.3 * k,
    drums: 0.35 + 0.65 * smooth(k, 0, 0.4),
    mel: 0.6 + 0.4 * smooth(k, 0, 0.5),
    tension: chasing ? 1 : 0,
  };
}

/** One song playing into `dest`: owns a bus, one gain per layer and the step counter. */
export class Song {
  constructor(env, dest, levelId) {
    this.env = env;
    this.id = levelId;
    this.def = LEVELS[levelId];
    const { ctx } = env;
    this.bus = ctx.createGain();
    this.bus.connect(dest);
    this.layers = {};
    this.want = {};
    for (const n of LAYERS) {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(this.bus);
      this.layers[n] = g;
      this.want[n] = 0;
    }
    this.step = 0;
    this.next = 0; // time of the next step
  }

  stepDur(tempoMul = 1) {
    return 60 / (this.def.bpm * tempoMul) / 4;
  }

  /** Move the layers towards `mix`; `immediate` (offline) sets them at once. */
  setMix(mix, immediate = false) {
    const now = this.env.ctx.currentTime;
    for (const n of LAYERS) {
      const v = mix[n] ?? 0;
      this.want[n] = v;
      const p = this.layers[n].gain;
      if (immediate) p.setValueAtTime(v, now);
      else p.setTargetAtTime(v, now, 0.35);
    }
  }

  /** Schedule every step that starts before `tEnd`. */
  scheduleUntil(tEnd, tempoMul = 1) {
    const sd = this.stepDur(tempoMul);
    while (this.next < tEnd) {
      // swing: every second eighth comes a little late
      const late = this.step % 4 >= 2 ? sd * 2 * this.def.swing : 0;
      this.playStep(this.step, this.next + late, sd);
      this.next += sd;
      this.step++;
    }
  }

  playStep(step, t, sd) {
    const { env, def, layers: L, want } = this;
    const bar = (step / 16) | 0;
    const s = step % 16;
    const part = FORM[((bar / 4) | 0) % FORM.length];
    const half = part === '-' ? ((bar / 4) | 0) % 2 : +(part === 'B');
    const ch = def.chords[half * 4 + (bar % 4)];
    const iv = QUAL[ch.q];

    if (want.pad > 0.02 && s === 0) {
      const dur = sd * 16 * 1.05;
      const atk = Math.min(0.4, sd * 16 * 0.3);
      iv.forEach((i, n) => {
        const f = mtof(place((ch.pc + i) % 12, 52));
        tone(env, L.pad, { t, f0: f, dur, vol: def.padVol, type: 'triangle', lp: 750, attack: atk, sustain: true, release: 0.5, detune: n % 2 ? 6 : -6, pitched: true });
        tone(env, L.pad, { t, f0: f, dur, vol: def.padVol * 0.8, attack: atk, sustain: true, release: 0.5, pitched: true });
      });
    }

    const bc = def.bass[s];
    if (want.bass > 0.02 && bc !== '.') {
      const root = place(ch.pc, 33);
      const m = bc === 'o' ? root + 7 : root;
      const f = mtof(m);
      const dur = sd * 2.4;
      tone(env, L.bass, { t, f0: f, dur, vol: def.bassVol, type: 'triangle', lp: 420, attack: 0.018, pitched: true });
      tone(env, L.bass, { t, f0: f, dur, vol: def.bassVol * 0.7, attack: 0.01, pitched: true });
    }

    const ac = def.arp[s];
    if (want.arp > 0.02 && ac !== '.') {
      const tones = iv.map((i) => place((ch.pc + i) % 12, 57)).sort((x, y) => x - y);
      const i = +ac;
      const m = i < tones.length ? tones[i] : tones[i % tones.length] + 12;
      INSTR[def.arpInstr](env, L.arp, t, m, sd * 2, def.arpVol);
    }

    if (want.drums > 0.02) {
      if (def.kick[s] !== '.') DRUM.kick(env, L.drums, t, def.kick[s] === 'o' ? 0.6 : 1);
      if (def.snare[s] !== '.') DRUM.snare(env, L.drums, t, def.snare[s] === 'o' ? 0.6 : 1);
      if (def.hat[s] !== '.') DRUM.hat(env, L.drums, t, def.hat[s] === 'o' ? 0.6 : 1);
    }

    if (want.mel > 0.02 && s % 2 === 0 && part !== '-') {
      const note = def[part][(bar % 4) * 8 + s / 2];
      if (note) INSTR[def.melInstr](env, L.mel, t, note.m, note.slots * sd * 2, def.melVol);
    }

    if (want.tension > 0.02) {
      // the bear is close: a low fifth and a slow heartbeat under the song, nothing shrill
      if (s === 0) {
        const f = mtof(place(ch.pc, 36));
        const dur = sd * 16 * 1.05;
        for (const [k, vol] of [[1, 0.09], [1.5, 0.045]]) tone(env, L.tension, { t, f0: f * k, dur, vol, type: 'triangle', lp: 300, attack: 0.3, sustain: true, release: 0.4, pitched: true });
      }
      if (s % 8 === 0 || s % 8 === 2) tone(env, L.tension, { t, f0: 78, f1: 44, dur: 0.2, vol: s % 8 === 0 ? 0.2 : 0.12, attack: 0.008 });
    }
  }

  /** Fade out and free everything (the already scheduled notes die with the bus). */
  dispose() {
    try {
      this.bus.disconnect();
      for (const n of LAYERS) this.layers[n].disconnect();
    } catch {
      /* already gone */
    }
  }
}

// ---- live engine -----------------------------------------------------------------------------------------
const STATE_GAIN = { menu: 0.65, playing: 1, dying: 0.5, paused: 0.3, revive: 0.3, gameover: 0.35 };
const STATE_LP = { menu: 9000, playing: 16000, dying: 1500, paused: 800, revive: 800, gameover: 900 };
const AHEAD = 0.5; // seconds scheduled in advance
const TICK_MS = 100;

export class MusicEngine {
  /**
   * @param env    synthesis env (env.pitch = ConstantSourceNode feeding the music oscillators' detune)
   * @param mixer  result of createMixer
   */
  constructor(env, mixer) {
    this.env = env;
    this.mixer = mixer;
    this.song = null;
    this.timer = null;
    this.fadeTimers = new Set();
    this.info = { state: 'menu', biome: 'partie', speedK: 0, chasing: false, timeScale: 1 };
    this.acc = 1;
    this.enabled = false;
  }

  /** Start / stop everything (music off, muted, or the page is not allowed to make sound). */
  setEnabled(on) {
    on = !!on;
    if (on === this.enabled) return;
    this.enabled = on;
    if (on) {
      if (!this.timer) this.timer = setInterval(() => this.tick(), TICK_MS);
      this.acc = 1;
      this.apply(true);
    } else {
      clearInterval(this.timer);
      this.timer = null;
      this.dropSong(this.song, 0.15);
      this.song = null;
    }
  }

  update(dt, info) {
    Object.assign(this.info, info);
    if (!this.enabled) return;
    this.acc += dt;
    if (this.acc < 0.1) return;
    this.acc = 0;
    this.apply(false);
  }

  /** Song of the current level, layer mix, bus level, filter and slow-motion bend. */
  apply(first) {
    const { ctx } = this.env;
    const now = ctx.currentTime;
    const info = this.info;
    if (!this.song || this.song.id !== info.biome) {
      if (!LEVELS[info.biome]) return;
      const old = this.song;
      this.song = new Song(this.env, this.mixer.musicIn, info.biome);
      this.song.next = now + 0.08;
      this.song.bus.gain.setValueAtTime(0.0001, now);
      this.song.bus.gain.linearRampToValueAtTime(1, now + (first || !old ? 0.3 : 0.9));
      this.song.setMix(layerMix(info), true);
      this.dropSong(old, 0.8);
    }
    this.song.setMix(layerMix(info));
    const ts = Math.max(0.3, Math.min(1, info.timeScale ?? 1));
    const slow = 1 - ts; // 0 normal .. ~0.7
    const { musicBus, musicFilter } = this.mixer;
    musicBus.gain.setTargetAtTime(MUSIC_GAIN * (this.mixer.musicVolume ?? 1) * (STATE_GAIN[info.state] ?? 1), now, 0.25);
    musicFilter.frequency.setTargetAtTime(Math.min(STATE_LP[info.state] ?? 16000, 16000 - slow * 16000), now, 0.3);
    if (this.env.pitch) this.env.pitch.offset.setTargetAtTime(1200 * Math.log2(0.7 + 0.3 * ts), now, 0.3);
    if (first) this.tick();
  }

  tick() {
    const song = this.song;
    if (!song) return;
    const { ctx } = this.env;
    const now = ctx.currentTime;
    const ts = Math.max(0.3, Math.min(1, this.info.timeScale ?? 1));
    if (song.next < now) song.next = now + 0.03; // the page was busy or hidden: resume without a burst
    song.scheduleUntil(now + AHEAD, 0.6 + 0.4 * ts);
  }

  dropSong(song, fade) {
    if (!song) return;
    const { ctx } = this.env;
    const now = ctx.currentTime;
    song.bus.gain.cancelScheduledValues(now);
    song.bus.gain.setValueAtTime(song.bus.gain.value, now);
    song.bus.gain.linearRampToValueAtTime(0.0001, now + fade);
    const h = setTimeout(() => {
      this.fadeTimers.delete(h);
      song.dispose();
    }, (fade + AHEAD + 0.5) * 1000);
    this.fadeTimers.add(h);
  }
}

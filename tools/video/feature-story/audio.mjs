// Sound for the feature-story video: a music bed and small UI sounds, all
// synthesized here (nothing downloaded or copyrighted), the voice-over placed
// on the timeline, the music ducked under the voice, then a 48 kHz stereo WAV.
import fs from 'node:fs';

export const RATE = 48000;

// ── WAV in and out ─────────────────────────────────────────────────────────

/** Reads a PCM16 or float32 WAV, skipping unknown chunks. Returns mono samples at 48 kHz. */
export function readWavMono(file) {
  const buf = fs.readFileSync(file);
  let pos = 12, fmt = null, data = null;
  while (pos + 8 <= buf.length) {
    const id = buf.toString('ascii', pos, pos + 4), size = buf.readUInt32LE(pos + 4);
    if (id === 'fmt ') fmt = { format: buf.readUInt16LE(pos + 8), channels: buf.readUInt16LE(pos + 10), rate: buf.readUInt32LE(pos + 12), bits: buf.readUInt16LE(pos + 22) };
    if (id === 'data') data = buf.subarray(pos + 8, pos + 8 + size);
    pos += 8 + size + (size % 2);
  }
  if (!fmt || !data) throw new Error(`Not a WAV file: ${file}`);
  const float = fmt.format === 3 || (fmt.format === 0xfffe && fmt.bits === 32);
  const step = (fmt.bits / 8) * fmt.channels, n = Math.floor(data.length / step);
  const mono = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let c = 0; c < fmt.channels; c++) {
      const at = i * step + c * (fmt.bits / 8);
      sum += float ? data.readFloatLE(at) : data.readInt16LE(at) / 32768;
    }
    mono[i] = sum / fmt.channels;
  }
  if (fmt.rate === RATE) return mono;
  const out = new Float32Array(Math.round(n * RATE / fmt.rate)); // linear resample
  for (let i = 0; i < out.length; i++) {
    const x = i * fmt.rate / RATE, j = Math.floor(x), k = x - j;
    out[i] = (mono[j] || 0) * (1 - k) + (mono[j + 1] || 0) * k;
  }
  return out;
}

/** Writes stereo float samples as a 16-bit PCM WAV. */
export function writeWav(file, left, right) {
  const n = left.length, buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(RATE, 24); buf.writeUInt32LE(RATE * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 4, 40);
  const s = x => Math.max(-32767, Math.min(32767, Math.round(x * 32767)));
  for (let i = 0; i < n; i++) { buf.writeInt16LE(s(left[i]), 44 + i * 4); buf.writeInt16LE(s(right[i]), 46 + i * 4); }
  fs.writeFileSync(file, buf);
}

/** Where speech really starts and ends (seconds), ignoring the silence around it. */
export function speechBounds(samples, threshold = 0.01) {
  let a = 0, b = samples.length - 1;
  while (a < samples.length && Math.abs(samples[a]) < threshold) a++;
  while (b > a && Math.abs(samples[b]) < threshold) b--;
  return { start: a / RATE, end: (b + 1) / RATE };
}

// ── Synthesis helpers ──────────────────────────────────────────────────────

const TAU = Math.PI * 2;
const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);
const smooth = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
let seed = 7;
const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; };

// A warm pad, a sub bass, soft plucks and a soft pulse; their levels follow `energy(t)`.
// Fmaj9 · Am7 · Dm9 · B♭maj7(♯11), three seconds each.
const CHORDS = [
  { root: 41, notes: [53, 60, 64, 67, 69] },
  { root: 45, notes: [57, 60, 64, 67, 72] },
  { root: 38, notes: [53, 57, 60, 62, 64] },
  { root: 46, notes: [58, 62, 65, 69, 76] },
];
const BAR = 3; // seconds per chord (80 bpm, four beats)

/**
 * The music bed. `energy(t)` (0..1) sets how much of the band plays; `end` is when the
 * last chord rings out (the bed resolves on Fmaj9 and fades by `duration`).
 */
export function music(duration, energy, end) {
  const n = Math.ceil(duration * RATE), L = new Float32Array(n), R = new Float32Array(n);
  let lpL = 0, lpR = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    const resolved = t >= end;
    const bar = resolved ? 0 : Math.floor(t / BAR) % CHORDS.length;
    const inBar = resolved ? t - end : t % BAR;
    const prev = CHORDS[(bar + CHORDS.length - 1) % CHORDS.length], chord = CHORDS[bar];
    const fadeIn = smooth(inBar / 1.1); // chords cross-fade over a second
    const e = energy(t);
    let l = 0, r = 0;
    const voice = (notes, gain) => {
      for (let k = 0; k < notes.length; k++) {
        const f = hz(notes[k]);
        const a = Math.sin(TAU * f * 1.0023 * t) + 0.32 * Math.sin(TAU * 2 * f * t + k) + 0.12 * Math.sin(TAU * 3 * f * t);
        const b = Math.sin(TAU * f * 0.9977 * t + 1.3) + 0.32 * Math.sin(TAU * 2 * f * t + k + 0.7) + 0.12 * Math.sin(TAU * 3 * f * t + 0.4);
        const tremolo = 0.88 + 0.12 * Math.sin(TAU * 0.21 * t + k);
        l += a * gain * tremolo; r += b * gain * tremolo;
      }
    };
    voice(chord.notes, 0.055 * fadeIn);
    if (!resolved) voice(prev.notes, 0.055 * (1 - fadeIn));
    // Sub bass: the chord's root, an octave down, swelling in with the energy.
    const sub = Math.sin(TAU * hz(chord.root - 12) * t) * 0.12 * smooth((e - 0.2) / 0.3) * fadeIn;
    l += sub; r += sub;
    // Plucks: eighth notes up the chord, panned left and right.
    const pluckOn = smooth((e - 0.45) / 0.25);
    if (pluckOn > 0 && !resolved) {
      const step = BAR / 8, j = Math.floor(inBar / step), dt = inBar - j * step;
      const f = hz(chord.notes[(j * 3) % chord.notes.length] + 12);
      const p = Math.sin(TAU * f * t) * Math.exp(-dt / 0.16) * 0.05 * pluckOn;
      if (j % 2) r += p; else l += p;
    }
    // Pulse: a soft thump on beats one and three.
    const pulseOn = smooth((e - 0.7) / 0.2);
    if (pulseOn > 0 && !resolved) {
      const dt = inBar % (BAR / 2);
      const th = Math.sin(TAU * (55 + 40 * Math.exp(-dt / 0.05)) * dt) * Math.exp(-dt / 0.18) * 0.13 * pulseOn;
      l += th; r += th;
    }
    // Gentle low-pass, then the overall level and the final fade.
    lpL += (l - lpL) * 0.19; lpR += (r - lpR) * 0.19;
    const level = (0.6 + 0.4 * e) * smooth(t / 1.2) * (1 - smooth((t - (duration - 3)) / 3));
    L[i] = lpL * level; R[i] = lpR * level;
  }
  return [L, R];
}

/** Small UI sounds: tick (a chip appears), chime (an approval), whoosh (a scene changes), rise, hit (the logo). */
export function sfx(duration, cues) {
  const n = Math.ceil(duration * RATE), L = new Float32Array(n), R = new Float32Array(n);
  const add = (at, len, fn, pan = 0) => {
    const s = Math.floor(at * RATE), m = Math.floor(len * RATE);
    for (let i = 0; i < m && s + i < n; i++) { if (s + i < 0) continue; const v = fn(i / RATE); L[s + i] += v * (1 - pan) ; R[s + i] += v * (1 + pan); }
  };
  for (const c of cues) {
    const pan = c.pan || 0;
    if (c.kind === 'tick') add(c.at, 0.12, t => (Math.sin(TAU * 1900 * t) * 0.7 + Math.sin(TAU * 3800 * t) * 0.3) * Math.exp(-t / 0.018) * 0.07, pan);
    if (c.kind === 'chime') add(c.at, 0.9, t => (Math.sin(TAU * hz(88) * t) + 0.6 * Math.sin(TAU * hz(95) * t)) * Math.exp(-t / 0.28) * smooth(t / 0.004) * 0.035, pan);
    if (c.kind === 'error') add(c.at, 0.5, t => (Math.sin(TAU * hz(62) * t) + 0.7 * Math.sin(TAU * hz(63) * t)) * Math.exp(-t / 0.16) * smooth(t / 0.004) * 0.05, pan);
    if (c.kind === 'whoosh') {
      let lp = 0, lp2 = 0;
      add(c.at - 0.25, 0.7, t => { const x = noise(); lp += (x - lp) * 0.08; lp2 += (lp - lp2) * 0.5; const env = t < 0.3 ? smooth(t / 0.3) : Math.exp(-(t - 0.3) / 0.12); return (lp - lp2) * env * 0.16; }, pan);
    }
    if (c.kind === 'rise') {
      let lp = 0;
      add(c.at - 1.6, 1.7, t => { const x = noise(); const k = 0.02 + 0.2 * (t / 1.7); lp += (x - lp) * k; return lp * smooth(t / 1.6) * 0.05; });
    }
    if (c.kind === 'hit') add(c.at, 2.5, t => (Math.sin(TAU * (48 + 30 * Math.exp(-t / 0.08)) * t) * 0.5 * Math.exp(-t / 0.5) + Math.sin(TAU * hz(89) * t) * 0.04 * Math.exp(-t / 0.9)) * 0.42);
  }
  return [L, R];
}

/**
 * Places each voice line at its start time, ducks the music under the voice,
 * adds the UI sounds and writes the WAV. Returns peak and loudness figures.
 */
export function mixdown({ duration, voice, musicBed, effects, out }) {
  const n = Math.ceil(duration * RATE);
  const vo = new Float32Array(n);
  for (const v of voice) {
    const s = Math.round(v.at * RATE);
    for (let i = 0; i < v.samples.length && s + i < n; i++) if (s + i >= 0) vo[s + i] += v.samples[i];
  }
  // The voice at a steady level: peaks around −3 dBFS.
  let vPeak = 0; for (let i = 0; i < n; i++) vPeak = Math.max(vPeak, Math.abs(vo[i]));
  const vGain = vPeak > 0 ? 0.7 / vPeak : 1;
  // Ducking: follow the voice's loudness, pull the music down about 9 dB while it speaks,
  // and let it come back slowly, so short pauses between lines stay calm.
  const L = new Float32Array(n), R = new Float32Array(n);
  let env = 0;
  const attack = 1 - Math.exp(-1 / (0.04 * RATE)), release = 1 - Math.exp(-1 / (0.9 * RATE));
  for (let i = 0; i < n; i++) {
    const a = Math.abs(vo[i] * vGain);
    env += (a - env) * (a > env ? attack : release);
    const duck = 1 - 0.65 * Math.min(1, env / 0.08);
    const m = 0.75 * duck;
    const v = vo[i] * vGain;
    L[i] = v + musicBed[0][i] * m + effects[0][i];
    R[i] = v + musicBed[1][i] * m + effects[1][i];
  }
  // Safety: a soft limiter above −1 dBFS.
  let peak = 0, sum = 0;
  for (let i = 0; i < n; i++) {
    for (const ch of [L, R]) {
      const x = ch[i], ax = Math.abs(x);
      ch[i] = ax > 0.89 ? Math.sign(x) * (0.89 + 0.1 * Math.tanh((ax - 0.89) / 0.1)) : x;
      peak = Math.max(peak, Math.abs(ch[i])); sum += ch[i] * ch[i];
    }
  }
  writeWav(out, L, R);
  return { peakDb: 20 * Math.log10(peak), rmsDb: 10 * Math.log10(sum / (2 * n)) };
}

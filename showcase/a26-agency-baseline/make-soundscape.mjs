/**
 * Physics-driven soundscape synthesizer for a26-agency-baseline (70.71 s, 48 kHz stereo).
 * Pure deterministic synthesis (no samples):
 *   Act 1 (0..10.07s):   quiet room pulse + sluggish 1 Hz clock ticks
 *   Act 2 (10.07..20.39): rising highway hum + passing light-pole whooshes at 130 km/h
 *   Act 3 (20.39..33.97): hum softens into calm cabin serenity (you hear normalization)
 *   Act 4 (33.97..43.91): pitch-drop downshift into quiet + slow heavy 50 km/h ticks
 *   Act 5 (43.91..57.74): airy harmonic pulses for AI tasks, settling into a calm baseline pad
 *   Act 6 (57.74..70.71): clunky manual double-tick on non-AI form -> warm resolving chord fade
 *
 * Usage: node make-soundscape.mjs <out.wav>
 */
import fs from 'node:fs';
import path from 'node:path';

const out = process.argv[2];
if (!out) {
  console.error('Usage: node make-soundscape.mjs <out.wav>');
  process.exit(1);
}

const SR = 48000;
const DUR = 70.71;
const N = Math.round(SR * DUR);
const L = new Float32Array(N);
const R = new Float32Array(N);

const T1 = 10.07, T2 = 20.39, T3 = 33.97, T4 = 43.91, T5 = 57.74;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = u => { const c = clamp(u); return c * c * (3 - 2 * c); };
const lerp = (a, b, u) => a + (b - a) * u;

let seed = 0x13050;
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

function add(t0, len, pan, fn) {
  const s0 = Math.max(0, Math.round(t0 * SR));
  const s1 = Math.min(N, Math.round((t0 + len) * SR));
  const gl = Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = s0; i < s1; i++) {
    const v = fn((i - s0) / SR);
    L[i] += v * gl;
    R[i] += v * gr;
  }
}

// 1. Continuous physics bed (highway engine hum -> calm cabin -> airy AI pad -> warm closing chord)
let ph1 = 0, ph2 = 0, ph3 = 0, lpNoise = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const n = rand() * 2 - 1;
  lpNoise = lpNoise * 0.985 + n * 0.015;

  let vL = 0, vR = 0;

  if (t < T4 + 0.8) {
    // Highway / cabin hum (Acts 1-4)
    const mergeU = smooth((t - T1) / 3.8);
    const normU = smooth((t - T2) / 10.0);
    const exitU = smooth((t - T3) / 3.0);
    const act1In = smooth(t / 1.0);
    const hwOut = 1 - smooth((t - (T4 - 0.5)) / 1.2);

    const baseHz = t < T1 ? 58 : t < T3 ? lerp(62, 108, mergeU) : lerp(108, 52, exitU);
    ph1 += (2 * Math.PI * baseHz) / SR;
    ph2 += (2 * Math.PI * baseHz * 1.502) / SR;

    const humAmp = t < T1
      ? 0.035 * act1In
      : (t < T3 ? lerp(0.11, 0.055, normU) : lerp(0.055, 0.025, exitU)) * hwOut;
    const roadNoiseAmp = (t >= T1 && t < T3 ? lerp(0.16, 0.04, normU) : 0.02) * hwOut;

    const tone = Math.sin(ph1) * 0.7 + Math.sin(ph2) * 0.3 * (1 - normU * 0.5);
    vL += tone * humAmp + lpNoise * roadNoiseAmp;
    vR += tone * humAmp + lpNoise * roadNoiseAmp * 0.96;
  }

  if (t >= T4 - 0.6) {
    // AI harmonic pad & closing chord (Acts 5-6)
    const padIn = smooth((t - (T4 - 0.6)) / 1.6);
    const fadeOut = 1 - smooth((t - (DUR - 2.4)) / 2.2);
    const f1 = 110.0;   // A2
    const f2 = 164.81;  // E3
    const f3 = t >= T5 + 6.4 ? 220.0 : 196.0; // G3 -> clean A3 resolve on payoff
    ph1 += (2 * Math.PI * f1) / SR;
    ph2 += (2 * Math.PI * f2) / SR;
    ph3 += (2 * Math.PI * f3) / SR;
    const amp = 0.055 * padIn * fadeOut;
    vL += (Math.sin(ph1) * 0.5 + Math.sin(ph2) * 0.3 + Math.sin(ph3) * 0.22) * amp;
    vR += (Math.sin(ph1) * 0.5 + Math.sin(ph2 + 0.08) * 0.3 + Math.sin(ph3 - 0.08) * 0.22) * amp;
  }

  L[i] += vL;
  R[i] += vR;
}

// 2. Act 1: sluggish 1.15 s clock ticks during hook
for (let t = 1.1; t < T1 - 1.5; t += 1.15) {
  add(t, 0.045, 0, s => Math.sin(2 * Math.PI * 820 * s) * Math.exp(-s * 95) * 0.14);
}

// 3. Act 2: passing light-pole Doppler whooshes at 130 km/h (fading into Act 3)
for (let k = 0; k < 10; k++) {
  const tk = T1 + 1.2 + k * 0.95;
  if (tk > T2 + 2.0) break;
  const pan = k % 2 === 0 ? -0.65 : 0.65;
  add(tk, 0.36, pan, s => {
    const env = Math.sin((s / 0.36) * Math.PI);
    const f = lerp(420, 170, s / 0.36);
    return env * (Math.sin(2 * Math.PI * f * s) * 0.05 + (rand() * 2 - 1) * 0.045);
  });
}

// 4. Act 4: slow, heavy 50 km/h turn-signal / metronome ticks
for (let t = T3 + 1.6; t < T4 - 0.6; t += 1.25) {
  add(t, 0.05, 0.15, s => Math.sin(2 * Math.PI * 520 * s) * Math.exp(-s * 75) * 0.18);
  add(t + 0.14, 0.04, -0.15, s => Math.sin(2 * Math.PI * 390 * s) * Math.exp(-s * 85) * 0.11);
}

// 5. Act 5: crisp airy AI task chimes (brighter in week 1, quieter as normalized)
const chimeNotes = [523.25, 659.25, 783.99, 987.77, 880.0];
for (let k = 0; k < 12; k++) {
  const tk = T4 + 0.9 + k * 0.95;
  if (tk > T5 - 0.5) break;
  const fade = lerp(1.0, 0.25, clamp((tk - T4) / (T5 - T4)));
  const f = chimeNotes[k % chimeNotes.length];
  add(tk, 0.22, (k % 2 ? 0.35 : -0.35), s => Math.sin(2 * Math.PI * f * s) * Math.exp(-s * 16) * 0.09 * fade);
}

// 6. Act 6: clunky mechanical thud when manual non-AI form drops in
add(T5 + 0.25, 0.12, 0, s => (Math.sin(2 * Math.PI * 145 * s) * 0.26 + (rand() * 2 - 1) * 0.08) * Math.exp(-s * 32));
for (let t = T5 + 1.4; t < T5 + 5.8; t += 1.35) {
  add(t, 0.05, 0, s => Math.sin(2 * Math.PI * 460 * s) * Math.exp(-s * 80) * 0.15);
}

// Normalize peak to -3 dBFS
let peak = 0;
for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const norm = peak > 0 ? 10 ** (-3 / 20) / peak : 1;

const data = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
  data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * norm)) * 32767), i * 4);
  data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * norm)) * 32767), i * 4 + 2);
}
const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + data.length, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(2, 22);
header.writeUInt32LE(SR, 24);
header.writeUInt32LE(SR * 4, 28);
header.writeUInt16LE(4, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(data.length, 40);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, Buffer.concat([header, data]));
console.log(`Wrote ${out}: ${DUR} s, ${SR} Hz stereo`);

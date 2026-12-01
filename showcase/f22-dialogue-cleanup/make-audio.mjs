/** Add reproducible recording defects to the spoken excerpt. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORK = path.join(HERE, 'work');
const RATE = 48000;
const DURATION = 6;

/** Small seeded PRNG (mulberry32) so every run draws the same noise. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(22);

const n = DURATION * RATE;
const pcm = fs.readFileSync(path.join(WORK, 'speech.f32'));
if (pcm.length !== n * 4) throw new Error('Expected six seconds of mono float32 speech at 48 kHz');
// Noise: hum with harmonics, hiss, and about two clicks per second at random places.
const out = new Float32Array(n);
for (let i = 0; i < n; i++) {
  const t = i / RATE;
  const hum = 0.025 * Math.sin(2 * Math.PI * 50 * t) + 0.008 * Math.sin(2 * Math.PI * 100 * t) + 0.003 * Math.sin(2 * Math.PI * 150 * t);
  const hiss = (rand() * 2 - 1) * 0.009;
  out[i] = pcm.readFloatLE(i * 4) + hum + hiss;
}
for (let c = 0; c < DURATION * 2; c++) {
  const at = Math.floor((0.2 + rand() * (DURATION - 0.4)) * RATE);
  const amp = (rand() < 0.5 ? -1 : 1) * (0.18 + rand() * 0.10);
  // A click: a fast attack and a ringing decay over about 1.5 ms (one-sided, like a pop).
  for (let k = 0; k < 72; k++) out[at + k] += amp * Math.exp(-k / 10);
}

/** Writes 16-bit mono PCM WAV. */
function writeWav(file, samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(RATE, 24);
  buf.writeUInt32LE(RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  }
  fs.writeFileSync(file, buf);
}

fs.mkdirSync(WORK, { recursive: true });
writeWav(path.join(WORK, 'noisy.wav'), out);

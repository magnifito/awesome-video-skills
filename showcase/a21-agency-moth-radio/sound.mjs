import fs from 'node:fs';
import './score.js';

const { pulses, duration } = globalThis.mothScore;
const rate = 48000;
const samples = new Float32Array(rate * duration * 2);
for (const { time, length } of pulses) {
  const offset = Math.round(time * rate);
  for (let i = 0; i < length * rate; i++) {
    const t = i / rate;
    const edge = Math.min(1, t / 0.01, (length - t) / 0.01);
    const phase = 2 * Math.PI * 554 * t;
    const value = edge * (0.28 * Math.sin(phase) + 0.035 * Math.sin(2 * phase));
    samples[(offset + i) * 2] = value;
    samples[(offset + i) * 2 + 1] = value;
  }
}
fs.writeFileSync('work/stereo.f32', Buffer.from(samples.buffer));

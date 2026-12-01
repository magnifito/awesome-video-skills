import fs from 'node:fs';
import './score.js';

const { duration, kick, snare, hat, start, step } = globalThis.breakScore;
const rate = 48000;
const samples = new Float32Array(duration * rate * 2);
let seed = 193;
function noise() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
}
for (const [instrument, beats] of Object.entries({ kick, snare, hat })) {
  for (const beat of beats) {
    const onset = Math.round((start + step * beat) * rate);
    const length = instrument === 'kick' ? 0.31 : instrument === 'hat' ? 0.095 : 0.17;
    let previous = 0;
    for (let i = 0; i < length * rate; i++) {
      const t = i / rate;
      const white = noise();
      let value;
      if (instrument === 'kick') {
        const phase = 2 * Math.PI * (53 * t + 6 * (1 - Math.exp(-34 * t)));
        value = 0.72 * Math.sin(phase) * Math.exp(-16 * t);
      } else if (instrument === 'snare') {
        value = (0.50 * white + 0.18 * Math.sin(2 * Math.PI * 173 * t)) * Math.exp(-34 * t);
      } else {
        value = 0.17 * (white - previous) * Math.exp(-65 * t);
      }
      previous = white;
      const index = (onset + i) * 2;
      const edge = Math.min(1, i / 55, (length * rate - i) / 100);
      samples[index] += value * edge * (instrument === 'hat' ? 0.67 : 0.94);
      samples[index + 1] += value * edge * (instrument === 'hat' ? 1 : 0.9);
    }
  }
}
fs.writeFileSync('work/stereo.f32', Buffer.from(samples.buffer));

import fs from 'node:fs';
import './score.js';

const { duration, calls, frequencies, delay, length } = globalThis.echoScore;
const rate = 48000;
const stereo = new Float32Array(rate * duration * 2);
for (const [number, call] of calls.entries()) {
  for (const echo of [false, true]) {
    const start = Math.round((call + (echo ? delay : 0)) * rate);
    const fundamental = frequencies[number];
    for (let i = 0; i < length * rate; i++) {
      const t = i / rate;
      const phase = 2 * Math.PI * fundamental * t;
      const envelope = Math.min(1, t / 0.035) * Math.min(1, (length - t) / 0.13);
      const signal = Math.sin(phase) + 0.41 * Math.sin(2 * phase) + (echo ? 0.06 : 0.18) * Math.sin(3 * phase);
      const gain = envelope * (echo ? 0.19 : 0.33);
      stereo[(start + i) * 2] += signal * gain * (echo ? 0.24 : 1);
      stereo[(start + i) * 2 + 1] += signal * gain * (echo ? 1 : 0.24);
    }
  }
}
fs.writeFileSync('work/stereo.f32', Buffer.from(stereo.buffer));

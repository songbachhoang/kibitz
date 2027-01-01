// Makes the app's sounds from scratch: wooden knocks for the pieces, soft mallet notes for right, wrong
// and the end of a run. Written as 44.1 kHz mono WAVs.
//   node scripts/make-sounds.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '../modules/board-sounds/ios/sounds');
const RATE = 44100;

// The same noise every time, so the files don't change when nothing did.
let seed = 7;
const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

const track = (seconds) => new Float32Array(Math.round(seconds * RATE));

/** A struck body: partials that ring down, each [Hz, loudness, seconds to fall by 60 dB]. */
function strike(buf, at, partials, gain = 1) {
  const from = Math.round(at * RATE);
  for (const [hz, loud, ring] of partials) {
    const k = Math.log(1000) / (ring * RATE);
    for (let i = 0; from + i < buf.length; i++) {
      const attack = Math.min(1, i / 40);
      buf[from + i] += gain * loud * attack * Math.exp(-k * i) * Math.sin((2 * Math.PI * hz * i) / RATE);
    }
  }
}

/** The click of contact: a few milliseconds of noise through a two-pole band-pass. */
function click(buf, at, hz, ring, gain) {
  const from = Math.round(at * RATE);
  const r = 0.93;
  const a = 2 * r * Math.cos((2 * Math.PI * hz) / RATE);
  let y1 = 0;
  let y2 = 0;
  const k = Math.log(1000) / (ring * RATE);
  for (let i = 0; from + i < buf.length && i < ring * RATE * 1.3; i++) {
    const y = noise() * Math.exp(-k * i) + a * y1 - r * r * y2;
    [y2, y1] = [y1, y];
    buf[from + i] += gain * y * 0.12;
  }
}

/** A felted piece put down on a wooden board. */
function knock(buf, at, gain = 1, tune = 1) {
  strike(
    buf,
    at,
    [
      [196 * tune, 0.5, 0.11],
      [412 * tune, 0.62, 0.085],
      [905 * tune, 0.3, 0.05],
      [1630 * tune, 0.14, 0.032],
      [2710 * tune, 0.06, 0.02],
    ],
    gain
  );
  click(buf, at, 2100 * tune, 0.016, 0.9 * gain);
}

/** A marimba bar: the note, its fourth and tenth partials dying sooner. */
function bar(buf, at, hz, gain = 1, ring = 0.7) {
  strike(
    buf,
    at,
    [
      [hz, 0.8, ring],
      [hz * 2, 0.12, ring * 0.5],
      [hz * 3.98, 0.2, ring * 0.22],
      [hz * 9.7, 0.05, ring * 0.07],
    ],
    gain
  );
  click(buf, at, 1500, 0.01, 0.25 * gain);
}

const NOTE = { E4: 329.63, G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.26, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.5 };

const SOUNDS = {
  move: [0.2, 0.62, (b) => knock(b, 0)],
  capture: [
    0.26,
    0.8,
    (b) => {
      knock(b, 0, 0.75, 1.32); // the pieces touch
      knock(b, 0.042, 1, 0.92);
    },
  ],
  castle: [
    0.36,
    0.66,
    (b) => {
      knock(b, 0, 0.9, 1.04);
      knock(b, 0.13, 1, 0.94);
    },
  ],
  check: [
    0.5,
    0.7,
    (b) => {
      knock(b, 0, 1, 1.1);
      bar(b, 0.03, NOTE.A5, 0.34, 0.4);
    },
  ],
  promote: [0.7, 0.66, (b) => (knock(b, 0, 0.9), bar(b, 0.05, NOTE.E5, 0.5, 0.4), bar(b, 0.13, NOTE.A5, 0.55, 0.5))],
  mate: [
    1.2,
    0.78,
    (b) => {
      knock(b, 0, 1, 0.9);
      [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((hz, i) => bar(b, 0.12 + i * 0.085, hz, 0.55, i === 3 ? 1 : 0.55));
    },
  ],
  right: [0.75, 0.6, (b) => (bar(b, 0, NOTE.E5, 0.7, 0.42), bar(b, 0.085, NOTE.A5, 0.85, 0.65))],
  wrong: [0.42, 0.55, (b) => (bar(b, 0, NOTE.G4 / 2, 0.8, 0.22), bar(b, 0.11, NOTE.E4 / 2, 0.9, 0.3))],
  done: [
    1.5,
    0.7,
    (b) => {
      [NOTE.G4, NOTE.C5, NOTE.E5, NOTE.G5].forEach((hz, i) => bar(b, i * 0.1, hz, 0.55, 0.6));
      bar(b, 0.44, NOTE.C6, 0.6, 1.1);
      bar(b, 0.44, NOTE.E5, 0.4, 1.1);
    },
  ],
};

mkdirSync(out, { recursive: true });
for (const [name, [seconds, peak, make]] of Object.entries(SOUNDS)) {
  const buf = track(seconds);
  make(buf);
  const top = buf.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  const fade = Math.round(0.02 * RATE); // no click at the end
  const wav = Buffer.alloc(44 + buf.length * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + buf.length * 2, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(RATE, 24);
  wav.writeUInt32LE(RATE * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(buf.length * 2, 40);
  buf.forEach((x, i) => wav.writeInt16LE(Math.round((x / top) * peak * Math.min(1, (buf.length - i) / fade) * 32767), 44 + i * 2));
  writeFileSync(join(out, `${name}.wav`), wav);
}

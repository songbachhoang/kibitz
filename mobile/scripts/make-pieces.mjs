// Draws the app's chess set (the pieces of the app icon) and writes it as PNGs: sheets for the
// boards at three sizes, and one picture per piece for lists and the share card. Needs rsvg-convert (librsvg).
//   node scripts/make-pieces.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '../assets/pieces');

const base = (x = 21, w = 58) => `<rect x="${x}" y="78" width="${w}" height="13" rx="5.5"/>`;
const collar = (x, y, w, h = 8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"/>`;

// Each piece in a 100×100 box: the solid parts, then the lines drawn on them.
const SHAPES = {
  p: {
    parts: `<circle cx="50" cy="33" r="14.5"/>${collar(33.5, 45, 33)}<path d="M42 51C42 63 35 70 29.5 80H70.5C65 70 58 63 58 51Z"/>${base(24, 52)}`,
  },
  n: {
    parts: `<path d="M29 80C29 68 46 63 48 49.500C42.500 53.500 37 53.500 32.500 57.500C27.500 62.500 19 60.500 16.500 54C14.500 48 19.500 43.500 23.500 37.500C27 31.500 28.500 26.500 34 22.500L35.500 10.500C41 11.500 45.500 14.500 48.500 18.500C68 20.500 79 37.500 77.500 58.500C77 68 74 74 72.500 80Z"/>${base()}`,
    lines: `<path d="M54.500 26.500C65 32.500 70 45 68.500 60"/>`,
    dots: `<circle cx="36.500" cy="33.500" r="3.600"/><circle cx="22.800" cy="51.500" r="1.900"/>`,
  },
  b: {
    parts: `<circle cx="50" cy="14.500" r="6"/><path d="M50 18.500C64.500 27 72 40 68.500 52C67 57.500 61 60.500 50 60.500S33 57.500 31.500 52C28 40 35.500 27 50 18.500Z"/>${collar(33, 58.5, 34)}<path d="M41.500 65C41 72 36 76 31 80H69C64 76 59 72 58.500 65Z"/>${base()}`,
    lines: `<path d="M58.500 29.500L51 43.500"/>`,
  },
  r: {
    parts: `<path d="M25.500 17.500a2.500 2.500 0 0 1 2.500-2.500h7a2.500 2.500 0 0 1 2.500 2.500V24h6.500v-6.500a2.500 2.500 0 0 1 2.500-2.500h7a2.500 2.500 0 0 1 2.500 2.500V24h6.500v-6.500a2.500 2.500 0 0 1 2.500-2.500h7a2.500 2.500 0 0 1 2.500 2.500V34C74.500 38.500 71.500 41 67.500 41H32.500C28.500 41 25.500 38.500 25.500 34Z"/><path d="M34 38H66L69.500 80H30.500Z"/>${base()}`,
    lines: `<path d="M35.500 41H64.500"/>`,
  },
  q: {
    parts: `<circle cx="15.500" cy="31" r="5.500"/><circle cx="32" cy="19.500" r="5.500"/><circle cx="50" cy="14.500" r="5.500"/><circle cx="68" cy="19.500" r="5.500"/><circle cx="84.500" cy="31" r="5.500"/><path d="M16 33L29 62H71L84 33L68.500 46L67 22L55.500 43L50 17L44.500 43L33 22L31.500 46Z"/>${collar(26.5, 58.5, 47)}<path d="M33 65H67C67.500 71 69.500 76 72.500 80H27.500C30.500 76 32.500 71 33 65Z"/>${base()}`,
    lines: `<path d="M35 55.500C44 52.500 56 52.500 65 55.500"/>`,
  },
  k: {
    scale: 0.96, // room for the outline over his cross
    parts: `<path d="M46 6.500a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2V11h5a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H54V40H46V19H41a2 2 0 0 1-2-2V13a2 2 0 0 1 2-2h5Z"/><path d="M50 36C56 25.500 82 24.500 82 43C82 52 73.500 56.500 70.500 63H29.500C26.500 56.500 18 52 18 43C18 24.500 44 25.500 50 36Z"/>${collar(26.5, 59, 47)}<path d="M33 65H67C67.500 71 69.500 76 72.500 80H27.500C30.500 76 32.500 71 33 65Z"/>${base()}`,
    lines: `<path d="M35 55.500C44 52.500 56 52.500 65 55.500"/>`,
  },
};

const LOOK = {
  w: { fill: '#ffffff', shade: '#ccd6ea', edge: '#26314f', line: '#26314f', glow: 0 },
  b: { fill: '#33405f', shade: '#222c48', edge: '#0f1629', line: '#93a4cf', glow: 0.26 },
};

// The outline is the parts drawn fat underneath, so parts that touch read as one solid piece. The shade is
// the same silhouette with a lighter copy of itself shifted left on top, so every edge on the right gets the
// same shadow. (Masks, not clip paths: a clip path drops the places where two parts overlap.)
function piece(color, type, face) {
  const { parts, scale = 1, ...drawn } = SHAPES[type];
  const { lines = '', dots = '', extra = '' } = face ?? drawn;
  const c = LOOK[color];
  const id = color + type;
  return `
  <defs>
    <mask id="m${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><g fill="#fff">${parts}</g></mask>
    <mask id="l${id}" maskUnits="userSpaceOnUse" x="-10" y="0" width="120" height="100"><g fill="#fff" stroke="#fff" stroke-width=".8" transform="translate(-4.800 0)">${parts}</g></mask>
    <linearGradient id="g${id}" gradientUnits="userSpaceOnUse" x1="14" x2="80" y1="10" y2="50"><stop offset="0" stop-color="#fff" stop-opacity="${c.glow}"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></linearGradient>
  </defs>
  <g transform="translate(50 91) scale(${scale}) translate(-50 -91)">
    <g fill="${c.edge}" stroke="${c.edge}" stroke-width="6.400" stroke-linejoin="round">${parts}</g>
    <g mask="url(#m${id})">
      <rect width="100" height="100" fill="${c.shade}"/>
      <g mask="url(#l${id})"><rect width="100" height="100" fill="${c.fill}"/><rect width="100" height="100" fill="url(#g${id})"/></g>
    </g>
    <g fill="none" stroke="${c.line}" stroke-width="3.400" stroke-linecap="round">${lines}</g>
    <g fill="${c.line}">${dots}</g>
    ${extra}
  </g>`;
}

// The bots are the same pieces with a face, from a pawn who just learned the rules to the engine itself.
const eyes = (l, r, y, size = 2.700) => `<circle cx="${l}" cy="${y}" r="${size}"/><circle cx="${r}" cy="${y}" r="${size}"/>`;
const blush = (l, r, y) => `<g fill="#ff9d94" opacity=".75"><ellipse cx="${l}" cy="${y}" rx="2.800" ry="1.800"/><ellipse cx="${r}" cy="${y}" rx="2.800" ry="1.800"/></g>`;
const BOTS = {
  400: ['w', 'p', { dots: eyes(44.5, 55.5, 31.5), lines: '<path d="M45 37.500Q50 42.500 55 37.500"/>', extra: blush(40, 60, 36.5) }],
  800: ['w', 'n', { dots: '<circle cx="38" cy="33.500" r="3.700"/><circle cx="22.800" cy="49.500" r="1.900"/>', lines: '<path d="M54.500 26.500C65 32.500 70 45 68.500 60"/><path d="M25 57.300Q31.500 56.500 34 51.500"/><path d="M33.500 25.800Q38 23.200 42.500 25.500"/>', extra: blush(39, 39, 43) }],
  1200: ['w', 'b', { dots: eyes(43, 57, 41, 2.4), lines: '<path d="M46.500 51.500Q50.500 54 54.500 51"/><g stroke-width="2.600"><circle cx="43" cy="41" r="6"/><circle cx="57" cy="41" r="6"/></g>' }],
  1500: ['w', 'r', { dots: eyes(43, 57, 53), lines: '<path d="M35.500 41H64.500"/><path d="M45 63.500H55"/><path d="M39 47.500H46M54 47.500H61" stroke-width="2.800"/>' }],
  1800: ['w', 'q', { dots: eyes(41.5, 58.5, 50, 2.6), lines: '<path d="M45 57.300Q51 60 56.500 55.500"/><path d="M36 48.500Q41 44.800 46 47.500M54 47.500Q59 44.800 64 48.500" stroke-width="2.600"/>' }],
  2100: ['w', 'k', { dots: eyes(41, 59, 44), lines: '<path d="M36.500 39.500L44.500 41M63.500 39.500L55.500 41" stroke-width="2.800"/>', extra: '<path d="M50 50.500C46.500 47.500 40.500 48.500 36 54.500C41.500 56.500 47 56.500 50 53.800C53 56.500 58.500 56.500 64 54.500C59.500 48.500 53.500 47.500 50 50.500Z" fill="#26314f"/>' }],
  2500: ['b', 'q', { lines: '<path d="M46 58.300Q51 59.800 55.500 56.800"/>', extra: '<g fill="#ffc83d"><path d="M34.500 46.500L46.500 50.500Q44.500 54.500 40.500 54Q36 53 34.500 46.500Z"/><path d="M65.500 46.500L53.500 50.500Q55.500 54.500 59.500 54Q64 53 65.500 46.500Z"/></g>' }],
  full: ['b', 'k', { extra: '<rect x="30" y="41" width="40" height="13" rx="6.500" fill="#0b1222"/><g fill="#2ed17a"><rect x="36.500" y="44.500" width="9" height="6" rx="3"/><rect x="54.500" y="44.500" width="9" height="6" rx="3"/></g>' }],
};

const svg = (w, h, body, scale = 1) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
function png(name, markup) {
  const from = join(out, `${name}.svg`);
  writeFileSync(from, markup);
  execFileSync('rsvg-convert', [from, '-o', join(out, `${name}.png`)]);
  rmSync(from);
}

mkdirSync(out, { recursive: true });
const TYPES = ['p', 'n', 'b', 'r', 'q', 'k'];
const cells = ['w', 'b'].flatMap((c, row) => TYPES.map((t, col) => `<g transform="translate(${col * 100} ${row * 100})">${piece(c, t)}</g>`));
for (const cell of [64, 128, 256]) png(`sheet-${cell}`, svg(600, 200, cells.join(''), cell / 100));
for (const c of ['w', 'b']) for (const t of TYPES) png(c + t, svg(100, 100, piece(c, t), 1.92));

const bots = join(out, 'bots');
mkdirSync(bots, { recursive: true });
for (const [id, [color, type, face]] of Object.entries(BOTS)) png(`bots/${id}`, svg(100, 100, piece(color, type, face), 3));

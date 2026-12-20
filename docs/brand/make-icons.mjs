// Draws the Matewise icon (a 2×2 board corner with a king, queen, rook and knight) and writes
// every app icon and splash image from it, plus the web demo's icons and share image. Run from the
// repo root:
//   node docs/brand/make-icons.mjs
// Needs rsvg-convert and ImageMagick (brew install librsvg imagemagick), and Google Chrome for the
// Play feature graphic and the web share image (set CHROME to its binary if it isn't in /Applications).
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const images = join(here, '../../mobile/assets/images');
const webApp = join(here, '../../src/app');
const webPublic = join(here, '../../public/icons');
const svgDir = join(here, 'svg');

const NAVY = '#1a2747';
const LIGHT = '#dfe6f2';
const DARK = '#7b93b8';
const WHITE = '#ffffff';

// Pieces in a 100×100 box, standing on y = 94.
const BASE = '<rect x="20" y="82" width="60" height="12" rx="4"/>';
const BODY = '<path d="M38 50 L62 50 L70 82 L30 82 Z"/><rect x="31" y="44" width="38" height="7" rx="3"/>';
const PIECES = {
  king: `<rect x="46" y="4" width="8" height="28" rx="2"/><rect x="38" y="11" width="24" height="8" rx="2"/><path d="M33 45 C33 27 67 27 67 45 Z"/>${BODY}${BASE}`,
  queen: `<path d="M29 45 L22 20 L38 32 L50 13 L62 32 L78 20 L71 45 Z"/><circle cx="22" cy="19" r="5"/><circle cx="50" cy="12" r="5"/><circle cx="78" cy="19" r="5"/>${BODY}${BASE}`,
  rook: `<path d="M24 16 h12 v9 h8 v-9 h12 v9 h8 v-9 h12 v22 H24 Z"/><path d="M31 38 L69 38 L71 82 L29 82 Z"/>${BASE}`,
  knight: `<path d="M30 82 L35 63 L24 60 Q15 56 17 47 L22 38 L39 22 L45 8 L53 21 Q75 30 72 82 Z"/>${BASE}`,
};
const EYE = { cx: 37, cy: 35, r: 3.5 };

// The board at scale 1 spans 232..792 on a 1024 canvas.
const CELLS = [
  { x: 232, y: 232, square: LIGHT, ink: NAVY, piece: 'king' },
  { x: 522, y: 232, square: DARK, ink: WHITE, piece: 'queen' },
  { x: 232, y: 522, square: DARK, ink: WHITE, piece: 'rook' },
  { x: 522, y: 522, square: LIGHT, ink: NAVY, piece: 'knight' },
];
const PIECE_SCALE = 2.3;
const PIECE_OFFSET = 135 - 50 * PIECE_SCALE;

function pieceAt(cell, fill) {
  return `<g transform="translate(${cell.x + PIECE_OFFSET} ${cell.y + PIECE_OFFSET}) scale(${PIECE_SCALE})" fill="${fill}">${PIECES[cell.piece]}</g>`;
}
function eyeAt(cell, fill) {
  const t = `translate(${cell.x + PIECE_OFFSET} ${cell.y + PIECE_OFFSET}) scale(${PIECE_SCALE})`;
  return cell.piece === 'knight' ? `<g transform="${t}"><circle cx="${EYE.cx}" cy="${EYE.cy}" r="${EYE.r}" fill="${fill}"/></g>` : '';
}
function square(cell, fill) {
  return `<rect x="${cell.x}" y="${cell.y}" width="270" height="270" rx="40" fill="${fill}"/>`;
}

// background: 'square' (full bleed), 'tile' (rounded app-icon tile) or 'none' (transparent).
function board({ scale, background, mono = false }) {
  let out = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">`;
  if (background === 'square') out += `<rect width="1024" height="1024" fill="${NAVY}"/>`;
  if (background === 'tile') out += `<rect width="1024" height="1024" rx="229" fill="${NAVY}"/>`;
  const zoom = `translate(512 512) scale(${scale}) translate(-512 -512)`;
  if (mono) {
    // Android themed icons use only the alpha: solid squares with the pieces cut out.
    out += `<defs><mask id="cut">`;
    for (const c of CELLS) out += square(c, WHITE) + pieceAt(c, '#000') + eyeAt(c, WHITE);
    out += `</mask></defs><g transform="${zoom}"><rect width="1024" height="1024" fill="${WHITE}" mask="url(#cut)"/></g>`;
  } else {
    out += `<g transform="${zoom}">`;
    for (const c of CELLS) out += square(c, c.square) + pieceAt(c, c.ink) + eyeAt(c, c.square);
    out += `</g>`;
  }
  return `${out}</svg>\n`;
}

const outputs = [
  // iOS: square corners, no alpha; iOS rounds the corners itself.
  { svg: 'icon.svg', art: board({ scale: 1.2, background: 'square' }), png: join(images, 'icon.png'), size: 1024, opaque: true },
  // Android adaptive foreground: the board fits the 66 dp safe circle (its rounded corners included).
  { svg: 'adaptive-foreground.svg', art: board({ scale: 0.8, background: 'none' }), png: join(images, 'adaptive-icon.png'), size: 1024 },
  { svg: 'adaptive-monochrome.svg', art: board({ scale: 0.8, background: 'none', mono: true }), png: join(images, 'adaptive-monochrome.png'), size: 1024 },
  // Splash and web favicon: the rounded tile on transparent.
  { svg: 'tile.svg', art: board({ scale: 1.2, background: 'tile' }), png: join(images, 'splash.png'), size: 1024 },
  { svg: null, art: board({ scale: 1.2, background: 'tile' }), png: join(images, 'favicon.png'), size: 48 },
  // Play Store listing icon: full square, Play applies its own mask.
  { svg: null, art: board({ scale: 1.2, background: 'square' }), png: join(here, 'play-icon-512.png'), size: 512, opaque: true },
  // Web demo: Apple touch icon (opaque; iOS rounds it) and the web manifest's icons (rounded tile).
  { svg: null, art: board({ scale: 1.2, background: 'square' }), png: join(webApp, 'apple-icon.png'), size: 180, opaque: true },
  { svg: null, art: board({ scale: 1.2, background: 'tile' }), png: join(webPublic, 'icon-192.png'), size: 192 },
  { svg: null, art: board({ scale: 1.2, background: 'tile' }), png: join(webPublic, 'icon-512.png'), size: 512 },
];

mkdirSync(svgDir, { recursive: true });
mkdirSync(webPublic, { recursive: true });
for (const o of outputs) {
  const svgPath = o.svg ? join(svgDir, o.svg) : join(svgDir, '.tmp.svg');
  writeFileSync(svgPath, o.art);
  execFileSync('rsvg-convert', ['-w', String(o.size), '-h', String(o.size), svgPath, '-o', o.png]);
  if (o.opaque) execFileSync('magick', [o.png, '-background', NAVY, '-alpha', 'remove', '-alpha', 'off', '-strip', '-define', 'png:exclude-chunk=date,time', `PNG24:${o.png}`]);
  if (!o.svg) unlinkSync(svgPath);
  console.log('wrote', o.png);
}

// Play Store feature graphic (1024×500, no alpha), laid out in HTML for the wordmark's font.
const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const feature = join(here, 'play-feature-graphic.png');
if (!existsSync(chrome)) throw new Error(`Chrome not found at ${chrome}; set CHROME to draw the feature graphic`);
execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
  '--window-size=1024,500', `--screenshot=${feature}`, `file://${join(here, 'feature-graphic.html')}`], { stdio: 'ignore' });
execFileSync('magick', [feature, '-alpha', 'off', '-strip', '-define', 'png:exclude-chunk=date,time', `PNG24:${feature}`]);
console.log('wrote', feature);

// The web demo's favicon (SVG, sharp at any size) is the splash tile.
writeFileSync(join(webApp, 'icon.svg'), board({ scale: 1.2, background: 'tile' }));
console.log('wrote', join(webApp, 'icon.svg'));

// Open Graph share image for the web demo (1200×630, no alpha), same layout as the feature graphic.
const og = join(webApp, 'opengraph-image.png');
execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
  '--window-size=1200,630', `--screenshot=${og}`, `file://${join(here, 'og-image.html')}`], { stdio: 'ignore' });
execFileSync('magick', [og, '-alpha', 'off', '-strip', '-define', 'png:exclude-chunk=date,time', `PNG24:${og}`]);
console.log('wrote', og);

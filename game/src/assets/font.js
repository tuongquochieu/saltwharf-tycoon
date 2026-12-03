// Saltwharf's own 5x7 pixel face, baked into glyph strips at boot.
// Each glyph is one string of seven slash-joined rows of five bits, so
// the whole alphabet stays readable in the source. At bake time every
// glyph is painted once per ink colour into an offscreen strip (10x14
// device pixels per glyph); text() then only blits, at whole-pixel
// positions and integer scales, so lettering is identical on every
// frame and every backend. No system font ever touches the canvas.

const GLYPHS = {
  A: '01110/10001/10001/11111/10001/10001/10001',
  B: '11110/10001/10001/11110/10001/10001/11110',
  C: '01110/10001/10000/10000/10000/10001/01110',
  D: '11100/10010/10001/10001/10001/10010/11100',
  E: '11111/10000/10000/11110/10000/10000/11111',
  F: '11111/10000/10000/11110/10000/10000/10000',
  G: '01110/10001/10000/10111/10001/10001/01111',
  H: '10001/10001/10001/11111/10001/10001/10001',
  I: '01110/00100/00100/00100/00100/00100/01110',
  J: '00111/00010/00010/00010/00010/10010/01100',
  K: '10001/10010/10100/11000/10100/10010/10001',
  L: '10000/10000/10000/10000/10000/10000/11111',
  M: '10001/11011/10101/10101/10001/10001/10001',
  N: '10001/11001/10101/10011/10001/10001/10001',
  O: '01110/10001/10001/10001/10001/10001/01110',
  P: '11110/10001/10001/11110/10000/10000/10000',
  Q: '01110/10001/10001/10001/10101/10010/01101',
  R: '11110/10001/10001/11110/10100/10010/10001',
  S: '01111/10000/10000/01110/00001/00001/11110',
  T: '11111/00100/00100/00100/00100/00100/00100',
  U: '10001/10001/10001/10001/10001/10001/01110',
  V: '10001/10001/10001/10001/10001/01010/00100',
  W: '10001/10001/10001/10101/10101/10101/01010',
  X: '10001/01010/00100/00100/00100/01010/10001',
  Y: '10001/10001/01010/00100/00100/00100/00100',
  Z: '11111/00001/00010/00100/01000/10000/11111',
  '0': '01110/10001/10011/10101/11001/10001/01110',
  '1': '00100/01100/00100/00100/00100/00100/01110',
  '2': '01110/10001/00001/00110/01000/10000/11111',
  '3': '11111/00010/00100/00010/00001/10001/01110',
  '4': '00010/00110/01010/10010/11111/00010/00010',
  '5': '11111/10000/11110/00001/00001/10001/01110',
  '6': '00110/01000/10000/11110/10001/10001/01110',
  '7': '11111/00001/00010/00100/01000/01000/01000',
  '8': '01110/10001/10001/01110/10001/10001/01110',
  '9': '01110/10001/10001/01111/00001/00010/01100',
  $: '00100/01111/10100/01110/00101/11110/00100',
  '.': '00000/00000/00000/00000/00000/01100/01100',
  ',': '00000/00000/00000/00000/01100/00100/01000',
  ':': '00000/01100/01100/00000/01100/01100/00000',
  "'": '00100/00100/01000/00000/00000/00000/00000',
  '!': '00100/00100/00100/00100/00100/00000/00100',
  '?': '01110/10001/00001/00110/00100/00000/00100',
  '+': '00000/00100/00100/01110/00100/00100/00000',
  '-': '00000/00000/00000/01110/00000/00000/00000',
  '/': '00001/00010/00010/00100/01000/01000/10000',
  '(': '00010/00100/01000/01000/01000/00100/00010',
  ')': '01000/00100/00010/00010/00010/00100/01000',
  '&': '01100/10010/10100/01000/10101/10010/01101',
  '%': '11001/11010/00010/00100/01000/01011/10011',
  '=': '00000/00000/11111/00000/11111/00000/00000',
  '*': '00000/10101/01110/10101/00000/00000/00000',
  '<': '00010/00100/01000/10000/01000/00100/00010',
  '>': '01000/00100/00010/00001/00010/00100/01000',
  ' ': '00000/00000/00000/00000/00000/00000/00000',
};

const ORDER = Object.keys(GLYPHS);
const INDEX = {};
ORDER.forEach((key, i) => {
  INDEX[key] = i;
});

export const GLYPH_W = 5;
export const GLYPH_H = 7;
export const GLYPH_ADVANCE = 6;

// One strip per ink colour, baked on first use: glyphs side by side,
// each 10x14 device pixels (the 5x7 logical glyph at the canvas's 2x
// backing scale), with a 2px gutter so blits never bleed.
const CELL_W = 12;
const CELL_H = 16;
const strips = new Map();

function stripFor(color) {
  let strip = strips.get(color);
  if (strip) return strip;
  strip = document.createElement('canvas');
  strip.width = ORDER.length * CELL_W;
  strip.height = CELL_H;
  const c = strip.getContext('2d');
  c.fillStyle = color;
  ORDER.forEach((key, i) => {
    const rows = GLYPHS[key].split('/');
    for (let row = 0; row < GLYPH_H; row += 1) {
      for (let col = 0; col < GLYPH_W; col += 1) {
        if (rows[row][col] === '1') c.fillRect(i * CELL_W + col * 2, row * 2, 2, 2);
      }
    }
  });
  strips.set(color, strip);
  return strip;
}

export function textWidth(text, scale) {
  const s = String(text);
  if (s.length === 0) return 0;
  return s.length * GLYPH_ADVANCE * scale - scale;
}

// Blit one line of text. Coordinates and scale are logical canvas
// pixels; the caller renders under the 2x backing transform, so a
// scale-1 glyph lands on exactly 10x14 device pixels.
export function text(ctx, str, x, y, scale, color) {
  const s = String(str).toUpperCase();
  const strip = stripFor(color);
  let cx = Math.round(x);
  const top = Math.round(y);
  for (const ch of s) {
    const i = INDEX[ch] === undefined ? INDEX['?'] : INDEX[ch];
    ctx.drawImage(strip, i * CELL_W, 0, GLYPH_W * 2, GLYPH_H * 2, cx, top, GLYPH_W * scale, GLYPH_H * scale);
    cx += GLYPH_ADVANCE * scale;
  }
}

export function textCentered(ctx, str, centerX, y, scale, color) {
  text(ctx, str, centerX - textWidth(str, scale) / 2, y, scale, color);
}

// Hard (1,1) offset shadow in logical pixels, never a blur: the
// harbour-sign treatment for titles and stall names.
export function textShadowed(ctx, str, x, y, scale, color, shadowColor) {
  text(ctx, str, x + scale, y + scale, scale, shadowColor);
  text(ctx, str, x, y, scale, color);
}

export function textCenteredShadowed(ctx, str, centerX, y, scale, color, shadowColor) {
  textShadowed(ctx, str, centerX - textWidth(str, scale) / 2, y, scale, color, shadowColor);
}

// Two-tone display word: ink outline pass, then the two colour runs.
// Used for the SALTWHARF wordmark (SALT paper, WHARF gold).
export function textTwoTone(ctx, first, second, x, y, scale, colorA, colorB, outline) {
  const whole = first + second;
  for (const [dx, dy] of [[-scale, 0], [scale, 0], [0, -scale], [0, scale], [-scale, scale], [scale, scale], [-scale, -scale], [scale, -scale]]) {
    text(ctx, whole, x + dx, y + dy, scale, outline);
  }
  text(ctx, first, x, y, scale, colorA);
  text(ctx, second, x + first.length * GLYPH_ADVANCE * scale, y, scale, colorB);
}

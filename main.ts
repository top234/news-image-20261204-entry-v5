// The World in One Day v5 — Friday 4 December 2026.
// A clean newspaper front page drawn from scratch with Node 22 stdlib only.
// Every story happened or was first reported on Fri 4 Dec 2026 (any time zone);
// stories from other days are named in the DATE CHECK strip and left out.
// Deterministic: two runs write byte-identical PNGs.
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";

const W = 1024;
const H = 1024;

// ---------- palette ----------
const NAVY = [16, 39, 63];
const PAPER = [246, 241, 229];
const RED = [179, 39, 30];
const INK = [22, 22, 22];
const GOLD = [185, 138, 29];
const BLUE = [43, 93, 138];
const SKY = [191, 214, 228];
const GREEN = [47, 107, 51];
const ORANGE = [224, 123, 57];
const YELLOW = [242, 194, 48];
const GREY = [138, 138, 138];
const WHITE = [255, 255, 255];
const CREAM = [250, 246, 235];
const PALE = [246, 232, 184];
const SEA = [188, 214, 232];
const LAND = [139, 178, 110];
const DARKGREEN = [31, 74, 47];

// ---------- canvas ----------
const px = Buffer.alloc(W * H * 3);
function fill(x: number, y: number, w: number, h: number, c: number[]): void {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w));
  const y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++) {
    let o = (yy * W + x0) * 3;
    for (let xx = x0; xx < x1; xx++) {
      px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2];
      o += 3;
    }
  }
}
function setPx(x: number, y: number, c: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 3;
  px[o] = c[0]; px[o + 1] = c[1]; px[o + 2] = c[2];
}
function hline(x0: number, x1: number, y: number, c: number[]): void {
  fill(Math.min(x0, x1), y, Math.abs(x1 - x0) + 1, 1, c);
}
function vline(x: number, y0: number, y1: number, c: number[]): void {
  fill(x, Math.min(y0, y1), 1, Math.abs(y1 - y0) + 1, c);
}
function circle(cx: number, cy: number, r: number, c: number[]): void {
  for (let dy = -r; dy <= r; dy++) {
    const dx = Math.floor(Math.sqrt(r * r - dy * dy));
    fill(cx - dx, cy + dy, dx * 2 + 1, 1, c);
  }
}
function ring(cx: number, cy: number, r: number, c: number[]): void {
  for (let a = 0; a < 360; a += 3) {
    const t = (a * Math.PI) / 180;
    setPx(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c);
  }
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[]): void {
  const minY = Math.max(0, Math.min(y0, y1, y2));
  const maxY = Math.min(H - 1, Math.max(y0, y1, y2));
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges = [[x0, y0, x1, y1], [x1, y1, x2, y2], [x2, y2, x0, y0]];
    for (const [ax, ay, bx, by] of edges) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) {
        xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
      }
    }
    if (xs.length >= 2) {
      const a = Math.max(0, Math.floor(Math.min(...xs)));
      const b = Math.min(W - 1, Math.ceil(Math.max(...xs)));
      fill(a, y, b - a + 1, 1, c);
    }
  }
}

// ---------- 5x7 bitmap font (uppercase + digits + punctuation) ----------
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["10001", "10001", "00000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "—": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "€": ["01110", "10001", "11110", "10000", "11110", "10001", "01110"],
  "°": ["01100", "10010", "01100", "00000", "00000", "00000", "00000"],
  "×": ["00000", "10001", "01010", "00100", "01010", "10001", "00000"],
  "·": ["00000", "00000", "00000", "01100", "01100", "00000", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
};
function textWidth(s: string, sc: number): number {
  return s.length * 6 * sc - sc;
}
function drawText(x: number, y: number, s: string, sc: number, c: number[]): void {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = FONT[ch] || FONT["?"];
    for (let r = 0; r < 7; r++) {
      for (let cc = 0; cc < 5; cc++) {
        if (g[r][cc] === "1") fill(cx + cc * sc, y + r * sc, sc, sc, c);
      }
    }
    cx += 6 * sc;
  }
}
function drawTextC(x: number, y: number, w: number, s: string, sc: number, c: number[]): void {
  drawText(x + Math.floor((w - textWidth(s, sc)) / 2), y, s, sc, c);
}
function drawTextR(x: number, y: number, s: string, sc: number, c: number[]): void {
  drawText(x - textWidth(s, sc), y, s, sc, c);
}
function wrap(text: string, maxChars: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur === "") cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += " " + w;
    else { lines.push(cur); cur = w; }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}
function drawWrapped(x: number, y: number, text: string, sc: number, c: number[], maxChars: number, lh: number): number {
  const lines = wrap(text, maxChars);
  lines.forEach((ln, i) => drawText(x, y + i * lh, ln, sc, c));
  return lines.length;
}

// ---------- PNG ----------
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 3 + 1)] = 0;
    px.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- scenes (drawn pictograms) ----------
function sceneKyiv(x: number, y: number, w: number, h: number): void {
  fill(x, y, w, h, SKY);
  fill(x, y + h - 26, w, 26, [90, 96, 104]); // street
  // shopping-centre block
  fill(x + 14, y + 22, w - 110, h - 48, [120, 124, 130]);
  fill(x + 14, y + 22, w - 110, 6, [70, 74, 80]); // roof
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 7; c++)
      fill(x + 24 + c * 26, y + 34 + r * 16, 16, 9, YELLOW);
  // smoke from roof
  fill(x + w - 130, y + 8, 10, 6, [90, 90, 90]);
  fill(x + w - 126, y + 2, 12, 5, [110, 110, 110]);
  // candle + half-mast flag, right side
  fill(x + w - 66, y + 30, 4, h - 56, INK); // pole
  fill(x + w - 62, y + 38, 34, 12, NAVY); // flag at half-mast
  fill(x + w - 62, y + 38, 34, 4, WHITE);
  fill(x + w - 40, y + h - 34, 14, 8, WHITE); // candle
  fill(x + w - 40, y + h - 42, 14, 3, [220, 220, 220]);
  circle(x + w - 33, y + h - 48, 5, ORANGE);
  circle(x + w - 33, y + h - 48, 2, YELLOW);
  drawText(x + 14, y + h - 20, "DAY OF MOURNING", 1, WHITE);
}
function sceneKim(x: number, y: number, w: number, h: number): void {
  fill(x, y, w, h, [232, 164, 92]); // sunset
  fill(x, y + 34, w, 10, [226, 140, 70]);
  circle(x + w - 52, y + 26, 16, YELLOW); // low sun
  tri(x, y + h, x + 90, y + 34, x + 180, y + h, DARKGREEN); // mountains
  tri(x + 120, y + h, x + 210, y + 28, x + 300, y + h, [38, 88, 56]);
  // train
  fill(x + 16, y + h - 34, w - 32, 22, [26, 66, 44]);
  fill(x + 16, y + h - 34, w - 32, 4, RED);
  for (let c = 0; c < 8; c++) fill(x + 26 + c * 36, y + h - 28, 22, 10, YELLOW);
  fill(x + 16, y + h - 12, w - 32, 3, INK);
  hline(x, x + w - 1, y + h - 6, INK);
  drawText(x + 16, y + 6, "TO PYONGYANG", 1, INK);
  drawText(x + w - 96, y + h - 20, "DAWN RETURN", 1, WHITE);
}
function sceneHormuz(x: number, y: number, w: number, h: number): void {
  fill(x, y, w, h, [24, 62, 96]); // sea dusk
  circle(x + 52, y + 22, 14, YELLOW); // sun
  // tanker
  fill(x + 30, y + 44, w - 90, 20, [18, 18, 18]);
  fill(x + 30, y + 44, w - 90, 5, RED);
  fill(x + 44, y + 28, 46, 16, ORANGE);
  fill(x + 100, y + 30, 40, 14, [200, 90, 40]);
  fill(x + 150, y + 26, 44, 18, [170, 60, 50]);
  fill(x + w - 84, y + 30, 22, 14, WHITE); // bridge
  fill(x + w - 84, y + 30, 22, 4, NAVY);
  // mine
  circle(x + w - 44, y + 66, 9, INK);
  for (let a = 0; a < 8; a++) {
    const t = (a * Math.PI) / 4;
    hline(x + w - 44 + Math.round(9 * Math.cos(t)) - 3, x + w - 44 + Math.round(13 * Math.cos(t)) + 3, y + 66 + Math.round(11 * Math.sin(t)), INK);
  }
  // waves
  hline(x + 10, x + w - 10, y + h - 12, WHITE);
  hline(x + 40, x + w - 40, y + h - 6, [160, 190, 210]);
  drawText(x + 14, y + h - 20, "HORMUZ LIVE", 1, WHITE);
}

// ---------- mini icons for small cards ----------
function mini(kind: string, x: number, y: number, w: number, h: number): void {
  fill(x, y, w, h, CREAM);
  const cx = x + Math.floor(w / 2);
  const cy = y + Math.floor(h / 2);
  if (kind === "jobs") {
    fill(x + 52, y + 12, 22, 28, BLUE);
    fill(x + 82, y + 20, 22, 20, RED);
    fill(x + 112, y + 28, 22, 12, GREY);
    hline(x + 40, x + w - 40, y + h - 10, INK);
  } else if (kind === "italy") {
    fill(cx - 34, y + 8, 68, 26, RED);
    fill(cx - 26, y + 14, 20, 10, SKY);
    fill(cx + 6, y + 14, 20, 10, SKY);
    fill(cx - 34, y + 34, 68, 4, INK);
    hline(x + 20, x + w - 20, y + h - 8, INK);
  } else if (kind === "wool") {
    fill(cx - 36, y + 12, 72, 24, GREEN);
    circle(cx - 28, y + 24, 4, PAPER);
    drawText(cx - 8, y + 17, "0%", 1, WHITE);
    fill(cx - 36, y + 36, 72, 3, INK);
  } else if (kind === "weather") {
    circle(cx - 18, y + 16, 11, YELLOW);
    fill(cx - 8, y + 22, 44, 14, [220, 220, 220]);
    circle(cx + 4, y + 22, 9, [220, 220, 220]);
    circle(cx + 26, y + 24, 8, [220, 220, 220]);
  } else if (kind === "flu") {
    fill(cx - 40, y + 10, 12, 34, RED);
    fill(cx - 50, y + 20, 32, 12, RED);
    hline(cx - 6, cx + 44, y + 34, BLUE);
    vline(cx + 44, y + 12, y + 34, BLUE);
  } else if (kind === "sydney") {
    circle(cx - 26, y + 16, 13, ORANGE);
    fill(cx + 8, y + 8, 8, 28, RED);
    circle(cx + 12, y + 40, 8, RED);
    fill(cx + 10, y + 12, 4, 22, WHITE);
  } else if (kind === "bolton") {
    tri(cx - 40, y + 12, cx, y + 2, cx + 40, y + 12, NAVY);
    for (let c = -1; c <= 1; c++) fill(cx + c * 24 - 3, y + 14, 6, 22, NAVY);
    fill(cx - 44, y + 38, 88, 4, NAVY);
  } else if (kind === "darfur") {
    fill(cx - 34, y + 22, 44, 18, [190, 160, 120]);
    tri(cx - 38, y + 22, cx - 12, y + 8, cx + 14, y + 22, RED);
    fill(cx + 26, y + 10, 14, 4, INK);
    circle(cx + 22, y + 10, 2, INK);
    circle(cx + 44, y + 10, 2, INK);
    fill(cx + 30, y + 12, 12, 2, INK);
  } else if (kind === "venezuela") {
    fill(cx - 40, y + 18, 70, 8, BLUE);
    tri(cx - 6, y + 18, cx + 6, y + 4, cx + 10, y + 18, BLUE);
    tri(cx - 34, y + 26, cx - 20, y + 40, cx - 14, y + 26, BLUE);
    fill(cx + 30, y + 6, 3, 14, INK);
    fill(cx + 33, y + 6, 18, 5, YELLOW);
    fill(cx + 33, y + 11, 18, 5, BLUE);
    fill(cx + 33, y + 16, 18, 5, RED);
  } else if (kind === "chess") {
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++)
        fill(cx - 24 + c * 12, y + 6 + r * 10, 12, 10, (r + c) % 2 === 0 ? WHITE : INK);
  }
  // thin rule under icon strip
  hline(x, x + w - 1, y + h - 1, [200, 190, 170]);
}

// ---------- badges ----------
function badge(xRight: number, y: number, label: string, c: number[]): void {
  const w = textWidth(label, 1) + 10;
  fill(xRight - w, y, w, 11, c);
  drawText(xRight - w + 5, y + 2, label, 1, WHITE);
}

// ---------- world map ----------
const MAP_ROWS = [
  "..................................................",
  "..#####..#######...###.........#################....",
  ".##############....#.......########################.",
  "..############......####....######################.",
  "...##########.......######..#####################..",
  "....########........##########################.....",
  ".....######..........####################.........",
  ".....#####............#################...........",
  "......####.............###############............",
  "......####..............#############.............",
  ".......###..............###########...............",
  ".......###...............#########.....####........",
  "........##................#######.....######......",
  "........##.................#####.......#####.......",
  ".........##..................................##...",
  ".........##..................................#....",
  "..........#.......................................",
  "..................................................",
  "..................................................",
  "..................................................",
  "..................................................",
  "..................................................",
];
const PINS: [number, number, string][] = [
  [29, 5, "1"], [40, 5, "2"], [33, 9, "3"], [10, 4, "4"], [29, 9, "5"],
  [42, 12, "6"], [24, 4, "7"], [21, 3, "8"], [40, 13, "9"], [7, 6, "10"],
  [25, 9, "11"], [9, 7, "12"], [25, 6, "13"],
];
function drawMap(x: number, y: number): void {
  const cell = 6;
  fill(x, y, 50 * cell, 22 * cell, SEA);
  for (let r = 0; r < 22; r++)
    for (let c = 0; c < 50; c++)
      if (MAP_ROWS[r][c] === "#") fill(x + c * cell, y + r * cell, cell, cell, LAND);
  for (const [c, r, n] of PINS) {
    const px0 = x + c * cell + 3;
    const py0 = y + r * cell + 3;
    circle(px0, py0, 6, RED);
    drawTextC(px0 - 6, py0 - 3, 12, n, 1, WHITE);
  }
}

// ---------- content ----------
interface Lead { kicker: string; head: string; body: string; why: string; src: string; badge: string; bc: number[]; scene: string; }
const LEADS: Lead[] = [
  { kicker: "UKRAINE · WAR", head: "KYIV MOURNS ITS 13 DEAD", body: "KYIV OBSERVES MOURNING FRIDAY FOR 13 KILLED IN RUSSIAN STRIKES ON 2-3 DEC. MALL HIT IN OBOLON.", why: "AIR DEFENCE IS SHORT AS WINTER NEARS.", src: "BBC · AL JAZEERA · GUARDIAN", badge: "CONFIRMED", bc: GREEN, scene: "kyiv" },
  { kicker: "EAST ASIA · DIPLOMACY", head: "KIM ENDS FIRST STATE VISIT", body: "FIRST STATE VISIT TO CHINA SINCE 1982. 7TH TRIP SINCE 2011. HOME AT DAWN FRI BY TRAIN.", why: "CLOSER BEIJING-PYONGYANG TIES RATTLE SEOUL AND TOKYO.", src: "KCNA · YONHAP", badge: "OFFICIAL", bc: BLUE, scene: "kim" },
  { kicker: "IRAN · STRAIT OF HORMUZ", head: "IRAN CLAIMS 3 TANKERS HIT MINES", body: "GUARDS SAY 3 TANKERS STRUCK MINES SINCE THU NIGHT. REUTERS: NOT VERIFIED. NO SHIPS NAMED.", why: "A FIFTH OF SEABORNE OIL PASSES THROUGH THE STRAIT.", src: "AL JAZEERA · REUTERS", badge: "CLAIM", bc: [176, 124, 20], scene: "hormuz" },
];
interface Card { kicker: string; head: string; body: string; src: string; badge: string; bc: number[]; icon: string; }
const ROW1: Card[] = [
  { kicker: "UNITED STATES · ECONOMY", head: "US JOBS FALL BY 6,000", body: "PAYROLLS DROP AS 90,000 WERE EXPECTED. JOBLESS RATE 4.0%.", src: "BLS · REUTERS", badge: "CONFIRMED", bc: GREEN, icon: "jobs" },
  { kicker: "ITALY · LABOUR", head: "ITALY STOPS FOR 24 HOURS", body: "GRASSROOTS UNIONS HALT RAIL, AIR AND SCHOOLS.", src: "US EMBASSY · REUTERS", badge: "CONFIRMED", bc: GREEN, icon: "italy" },
  { kicker: "AUSTRALIA · COURTS", head: "WOOLWORTHS DEALS WERE FAKE", body: "COURT: 12 OF 12 'PRICES DROPPED' TICKETS MISLED SHOPPERS.", src: "ACCC · ABC", badge: "OFFICIAL", bc: BLUE, icon: "wool" },
  { kicker: "EUROPE · CLIMATE", head: "EU SUMMER TO COST EUR 112BN", body: "NEW STUDY PUTS THE BILL FROM HEAT, DROUGHT AND FLOODS.", src: "NATURE · GUARDIAN", badge: "OFFICIAL", bc: BLUE, icon: "weather" },
  { kicker: "UNITED KINGDOM · HEALTH", head: "FLU FILLS 3,834 BEDS A DAY", body: "ENGLAND CASES MORE THAN DOUBLE LAST YEAR.", src: "NHS · GUARDIAN", badge: "OFFICIAL", bc: BLUE, icon: "flu" },
];
const ROW2: Card[] = [
  { kicker: "AUSTRALIA · WEATHER", head: "SYDNEY BAKES AT 40C-PLUS", body: "WESTERN SUBURBS PAST 40C AFTER THE WARMEST NIGHT IN 10 YEARS.", src: "BOM · REUTERS", badge: "CONFIRMED", bc: GREEN, icon: "sydney" },
  { kicker: "UNITED STATES · JUSTICE", head: "BOLTON FACES SENTENCING TODAY", body: "PROSECUTORS SEEK 5 YEARS FOR THE EX-NSA CHIEF. FINE: $2.25M.", src: "AP · REUTERS", badge: "TODAY", bc: RED, icon: "bolton" },
  { kicker: "SUDAN · AFRICA / UN", head: "UN CONDEMNS DARFUR DRONE HIT", body: "CARE GUESTHOUSE IN NYALA HIT OVERNIGHT. NONE HURT.", src: "UN · CARE", badge: "CONFIRMED", bc: GREEN, icon: "darfur" },
  { kicker: "VENEZUELA · AMERICAS", head: "GONZALEZ COMES HOME", body: "ELECTION WINNER BACK AFTER 27 MONTHS IN EXILE. CROWDS CHEER.", src: "AP · REUTERS", badge: "CONFIRMED", bc: GREEN, icon: "venezuela" },
  { kicker: "SWITZERLAND · CHESS", head: "SINDAROV LEADS GUKESH 5-3", body: "GAME 9 IN GENEVA TODAY. CHALLENGER HAS WHITE.", src: "FIDE · CHESS.COM", badge: "TODAY", bc: RED, icon: "chess" },
];
const BRIEFS: [string, string][] = [
  ["14", "NIGERIA — NINE TRAVELLERS KILLED BY A ROADSIDE BOMB IN BORNO; POLICE CONFIRM THE TOLL TODAY."],
  ["15", "SPACE — A SECOND FALCON 9 IS SET TO LIFT OFF FROM VANDENBERG WITH THE CLASSIFIED NROL-132 PAYLOAD."],
  ["16", "BITCOIN — SLIDES TOWARD $50,000 AS THE NSA AND TECH FIRMS URGE QUANTUM-SAFE ENCRYPTION."],
  ["17", "RUBIO — TELLS NATO ALLIES RUSSIA IS 'NOT SERIOUS' ABOUT A UKRAINE PEACE DEAL; TALKS RESUME TODAY."],
  ["18", "SHADOW FLEET — FRANCE AND BRITAIN HOST 40 NATIONS IN PARIS; EU HAS BLACKLISTED ABOUT 670 SHIPS."],
  ["19", "UNDP — LAUNCHES ITS 2026 HUMAN DEVELOPMENT REPORT IN BONN: PROGRESS STALLED AT A HISTORIC LOW."],
  ["20", "MONASH IVF — PATIENT HEALTH DATA COPIED IN A HACK; MEDICARE AND BANK DETAILS MAY BE EXPOSED."],
  ["21", "WOOLWORTHS DATA — CUSTOMER DATABASE ACCESSED WITHOUT AUTHORISATION; ABOUT 14M RECORDS HELD."],
  ["22", "U-17 WORLD CUP — JAPAN MEET COLOMBIA IN THE LAST 16 IN DOHA TODAY; ASIA'S LAST TEAM STANDING."],
  ["23", "WEST BANK — SETTLERS ARE BACK AT THE OUTPOSTS TROOPS RAZED THIS WEEK; ALL 13 ARRESTED ARE FREED."],
  ["24", "CPTPP — OPENS MEMBERSHIP TALKS WITH THE UAE, INDONESIA AND THE PHILIPPINES; NZ TO CHAIR THE UAE GROUP."],
  ["25", "UAE-SUDAN — THE UAE QUITS THE SUDAN PEACE GROUP, CITING DIFFERENCES OVER APPROACH."],
  ["26", "UN HUNGER — THE UN APPEALS FOR $2.8BN TO FIGHT FAMINE AND MALNUTRITION RISK IN THE HORN OF AFRICA."],
];

// ---------- page ----------
function cardBorder(x: number, y: number, w: number, h: number): void {
  fill(x, y, w, 1, INK); fill(x, y + h - 1, w, 1, INK);
  fill(x, y, 1, h, INK); fill(x + w - 1, y, 1, h, INK);
}
function drawLead(l: Lead, x: number, y: number, w: number, h: number): void {
  fill(x, y, w, h, WHITE);
  cardBorder(x, y, w, h);
  if (l.scene === "kyiv") sceneKyiv(x + 1, y + 1, w - 2, 88);
  else if (l.scene === "kim") sceneKim(x + 1, y + 1, w - 2, 88);
  else sceneHormuz(x + 1, y + 1, w - 2, 88);
  drawText(x + 10, y + 96, l.kicker, 1, RED);
  drawWrapped(x + 10, y + 110, l.head, 3, INK, 18, 23);
  drawWrapped(x + 10, y + 160, l.body, 1, INK, 52, 9);
  drawWrapped(x + 10, y + 182, "WHY IT MATTERS — " + l.why, 1, RED, 52, 9);
  hline(x + 10, x + w - 10, y + h - 24, [200, 190, 170]);
  drawText(x + 10, y + h - 18, l.src, 1, GREY);
  badge(x + w - 10, y + h - 19, l.badge, l.bc);
}
function drawCard(c: Card, x: number, y: number, w: number, h: number): void {
  fill(x, y, w, h, WHITE);
  cardBorder(x, y, w, h);
  mini(c.icon, x + 1, y + 1, w - 2, 52);
  drawText(x + 8, y + 58, c.kicker, 1, RED);
  drawWrapped(x + 8, y + 70, c.head, 2, INK, 16, 15);
  drawWrapped(x + 8, y + 104, c.body, 1, INK, 31, 9);
  hline(x + 8, x + w - 8, y + h - 22, [200, 190, 170]);
  drawText(x + 8, y + h - 16, c.src, 1, GREY);
  badge(x + w - 8, y + h - 17, c.badge, c.bc);
}

function main(): void {
  fill(0, 0, W, H, PAPER);
  // masthead
  fill(0, 0, W, 32, NAVY);
  drawText(8, 9, "THE WORLD IN ONE DAY", 2, WHITE);
  drawTextR(1016, 12, "26 SOURCED STORIES · ALL 6 CONTINENTS · ALL TIMES UTC", 1, [200, 210, 220]);
  // giant date
  drawTextC(0, 50, W, "FRIDAY 4 DECEMBER 2026", 6, INK);
  fill(0, 108, W, 4, RED);
  // red ticker
  fill(0, 112, W, 24, RED);
  drawTextC(0, 118, W, "KYIV HOLDS DAY OF MOURNING · IRAN CLAIMS HORMUZ MINE HIT · KIM RETURNS HOME · US JOBS FALL · ITALY STRIKE · SYDNEY 40C+", 1, WHITE);
  // numbers strip
  fill(0, 136, W, 52, NAVY);
  drawText(10, 146, "FRIDAY", 2, GOLD);
  drawText(10, 164, "IN NUMBERS", 1, WHITE);
  const nums: [string, string][] = [
    ["13+", "DEAD IN KYIV, MOURNING DAY"],
    ["-6,000", "US NOV JOBS, 90,000 EXPECTED"],
    ["112BN", "EUROS, 2026 WEATHER COST"],
    ["3,834", "DAILY FLU PATIENTS, ENGLAND"],
    ["40-41C", "WESTERN SYDNEY HEAT PEAK"],
    ["5-3", "SINDAROV LEADS GUKESH, G9"],
  ];
  nums.forEach(([n, lab], i) => {
    const cx = 128 + i * 148;
    vline(cx, 142, 182, [60, 80, 105]);
    drawText(cx + 10, 144, n, 3, WHITE);
    drawWrapped(cx + 10, 168, lab, 1, [200, 210, 220], 22, 9);
  });
  // lead row
  LEADS.forEach((l, i) => drawLead(l, 8 + i * 340, 188, 328, 236));
  // timeline
  fill(0, 424, W, 22, PALE);
  drawTextC(0, 429, W, "DAWN KIM HOME BY TRAIN · MORNING ITALY STRIKE HALTS TRAINS · 12:55 UTC FALCON 9 UP · 13:30 UTC US JOBS LAND · AFTERNOON BOLTON IN COURT · TONIGHT CHESS GAME 9", 1, INK);
  // card rows
  ROW1.forEach((c, i) => drawCard(c, 8 + i * 203, 446, 196, 166));
  ROW2.forEach((c, i) => drawCard(c, 8 + i * 203, 612, 196, 166));
  // bottom: map + briefs
  drawText(8, 786, "WHERE IT HAPPENED", 1, INK);
  drawMap(8, 800);
  drawText(8, 940, "PINS 1-13 MARK THE CARD STORIES.", 1, GREY);
  drawText(316, 786, "AND ALSO — STORIES 14-26", 1, INK);
  drawTextR(1016, 786, "13 MORE BRIEFS", 1, RED);
  const left = BRIEFS.slice(0, 7);
  const right = BRIEFS.slice(7);
  left.forEach(([n, t], i) => {
    const y = 800 + i * 22;
    drawText(316, y, n, 1, RED);
    drawWrapped(340, y, t, 1, INK, 52, 9);
  });
  right.forEach(([n, t], i) => {
    const y = 800 + i * 22;
    drawText(672, y, n, 1, RED);
    drawWrapped(696, y, t, 1, INK, 52, 9);
  });
  // date check strip
  fill(8, 962, 1008, 2, RED);
  drawText(8, 968, "DATE CHECK — NOT 4 DECEMBER, LEFT OUT:", 1, RED);
  drawText(8, 980, "EL NINO REPORT 3 DEC · HUANG HEARING 3 DEC · INDIA VOTES 1+3 DEC · TURKIYE QUAKE 3 DEC · TRUMP PARDONS 3 DEC · BUFFETT DIES 1 DEC · GAZA FLOOD DEATH 3 DEC", 1, INK);
  // footer
  fill(0, 1000, W, 24, NAVY);
  drawTextC(0, 1004, W, "EVERY STORY ABOVE HAPPENED OR WAS FIRST REPORTED ON FRIDAY 4 DECEMBER 2026 (ANY TIME ZONE). SCENES ARE EDITORIAL ILLUSTRATIONS, NOT PHOTOGRAPHS.", 1, WHITE);
  drawTextC(0, 1014, W, "CONFIRMED: 2+ OUTLETS · OFFICIAL: COURT OR AGENCY · CLAIM: ONE SIDE ONLY · TODAY: SCHEDULED", 1, [200, 210, 220]);

  const out = process.env.MAKEFUN_OUTPUT_DIR || "out";
  mkdirSync(out, { recursive: true });
  writeFileSync(out + "/entry.png", encodePNG());
}
main();

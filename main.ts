// The cat clearly did not knock over that mug.
// One square 1024x1024 PNG, drawn pixel by pixel, written to /output/entry.png.
// The gag: an angel-faced cat, a fallen mug, and a trail of coffee paw prints
// leading straight to the only suspect in the room.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);
type RGB = [number, number, number];

function set(x: number, y: number, c: RGB, a = 1): void {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = Math.round(px[i] * (1 - a) + c[0] * a);
  px[i + 1] = Math.round(px[i + 1] * (1 - a) + c[1] * a);
  px[i + 2] = Math.round(px[i + 2] * (1 - a) + c[2] * a);
}
function rect(x: number, y: number, w: number, h: number, c: RGB, a = 1): void {
  for (let j = Math.round(y); j < y + h; j++) for (let i = Math.round(x); i < x + w; i++) set(i, j, c, a);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1): void {
  for (let j = Math.floor(cy - ry); j <= cy + ry; j++)
    for (let i = Math.floor(cx - rx); i <= cx + rx; i++)
      if (((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1) set(i, j, c, a);
}
function circle(cx: number, cy: number, r: number, c: RGB, a = 1): void { ellipse(cx, cy, r, r, c, a); }
function ring(cx: number, cy: number, r: number, wdt: number, c: RGB, a = 1): void {
  for (let j = Math.floor(cy - r - wdt); j <= cy + r + wdt; j++)
    for (let i = Math.floor(cx - r - wdt); i <= cx + r + wdt; i++)
      if (Math.abs(Math.hypot(i - cx, j - cy) - r) <= wdt / 2) set(i, j, c, a);
}
function poly(pts: [number, number][], c: RGB, a = 1): void {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  for (let j = Math.floor(Math.min(...ys)); j <= Math.max(...ys); j++)
    for (let i = Math.floor(Math.min(...xs)); i <= Math.max(...xs); i++) {
      let inside = false;
      for (let k = 0, l = pts.length - 1; k < pts.length; l = k++) {
        const [xi, yi] = pts[k], [xj, yj] = pts[l];
        if (yi > j !== yj > j && i < ((xj - xi) * (j - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) set(i, j, c, a);
    }
}
function line(x1: number, y1: number, x2: number, y2: number, wdt: number, c: RGB, a = 1): void {
  const steps = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1)));
  for (let i = 0; i <= steps; i++) circle(x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps, wdt / 2, c, a);
}
function curve(pts: [number, number][], wdt: number, c: RGB, a = 1): void {
  for (let s = 0; s < pts.length - 1; s++) line(pts[s][0], pts[s][1], pts[s + 1][0], pts[s + 1][1], wdt, c, a);
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number, wdt: number, c: RGB, a = 1): void {
  const steps = Math.max(8, Math.floor(Math.abs(a1 - a0) * r));
  for (let i = 0; i <= steps; i++) {
    const t = a0 + ((a1 - a0) * i) / steps;
    circle(cx + Math.cos(t) * r, cy + Math.sin(t) * r, wdt / 2, c, a);
  }
}
function rrect(x: number, y: number, w: number, h: number, r: number, c: RGB, a = 1): void {
  rect(x + r, y, w - 2 * r, h, c, a); rect(x, y + r, w, h - 2 * r, c, a);
  for (const [cx, cy] of [[x + r, y + r], [x + w - r, y + r], [x + r, y + h - r], [x + w - r, y + h - r]] as const) circle(cx, cy, r, c, a);
}

const INK: RGB = [46, 36, 40];
const CREAM: RGB = [255, 246, 228];
const CAT: RGB = [150, 158, 176];
const CAT_D: RGB = [104, 112, 134];
const CAT_L: RGB = [216, 222, 236];
const COFFEE: RGB = [92, 52, 30];
const COFFEE_L: RGB = [146, 92, 52];
const RED: RGB = [216, 74, 66];
const WOOD: RGB = [176, 124, 78];
const WOOD_D: RGB = [138, 92, 54];

function pawPrint(x: number, y: number, s: number, rot: number, c: RGB, a = 1): void {
  const place = (dx: number, dy: number, rx: number, ry: number) => {
    const rxr = dx * Math.cos(rot) - dy * Math.sin(rot);
    const ryr = dx * Math.sin(rot) + dy * Math.cos(rot);
    ellipse(x + rxr * s, y + ryr * s, rx * s, ry * s, c, a);
  };
  place(0, 8, 17, 13);
  place(-24, -10, 8, 11); place(-8, -18, 8, 11); place(8, -18, 8, 11); place(24, -10, 8, 11);
}

function room(): void {
  // Warm morning wall with soft vertical gradient.
  for (let y = 0; y < 700; y++) {
    const t = y / 700;
    rect(0, y, W, 1, [Math.round(252 - 26 * t), Math.round(226 - 34 * t), Math.round(186 - 40 * t)]);
  }
  // Window with sun, left; curtains tied back.
  rrect(56, 64, 300, 360, 18, [255, 252, 244]);
  rect(76, 84, 260, 320, [168, 220, 248]);
  circle(150, 158, 42, [255, 214, 90]); circle(150, 158, 58, [255, 214, 90], 0.25);
  ellipse(262, 150, 62, 24, [255, 255, 255], 0.95); ellipse(120, 250, 54, 20, [255, 255, 255], 0.9);
  ellipse(210, 392, 150, 44, [120, 200, 130]); ellipse(110, 404, 90, 34, [96, 184, 112]);
  rect(196, 84, 14, 320, [255, 252, 244]); rect(76, 232, 260, 14, [255, 252, 244]);
  poly([[56, 64], [130, 64], [96, 300], [56, 380]], [232, 120, 110]);
  poly([[356, 64], [282, 64], [316, 300], [356, 380]], [232, 120, 110]);
  rect(44, 424, 324, 18, [255, 252, 244]);
  // A plant on the sill, leaning away from the scene of the crime.
  poly([[104, 424], [166, 424], [154, 372], [116, 372]], [196, 102, 64]);
  for (const [dx, dy] of [[-34, -52], [-8, -72], [22, -58], [40, -30]] as const) {
    line(135, 376, 135 + dx, 376 + dy, 8, [62, 160, 92]);
    ellipse(135 + dx, 376 + dy, 21, 9, [84, 196, 112]);
    ellipse(135 + dx, 376 + dy - 7, 13, 7, [110, 214, 132]);
  }
  // Picture frame knocked crooked, right wall. Its cat portrait judges no one.
  poly([[700, 96], [946, 66], [970, 300], [724, 330]], WOOD_D);
  poly([[724, 118], [926, 92], [946, 280], [744, 306]], [250, 238, 214]);
  circle(836, 196, 52, CAT);
  poly([[798, 168], [806, 116], [842, 152]], CAT); poly([[874, 168], [866, 116], [830, 152]], CAT);
  circle(818, 192, 7, INK); circle(854, 192, 7, INK);
  arc(836, 210, 16, Math.PI * 0.15, Math.PI * 0.85, 6, INK);
  // Shelf with jars and one suspiciously empty mug hook.
  rect(640, 392, 340, 18, WOOD); rect(640, 392, 340, 6, [204, 156, 104]);
  for (const [x, c] of [[668, RED], [742, [64, 170, 190]], [816, [255, 196, 84]]] as const) {
    rrect(x, 322, 56, 70, 10, c); rect(x + 6, 306, 44, 18, WOOD_D);
    ellipse(x + 28, 358, 15, 11, CREAM, 0.9);
  }
  arc(934, 430, 20, Math.PI * 0.9, Math.PI * 2.1, 8, WOOD_D);
  // Clock: it is, legally, coffee time.
  circle(520, 150, 66, CREAM); ring(520, 150, 66, 9, WOOD_D);
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2;
    circle(520 + Math.sin(t) * 50, 150 - Math.cos(t) * 50, 4, INK);
  }
  line(520, 150, 520, 104, 9, INK); line(520, 150, 552, 168, 9, RED); circle(520, 150, 8, INK);

  // Tabletop the whole drama plays out on.
  poly([[0, 700], [1024, 700], [1024, 1024], [0, 1024]], WOOD);
  rect(0, 700, 1024, 16, [204, 156, 104]);
  for (const y of [772, 852, 932]) rect(0, y, W, 5, WOOD_D, 0.55);
  for (const [x, y] of [[140, 812], [520, 892], [880, 812], [300, 972], [760, 972]] as const)
    arc(x, y, 34, 0, Math.PI, 5, WOOD_D, 0.5);
  // Checked runner under the cat, slightly askew.
  poly([[120, 760], [620, 724], [700, 986], [180, 1024]], [250, 240, 220]);
  for (let i = 0; i < 6; i++) line(150 + i * 88, 756 - i * 5, 216 + i * 88, 1018, 7, [232, 140, 130], 0.65);
  for (let i = 0; i < 4; i++) line(132, 812 + i * 62, 656, 772 + i * 62, 7, [232, 140, 130], 0.65);
}

function cat(): void {
  // Haunches and upright body, posture of a tiny saint.
  ellipse(318, 812, 150, 138, CAT);
  ellipse(512, 812, 150, 138, CAT);
  ellipse(415, 700, 172, 218, CAT);
  ellipse(415, 742, 112, 158, CAT_L);
  for (const dx of [-120, -84, 84, 120]) arc(415 + dx, 640, 40, Math.PI * 0.2, Math.PI * 0.9, 13, CAT_D, 0.7);
  // Front legs straight down, paws pressed together in prayer-like innocence.
  line(372, 760, 372, 926, 58, CAT); line(458, 760, 458, 926, 58, CAT);
  ellipse(372, 938, 44, 29, CAT_L); ellipse(458, 938, 44, 29, CAT_L);
  for (const x of [372, 458]) for (const dx of [-17, 0, 17]) line(x + dx, 922, x + dx, 946, 6, CAT_D);
  // Hind paws splayed at the base; the right one is suspiciously coffee-stained.
  ellipse(238, 940, 56, 31, CAT_L);
  for (const dx of [-24, 0, 24]) line(238 + dx, 922, 238 + dx, 948, 6, CAT_D);
  ellipse(596, 934, 58, 32, CAT_L);
  for (const dx of [-24, 0, 24]) line(596 + dx, 916, 596 + dx, 942, 6, CAT_D);
  ellipse(618, 946, 26, 13, COFFEE, 0.75);
  // Tail curling up the left side, tip twitching. The only honest part of her.
  const tail: [number, number][] = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    tail.push([252 - Math.sin(t * Math.PI * 0.85) * 118, 916 - t * 238]);
  }
  curve(tail, 48, CAT_D);
  curve(tail, 38, CAT);
  for (let i = 5; i < 34; i += 6) circle(tail[i][0], tail[i][1], 20, CAT_D, 0.65);
  curve(tail.slice(31), 34, CAT_L);

  // Head: big, round, devastatingly innocent.
  poly([[282, 420], [306, 238], [420, 356]], CAT);
  poly([[548, 420], [524, 238], [410, 356]], CAT);
  poly([[312, 392], [326, 292], [392, 362]], [255, 178, 186]);
  poly([[518, 392], [504, 292], [438, 362]], [255, 178, 186]);
  circle(415, 452, 168, CAT);
  ellipse(415, 528, 96, 66, CAT_L);
  for (const dx of [-58, 0, 58]) rect(415 + dx - 8, 300, 16, 42, CAT_D);
  for (const dx of [-150, 150]) for (let i = 0; i < 3; i++) rect(415 + dx - 26, 430 + i * 34, 52, 13, CAT_D, 0.8);
  ellipse(318, 516, 34, 20, [255, 158, 158], 0.65);
  ellipse(512, 516, 34, 20, [255, 158, 158], 0.65);
  // Enormous eyes gazing up and away, at absolutely nothing.
  for (const ex of [348, 482]) {
    ellipse(ex, 448, 42, 50, [255, 255, 255]);
    ellipse(ex - 10, 432, 27, 34, [66, 160, 110]);
    ellipse(ex - 10, 432, 13, 24, INK);
    circle(ex - 20, 416, 10, [255, 255, 255]);
    circle(ex + 2, 448, 5, [255, 255, 255]);
    arc(ex, 442, 46, Math.PI * 1.12, Math.PI * 1.88, 9, INK);
  }
  // Raised brows: who, me?
  arc(348, 384, 30, Math.PI * 1.2, Math.PI * 1.8, 8, CAT_D);
  arc(482, 384, 30, Math.PI * 1.2, Math.PI * 1.8, 8, CAT_D);
  poly([[398, 508], [432, 508], [415, 528]], [232, 116, 138]); // nose
  arc(398, 528, 19, Math.PI * 0.1, Math.PI * 0.95, 7, INK); // tiny "o" of surprise
  arc(432, 528, 19, Math.PI * 0.05, Math.PI * 0.9, 7, INK);
  ellipse(415, 562, 13, 16, [120, 52, 60]);
  // Whiskers, perfectly still. Too still.
  for (const [x1, y1, x2, y2] of [[316, 512, 196, 488], [316, 536, 200, 540], [316, 558, 216, 590],
    [514, 512, 634, 488], [514, 536, 630, 540], [514, 558, 614, 590]] as const)
    line(x1, y1, x2, y2, 6, [255, 255, 255], 0.95);
  // Collar with a bell that, witnesses confirm, made no sound at all.
  arc(415, 548, 108, Math.PI * 0.24, Math.PI * 0.76, 24, RED);
  circle(415, 640, 24, [255, 196, 64]); circle(407, 632, 7, [255, 240, 180]);
  line(398, 648, 432, 648, 6, [176, 124, 32]);
  // A halo, tilted just slightly. Purely decorative. Probably.
  for (let i = 0; i <= 60; i++) {
    const t = (i / 60) * Math.PI * 2;
    circle(402 + Math.cos(t) * 84, 222 + Math.sin(t) * 22 - Math.cos(t) * 10, 9, [255, 206, 84], 0.95);
  }
}

function crimeScene(): void {
  // The spill: a glossy lake spreading from the mug toward the cat.
  ellipse(800, 902, 216, 74, COFFEE);
  ellipse(688, 866, 150, 52, COFFEE);
  ellipse(596, 908, 104, 40, COFFEE);
  ellipse(920, 852, 110, 44, COFFEE);
  ellipse(800, 890, 180, 56, COFFEE_L, 0.55);
  ellipse(700, 854, 104, 34, COFFEE_L, 0.5);
  arc(800, 902, 170, Math.PI * 1.05, Math.PI * 1.55, 10, [255, 230, 200], 0.5);
  for (const [x, y, r] of [[612, 822, 16], [956, 936, 20], [884, 972, 13], [664, 962, 15], [560, 866, 11]] as const)
    ellipse(x, y, r, r * 0.55, COFFEE);
  // Drips running off the table edge.
  for (const [x, len] of [[726, 58], [826, 84], [918, 46]] as const) {
    line(x, 962, x, 962 + len, 15, COFFEE);
    circle(x, 966 + len, 11, COFFEE);
  }
  // The mug itself, on its side, handle up, still steaming.
  ellipse(806, 800, 118, 88, [0, 0, 0], 0.14); // soft shadow
  poly([[716, 724], [884, 756], [868, 884], [700, 852]], RED);
  poly([[716, 724], [884, 756], [878, 800], [710, 768]], [255, 240, 214]);
  ellipse(716, 788, 34, 66, [255, 240, 214]); // open mouth of the mug
  ellipse(716, 788, 24, 52, COFFEE);
  ellipse(716, 788, 24, 52, COFFEE_L, 0.4);
  arc(884, 820, 52, -Math.PI * 0.55, Math.PI * 0.55, 24, RED); // handle
  arc(884, 820, 52, -Math.PI * 0.55, Math.PI * 0.55, 9, [255, 170, 150]);
  // A heart on the mug, now broken in spirit.
  circle(782, 806, 17, CREAM); circle(812, 806, 17, CREAM);
  poly([[766, 812], [828, 812], [797, 850]], CREAM);
  line(797, 796, 790, 816, 6, RED); line(790, 816, 802, 834, 6, RED);
  // Steam curls rising from the wreckage.
  for (const [x, y] of [[712, 700], [796, 716], [864, 700]] as const) {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 18; i++) pts.push([x + Math.sin(i / 2.8) * 15, y - i * 6]);
    curve(pts, 8, [255, 255, 255], 0.75);
  }
  // Evidence: coffee paw prints marching from mug to cat, across bare table.
  pawPrint(676, 782, 0.85, -0.7, COFFEE, 0.95);
  pawPrint(622, 828, 0.9, -1.0, COFFEE, 0.95);
  pawPrint(668, 888, 0.85, -1.5, [196, 140, 92], 0.95);
  pawPrint(596, 790, 0.8, -0.4, COFFEE, 0.9);
  // Scattered beans, a spoon flung clear, sugar cubes in the splash zone.
  for (const [x, y, r] of [[640, 790, 0.6], [700, 966, 1.2], [946, 776, 0.3], [596, 800, 1.8], [912, 952, 0.9]] as const) {
    ellipse(x, y, 17, 12, COFFEE);
    line(x - Math.cos(r) * 12, y - Math.sin(r) * 8, x + Math.cos(r) * 12, y + Math.sin(r) * 8, 5, COFFEE_L);
  }
  line(880, 962, 982, 900, 13, [196, 206, 220]);
  ellipse(992, 894, 30, 19, [216, 226, 240]); ellipse(992, 894, 19, 11, [170, 184, 204]);
  for (const [x, y] of [[742, 936], [778, 952]] as const) {
    poly([[x, y], [x + 34, y - 10], [x + 40, y + 20], [x + 6, y + 30]], CREAM);
    ellipse(x + 20, y + 22, 15, 7, COFFEE, 0.65);
  }
  // A newspaper corner, headline-free but thoroughly coffee-ringed.
  poly([[60, 884], [252, 856], [282, 992], [84, 1024]], [252, 248, 236]);
  for (let i = 0; i < 5; i++) rect(92, 900 + i * 22, 150 - i * 12, 8, [170, 170, 180]);
  ring(196, 936, 40, 9, COFFEE, 0.8);
  pawPrint(128, 962, 0.7, 0.4, COFFEE, 0.8);
}

function scene(): void {
  room();
  crimeScene();
  cat();
  // Final evidence, stamped over the spill edge where everyone can see it.
  pawPrint(680, 756, 0.8, -0.8, COFFEE, 0.95);
  pawPrint(690, 826, 0.85, -1.2, [206, 154, 104], 0.95);
  // Sparkles of innocence, radiating perhaps a little too hard.
  for (const [x, y, r] of [[196, 330, 18], [646, 300, 15], [610, 560, 13]] as const)
    poly([[x, y - r], [x + r / 4, y - r / 4], [x + r, y], [x + r / 4, y + r / 4], [x, y + r], [x - r / 4, y + r / 4], [x - r, y], [x - r / 4, y - r / 4]], [255, 216, 110]);
}

// --- minimal PNG encoder (RGB, filter 0 rows, zlib via node:zlib) ---
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePng(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

scene();
const png = encodePng();
if (png.length > 1024 * 1024) throw new Error(`png too big: ${png.length}`);
const outDir = process.argv[2] ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
console.log(`wrote ${W}x${H} png, ${png.length} bytes`);

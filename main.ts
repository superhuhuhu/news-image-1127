// main.ts -- make.fun competition news-image-20261127.
//
// Verified 27 November 2026 world news from primary sources
// (Reuters, AP, BBC). All story text below was rewritten
// on 28 November 2026 from those sources.
//
// Program: Node stdlib only. Hand-written 5x7 bitmap font + PNG encoder
// (CRC32, deflate level 9). Writes $OUTPUT_PATH or /output/entry.png.
// 1024x1024 RGB. No network. No timestamps. No randomness.

import { deflateSync } from "node:zlib";
import { writeFileSync } from "node:fs";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- font --
// 5x7 bitmap glyphs, rows top to bottom, "1" = pixel on.
const FONT = {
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
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
};

// -------------------------------------------------------------- canvas --
const px = Buffer.alloc(W * H * 3);

function fillRect(x, y, w, h, rgb) {
  for (let yy = y; yy < y + h; yy++) {
    if (yy < 0 || yy >= H) continue;
    for (let xx = x; xx < x + w; xx++) {
      if (xx < 0 || xx >= W) continue;
      const i = (yy * W + xx) * 3;
      px[i] = rgb[0];
      px[i + 1] = rgb[1];
      px[i + 2] = rgb[2];
    }
  }
}

function textWidth(text, scale) {
  return text.length * 6 * scale - scale;
}

function drawText(text, x, y, scale, rgb) {
  let cx = x;
  for (const ch of text) {
    const glyph = FONT[ch];
    if (!glyph) throw new Error(`no glyph for character: ${JSON.stringify(ch)}`);
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] === "1") {
          fillRect(cx + col * scale, y + row * scale, scale, scale, rgb);
        }
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentered(text, y, scale, rgb) {
  drawText(text, Math.round((W - textWidth(text, scale)) / 2), y, scale, rgb);
}

// -------------------------------------------------------------- colors --
const BG = [13, 21, 38];
const PANEL = [19, 30, 52];
const INK = [238, 236, 228];
const MUTED = [150, 160, 180];
const GOLD = [212, 175, 105];

// -------------------------------------------------------------- layout --
fillRect(0, 0, W, H, BG);
fillRect(0, 0, W, 160, PANEL);

// Header.
drawTextCentered("WORLD NEWS IN ONE IMAGE", 44, 4, INK);
drawTextCentered("27 NOVEMBER 2026", 104, 2, MUTED);
fillRect(48, 142, W - 96, 3, GOLD);

// Five story blocks: verified 27 November 2026 news.
const STORIES = [
  "STORM CUTS POWER TO NEARLY 1 MILLION ON EAST COAST",
  "TRUMP BACKS IRAQ DRIVE TO ASSERT STATE CONTROL",
  "HACKERS BREACH US AIR FORCE CLOUD PLATFORM",
  "KENYA CULT LEADER GUILTY OVER 123 DEATHS",
  "CANADA COURT LARGELY UPHOLDS QUEBEC SYMBOLS BAN",
];
// Two body lines per story, in the same order as STORIES.
const BODIES = [
  [
    "GUSTS OF UP TO 70 MPH TOPPLED TREES AND POWER LINES.",
    "THE 100TH MACY PARADE IN NEW YORK WAS POSTPONED TWO DAYS.",
  ],
  [
    "HE BACKED PRIME MINISTER ALI AL-ZAIDI OVER OIL, GRAFT, ARMS.",
    "BAGHDAD CLOSED TWO KURDISH BORDER CROSSINGS ON 26 NOVEMBER.",
  ],
  [
    "THE CLOUD ONE BREACH WAS FOUND WITHIN THE PAST MONTH OR SO.",
    "IDENTITY, SCOPE AND ANY DATA LOSS WERE NOT ESTABLISHED.",
  ],
  [
    "A MOMBASA COURT FOUND HE ORDERED FOLLOWERS TO FAST TO DEATH.",
    "HE ALREADY SERVES 200 YEARS FOR THE MURDER OF 191 PEOPLE.",
  ],
  [
    "THE SUPREME COURT UPHELD MOST OF BILL 21 ON 27 NOVEMBER.",
    "TEACHERS AND POLICE MAY NOT WEAR RELIGIOUS SYMBOLS AT WORK.",
  ],
];
STORIES.forEach((headline, i) => {
  const y = 176 + i * 108;
  fillRect(48, y, 6, 74, GOLD);
  drawText(headline, 72, y, 3, INK);
  drawText(BODIES[i][0], 72, y + 36, 2, MUTED);
  drawText(BODIES[i][1], 72, y + 60, 2, MUTED);
});

// In brief.
fillRect(48, 712, W - 96, 2, GOLD);
drawText("IN BRIEF", 48, 736, 3, GOLD);
drawText("FASHION ORDERS WORTH 254 MILLION DOLLARS LEFT BANGLADESH FOR INDIA.", 72, 776, 2, MUTED);
drawText("NINE UKRAINIAN CHILDREN RETURNED FROM RUSSIA, MEDIATED BY MELANIA TRUMP.", 72, 800, 2, MUTED);
drawText("NEW ZEALAND FINAL COUNT: RULING COALITION 65 OF 130 SEATS, ONE SHORT.", 72, 824, 2, MUTED);

// Footer.
drawTextCentered("SOURCES: REUTERS, AP, BBC - 27 NOVEMBER 2026", 920, 2, MUTED);

// --------------------------------------------------------- PNG encode --
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0; // filter: none
  px.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // color type: RGB
ihdr[10] = 0; // compression
ihdr[11] = 0; // filter
ihdr[12] = 0; // interlace

const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

const out = process.env.OUTPUT_PATH || "/output/entry.png";
writeFileSync(out, png);
console.log(`wrote ${out} (${png.length} bytes)`);

/**
 * Generates PWA icons (192x192 and 512x512) using pure Node.js + zlib.
 * No native dependencies required.
 */
import { deflateSync } from "zlib";
import { writeFileSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "..", "public", "icons");
mkdirSync(OUT, { recursive: true });

// App colors
const BG = [5, 8, 22];          // #050816
const RING = [2, 119, 189];     // #0277BD (water primary)
const ACCENT = [79, 195, 247];  // #4FC3F7
const WHITE = [255, 255, 255];
const DARK = [3, 20, 50];       // slightly lighter bg for inner

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

/** Draw a circular icon with gradient background and "LS" monogram */
function renderIcon(size) {
  const pixels = new Uint8Array(size * size * 3);
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2;
  const ringW = size * 0.06;
  const innerR = r - ringW - size * 0.03;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      let rgb;

      if (dist > r) {
        // Outside circle — transparent, but PNG is RGB; we'll use BG
        rgb = BG;
      } else if (dist > r - ringW) {
        // Ring
        const t = (dist - (r - ringW)) / ringW;
        const angle = Math.atan2(dy, dx) / (2 * Math.PI) + 0.5; // 0..1
        // Gradient around ring: accent → primary → deep → accent
        const ringColors = [ACCENT, RING, [1, 87, 155], ACCENT];
        const seg = angle * (ringColors.length - 1);
        const seg0 = Math.floor(seg);
        const seg1 = Math.min(seg0 + 1, ringColors.length - 1);
        const f = seg - seg0;
        const c0 = ringColors[seg0];
        const c1 = ringColors[seg1];
        rgb = [
          clamp(lerp(c0[0], c1[0], f)),
          clamp(lerp(c0[1], c1[1], f)),
          clamp(lerp(c0[2], c1[2], f)),
        ];
      } else {
        // Inner circle — dark gradient from top-left to bottom-right
        const t = (dx / size + dy / size + 1) / 2;
        rgb = [
          clamp(lerp(BG[0] + 8, DARK[0], t)),
          clamp(lerp(BG[1] + 10, DARK[1], t)),
          clamp(lerp(BG[2] + 35, DARK[2], t)),
        ];

        // Draw a simple "L" glyph
        // L: vertical stroke + bottom horizontal
        const lx = cx - size * 0.12;
        const ly = cy - size * 0.18;
        const lh = size * 0.36;
        const lw_stroke = size * 0.065;
        const lw_foot = size * 0.22;
        const lh_foot = size * 0.065;

        const inLVert = x >= lx && x <= lx + lw_stroke && y >= ly && y <= ly + lh;
        const inLFoot = x >= lx && x <= lx + lw_foot && y >= ly + lh - lh_foot && y <= ly + lh;

        // "S" letter to the right of "L"
        // Draw a simple "S" shape using segments
        const sx = cx + size * 0.04;
        const sy = cy - size * 0.17;
        const sw = size * 0.17;
        const sh = size * 0.34;
        const sStroke = size * 0.06;

        // S top bar
        const inSTop = x >= sx && x <= sx + sw && y >= sy && y <= sy + sStroke;
        // S bottom bar
        const inSBot = x >= sx && x <= sx + sw && y >= sy + sh - sStroke && y <= sy + sh;
        // S mid bar
        const inSMid = x >= sx && x <= sx + sw && y >= sy + sh * 0.45 && y <= sy + sh * 0.55;
        // S top-left vertical
        const inSTopLeft = x >= sx && x <= sx + sStroke && y >= sy && y <= sy + sh * 0.5;
        // S bot-right vertical
        const inSBotRight = x >= sx + sw - sStroke && x <= sx + sw && y >= sy + sh * 0.5 && y <= sy + sh;

        if (inLVert || inLFoot || inSTop || inSBot || inSMid || inSTopLeft || inSBotRight) {
          // Gradient white → accent on text
          const ty = (y - ly) / lh;
          rgb = [
            clamp(lerp(WHITE[0], ACCENT[0], ty * 0.5)),
            clamp(lerp(WHITE[1], ACCENT[1], ty * 0.5)),
            clamp(lerp(WHITE[2], ACCENT[2], ty * 0.5)),
          ];
        }
      }

      const idx = (y * size + x) * 3;
      pixels[idx] = rgb[0];
      pixels[idx + 1] = rgb[1];
      pixels[idx + 2] = rgb[2];
    }
  }
  return pixels;
}

/** Encode a CRC32 checksum */
function crc32(buf) {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c;
  }
  let crc = 0xffffffff;
  for (const byte of buf) crc = table[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** Encode a single PNG chunk */
function chunk(type, data) {
  const typeBytes = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBytes, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBytes, data, crcBuf]);
}

/** Build a valid RGB PNG from raw pixel data */
function encodePNG(width, height, rgbPixels) {
  // PNG signature
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 2;  // color type: RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  // Build filtered scanlines (filter type 0 = None for each row)
  const scanlines = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    const rowOffset = y * (1 + width * 3);
    scanlines[rowOffset] = 0; // filter type: None
    rgbPixels.copy(scanlines, rowOffset + 1, y * width * 3, (y + 1) * width * 3);
  }

  const compressed = deflateSync(scanlines, { level: 6 });

  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", compressed),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// Generate icons
console.log("Generating PWA icons…");

for (const size of [192, 512]) {
  const pixels = Buffer.from(renderIcon(size));
  const png = encodePNG(size, size, pixels);
  const file = path.join(OUT, `icon-${size}.png`);
  writeFileSync(file, png);
  console.log(`  ✓ icon-${size}.png (${(png.length / 1024).toFixed(1)} KB)`);
}

// Maskable icon — same design with slightly more padding (background extends to edges)
const mask512 = Buffer.from(renderIcon(512));
const maskPng = encodePNG(512, 512, mask512);
writeFileSync(path.join(OUT, "icon-512-maskable.png"), maskPng);
console.log("  ✓ icon-512-maskable.png");

// Apple touch icon (180x180)
const apple180 = Buffer.from(renderIcon(180));
writeFileSync(path.join(OUT, "apple-touch-icon.png"), encodePNG(180, 180, apple180));
console.log("  ✓ apple-touch-icon.png");

console.log("Done. Icons written to public/icons/");

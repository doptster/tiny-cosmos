// Generates pixel-art PNG app icons (192 & 512) with no dependencies: a tiny PNG encoder over zlib.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const N = 16; // icon drawn on a 16x16 grid
const pal = { '.': [11, 8, 32], a: [255, 211, 107], b: [255, 155, 61], c: [255, 255, 255], d: [143, 168, 255], e: [197, 140, 255], f: [196, 70, 47] };
const art = [
  '................',
  '..d.........e...',
  '................',
  '......aaaa......',
  '....aaccaaaa....',
  '...acccaaaabb...',
  '...accaaaabbb.d.',
  '..aaaaaaabbbbb..',
  '..aaaaaabbbbbf..',
  '...aaabbbbbbf...',
  '.e.abbbbbbbff...',
  '....bbbbbbff....',
  '......ffff......',
  '..............d.',
  '...d............',
  '................',
];

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
}
function png(size) {
  const scale = size / N;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const ch = art[Math.floor(y / scale)][Math.floor(x / scale)];
      const [r, g, b] = pal[ch] ?? pal['.'];
      const o = y * (size * 3 + 1) + 1 + x * 3;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
for (const s of [192, 512]) writeFileSync(new URL(`../public/icon-${s}.png`, import.meta.url), png(s));
console.log('icons written');

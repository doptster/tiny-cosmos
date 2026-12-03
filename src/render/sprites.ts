// Procedural pixel-art sprite registry.
// Every sprite in the game is requested by name from here, so these code-drawn sprites can later be
// swapped for real PNG sprite sheets without touching game or render code.

type Pattern = { rows: string[]; palette: Record<string, string> };

const P: Record<string, Pattern> = {
  quark: {
    rows: ['..a..', '.aba.', 'abcba', '.aba.', '..a..'],
    palette: { a: '#5b6ee1', b: '#8fa8ff', c: '#ffffff' },
  },
  proton: {
    rows: ['...aa...', '..abba..', '..abba..', '...aa...', '.aa..aa.', 'abbaabba', 'abbaabba', '.aa..aa.'],
    palette: { a: '#b8343f', b: '#ff7a5c' },
  },
  atom: {
    rows: [
      '...aaa...',
      '.aa...aa.',
      'a...b...a',
      'a..bcb..a',
      'a.bcdcb.a',
      'a..bcb..a',
      'a...b...a',
      '.aa...aa.',
      '...aaa...',
    ],
    palette: { a: '#3ec7c7', b: '#2a7fb8', c: '#86e0ff', d: '#ffffff' },
  },
  molecule: {
    rows: [
      '.aa......',
      'abba.....',
      'abba.....',
      '.aac.....',
      '....c.dd.',
      '.....cdeed',
      '......deed',
      '.......dd.',
    ].map((r) => r.padEnd(10, '.').slice(0, 10)),
    palette: { a: '#3fbf5f', b: '#9cf07a', c: '#e8e8e8', d: '#c9a227', e: '#ffe066' },
  },
  dust: {
    rows: [
      '...aaa.....',
      '.aabbbaa...',
      'abbcccbbaa.',
      'abcccccbbba',
      '.abbcccbbba',
      '..aabbbaaa.',
      '....aaa....',
    ],
    palette: { a: '#4a3b5c', b: '#7d6491', c: '#b49fc4' },
  },
  nursery: {
    rows: [
      '....aaaa....',
      '..aabbbbaa..',
      '.abbccccbba.',
      'abccddddccba',
      'abcddeeddcba',
      'abcddeeddcba',
      'abccddddccba',
      '.abbccccbba.',
      '..aabbbbaa..',
      '....aaaa....',
    ],
    palette: { a: '#5a1f5e', b: '#a23b8c', c: '#e0609f', d: '#ffa3c4', e: '#ffffff' },
  },
  pulsar: {
    rows: [
      'a.........a',
      '.a.......a.',
      '..a.....a..',
      '...a.b.a...',
      '....bcb....',
      '...bcdcb...',
      '....bcb....',
      '...a.b.a...',
      '..a.....a..',
      '.a.......a.',
      'a.........a',
    ],
    palette: { a: '#6be0ff', b: '#4d7cff', c: '#b0d4ff', d: '#ffffff' },
  },
  star: {
    rows: ['.a.', 'aba', '.a.'],
    palette: { a: '#ffe9a8', b: '#ffffff' },
  },
  starBig: {
    rows: ['..a..', '..a..', 'aabaa', '..a..', '..a..'],
    palette: { a: '#ffd36b', b: '#ffffff' },
  },
  comet: {
    rows: ['.aaa.', 'abbba', 'abcba', 'abbba', '.aaa.'],
    palette: { a: '#ff9b3d', b: '#ffd36b', c: '#ffffff' },
  },
  pixel: { rows: ['a'], palette: { a: '#ffffff' } },
  energy: {
    rows: ['...aa', '..aa.', '.aaaa', '..aa.', '.aa..', 'aa...'],
    palette: { a: '#ffe066' },
  },
  constant: {
    rows: ['.aaa.', 'a...a', 'a.b.a', 'a...a', '.aaa.'],
    palette: { a: '#c58cff', b: '#ffffff' },
  },
};

/** Shaded pixel circle used for the growing "core" of the universe. */
function circlePattern(r: number, colors: string[]): Pattern {
  const size = r * 2 + 1;
  const rows: string[] = [];
  const keys = 'abcdef';
  for (let y = 0; y < size; y++) {
    let row = '';
    for (let x = 0; x < size; x++) {
      const dx = x - r, dy = y - r;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > r + 0.3) { row += '.'; continue; }
      // light from top-left
      const lx = x - r * 0.6, ly = y - r * 0.6;
      const l = Math.sqrt(lx * lx + ly * ly) / (r * 1.6);
      const idx = Math.min(colors.length - 1, Math.max(0, Math.floor(l * colors.length)));
      row += keys[colors.length - 1 - idx];
    }
    rows.push(row);
  }
  const palette: Record<string, string> = {};
  colors.forEach((c, i) => (palette[keys[colors.length - 1 - i]] = c));
  return { rows, palette };
}

P.core1 = circlePattern(3, ['#fff6d6', '#ffd36b', '#ff9b3d', '#c4462f']);
P.core2 = circlePattern(5, ['#ffffff', '#fff1a8', '#ffc24a', '#ff7f3a', '#b83a2e']);
P.core3 = circlePattern(7, ['#ffffff', '#fff1a8', '#ffc24a', '#ff7f3a', '#d44a2e', '#7a2333']);

const canvasCache = new Map<string, HTMLCanvasElement>();
const urlCache = new Map<string, string>();

export const SPRITE_NAMES = Object.keys(P);

/** Returns a 1:1 canvas for the sprite (each pattern char = 1 pixel). */
export function spriteCanvas(name: string): HTMLCanvasElement {
  const hit = canvasCache.get(name);
  if (hit) return hit;
  const pat = P[name] ?? P.pixel;
  const h = pat.rows.length;
  const w = Math.max(...pat.rows.map((r) => r.length));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  pat.rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const col = pat.palette[ch];
      if (!col) return;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    });
  });
  canvasCache.set(name, c);
  return c;
}

/** Data URL scaled up with nearest-neighbour, for use as an <img> icon in the UI. */
export function spriteURL(name: string, scale = 4): string {
  const key = `${name}@${scale}`;
  const hit = urlCache.get(key);
  if (hit) return hit;
  const src = spriteCanvas(name);
  const c = document.createElement('canvas');
  c.width = src.width * scale;
  c.height = src.height * scale;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0, c.width, c.height);
  const url = c.toDataURL();
  urlCache.set(key, url);
  return url;
}

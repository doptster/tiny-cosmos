// PixiJS "universe view": renders a low-res (160x120) scene scaled up with nearest-neighbour for crisp pixels.
import 'pixi.js/unsafe-eval'; // CSP-safe: avoids new Function() in shader/uniform code paths
// It only reads game state; all changes go through the Game actions.
import { Application, Container, Sprite, Texture, TextureStyle, Circle, Rectangle } from 'pixi.js';
import { spriteCanvas } from './sprites';
import { GENERATORS, type GenId } from '../data/generators';
import { COMET_DURATION } from '../core/events';
import { fmt } from '../core/num';
import type { Game } from '../game';

export const VIEW_W = 160;
export const VIEW_H = 120;

TextureStyle.defaultOptions.scaleMode = 'nearest';

const texCache = new Map<string, Texture>();
function tex(name: string): Texture {
  let t = texCache.get(name);
  if (!t) {
    t = Texture.from(spriteCanvas(name));
    t.source.scaleMode = 'nearest';
    texCache.set(name, t);
  }
  return t;
}

interface Particle { s: Sprite; vx: number; vy: number; life: number; max: number }

// how many orbiters are drawn per generator type
const shown = (owned: number) => (owned <= 0 ? 0 : Math.min(10, Math.ceil(Math.pow(owned, 0.55))));

export async function createUniverse(host: HTMLElement, game: Game): Promise<() => void> {
  const app = new Application();
  await app.init({
    width: VIEW_W,
    height: VIEW_H,
    background: '#0b0820',
    antialias: false,
    resolution: 1,
    roundPixels: true,
    preference: 'webgl',
  });
  const canvas = app.canvas;
  canvas.classList.add('universe-canvas');
  host.prepend(canvas);

  const cx = VIEW_W / 2;
  const cy = VIEW_H / 2;
  const rand = mulberry(7);

  // --- layers
  const bg = new Container();
  const starLayer = new Container();
  const orbitLayer = new Container();
  const coreLayer = new Container();
  const fxLayer = new Container();
  const cometLayer = new Container();
  app.stage.addChild(bg, starLayer, orbitLayer, coreLayer, fxLayer, cometLayer);

  // background dust: faint static pixels
  for (let i = 0; i < 70; i++) {
    const p = new Sprite(tex('pixel'));
    p.x = Math.floor(rand() * VIEW_W);
    p.y = Math.floor(rand() * VIEW_H);
    p.alpha = 0.1 + rand() * 0.25;
    p.tint = rand() < 0.5 ? 0x8fa8ff : 0xc58cff;
    bg.addChild(p);
  }

  // Stars (Stellar era): fixed positions, twinkle
  const starSlots = Array.from({ length: 60 }, () => ({ x: Math.floor(rand() * VIEW_W), y: Math.floor(rand() * VIEW_H), ph: rand() * 6.28, big: rand() < 0.15 }));
  const starSprites: Sprite[] = [];

  // Core
  const core = new Sprite(tex('core1'));
  core.anchor.set(0.5);
  core.position.set(cx, cy);
  coreLayer.addChild(core);

  // Orbiters per generator type
  const orbiters: Record<string, Sprite[]> = {};
  GENERATORS.forEach((g) => (orbiters[g.id] = []));
  const orbitSeeds = Object.fromEntries(GENERATORS.map((g) => [g.id, rand() * 6.28])) as Record<GenId, number>;

  // Comet
  const comet = new Sprite(tex('comet'));
  comet.anchor.set(0.5);
  comet.visible = false;
  comet.eventMode = 'static';
  comet.cursor = 'pointer';
  comet.hitArea = new Circle(0, 0, 14); // generous for thumbs
  cometLayer.addChild(comet);

  const particles: Particle[] = [];
  function burst(x: number, y: number, n: number, tint: number, speed = 40) {
    for (let i = 0; i < n && particles.length < 260; i++) {
      const s = new Sprite(tex('pixel'));
      s.tint = tint;
      s.position.set(x, y);
      fxLayer.addChild(s);
      const a = rand() * Math.PI * 2;
      const v = speed * (0.4 + rand() * 0.6);
      const max = 0.35 + rand() * 0.35;
      particles.push({ s, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: max, max });
    }
  }

  // Floating numbers are DOM spans (sharp pixel font at any screen size)
  const floats = document.createElement('div');
  floats.className = 'floats';
  host.appendChild(floats);
  function floatText(x: number, y: number, text: string, cls = '') {
    if (floats.childElementCount > 14) floats.firstElementChild?.remove();
    const el = document.createElement('span');
    el.className = 'float ' + cls;
    el.textContent = text;
    el.style.left = `${(x / VIEW_W) * 100}%`;
    el.style.top = `${(y / VIEW_H) * 100}%`;
    floats.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }

  // --- input
  app.stage.eventMode = 'static';
  app.stage.hitArea = new Rectangle(0, 0, VIEW_W, VIEW_H);
  app.stage.on('pointerdown', (e) => {
    const { x, y } = e.global;
    const r = game.tap();
    burst(x, y, r.crit ? 14 : 6, r.crit ? 0xffd36b : 0x8fa8ff, r.crit ? 70 : 40);
    floatText(x, y, `+${fmt(r.amount, game.state.settings.notation)}`, r.crit ? 'crit' : '');
    corePulse = 1;
  });
  comet.on('pointerdown', (e) => {
    e.stopPropagation();
    const { x, y } = comet.position;
    const r = game.catchComet();
    if (r) {
      burst(x, y, 24, 0xffb44a, 80);
      floatText(x, y, r.kind === 'boost' ? `x${r.mult}!` : `+${fmt(r.amount, game.state.settings.notation)}`, 'crit');
    }
  });

  // --- frame
  let t = 0;
  let corePulse = 0;
  let tailAcc = 0;
  let lastBigBangs = game.state.bigBangs;
  app.ticker.add((ticker) => {
    const dt = ticker.deltaMS / 1000;
    t += dt;
    const s = game.state;
    const now = Date.now();

    if (s.bigBangs !== lastBigBangs) {
      lastBigBangs = s.bigBangs;
      burst(cx, cy, 120, 0xffd36b, 120);
      burst(cx, cy, 40, 0xffffff, 60);
      const fl = document.createElement('div');
      fl.className = 'flash';
      host.appendChild(fl);
      setTimeout(() => fl.remove(), 900);
    }

    // core grows with total generators owned
    const total = GENERATORS.reduce((a, g) => a + s.gens[g.id], 0);
    core.texture = tex(total >= 150 ? 'core3' : total >= 30 ? 'core2' : 'core1');
    corePulse = Math.max(0, corePulse - dt * 6);
    // whole-pixel bob only (non-integer scaling would blur the pixel art)
    core.y = cy + (Math.sin(t * 2) > 0 ? 0 : 1) - (corePulse > 0.4 ? 1 : 0);

    // stars
    const nStars = s.stellarUnlocked ? Math.min(starSlots.length, Math.ceil(Math.sqrt(s.stars.toNumber()) * 2)) : 0;
    while (starSprites.length < nStars) {
      const slot = starSlots[starSprites.length];
      const sp = new Sprite(tex(slot.big ? 'starBig' : 'star'));
      sp.anchor.set(0.5);
      sp.position.set(slot.x, slot.y);
      starLayer.addChild(sp);
      starSprites.push(sp);
      if (starSprites.length > 1) burst(slot.x, slot.y, 4, 0xffe9a8, 20);
    }
    while (starSprites.length > nStars) starSprites.pop()!.destroy();
    starSprites.forEach((sp, i) => (sp.alpha = 0.55 + 0.45 * Math.sin(t * 1.7 + starSlots[i].ph)));

    // orbiters
    GENERATORS.forEach((g, gi) => {
      const list = orbiters[g.id];
      const want = shown(s.gens[g.id]);
      while (list.length < want) {
        const sp = new Sprite(tex(g.sprite));
        sp.anchor.set(0.5);
        orbitLayer.addChild(sp);
        list.push(sp);
      }
      while (list.length > want) list.pop()!.destroy();
      const radius = 13 + gi * 6.5;
      const speed = (0.7 - gi * 0.07) * (gi % 2 ? -1 : 1);
      list.forEach((sp, i) => {
        const a = orbitSeeds[g.id] + t * speed + (i / list.length) * Math.PI * 2;
        sp.position.set(cx + Math.cos(a) * radius * 1.25, cy + Math.sin(a) * radius * 0.78);
      });
    });

    // comet
    if (s.comet) {
      const p = Math.min(1, (now - s.comet.spawnedAt) / COMET_DURATION);
      const x = s.comet.dir > 0 ? -12 + p * (VIEW_W + 24) : VIEW_W + 12 - p * (VIEW_W + 24);
      const y = s.comet.lane * VIEW_H + Math.sin(p * Math.PI) * 10;
      comet.visible = true;
      comet.position.set(x, y);
      comet.alpha = 0.75 + 0.25 * Math.sin(t * 12);
      tailAcc += dt;
      while (tailAcc > 0.03) {
        tailAcc -= 0.03;
        const pr = new Sprite(tex('pixel'));
        pr.tint = rand() < 0.5 ? 0xff9b3d : 0xffd36b;
        pr.position.set(x - s.comet.dir * 3, y + (rand() - 0.5) * 3);
        fxLayer.addChild(pr);
        particles.push({ s: pr, vx: -s.comet.dir * 8, vy: (rand() - 0.5) * 4, life: 0.6, max: 0.6 });
      }
    } else {
      comet.visible = false;
    }

    // particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.s.destroy();
        particles.splice(i, 1);
        continue;
      }
      p.s.x += p.vx * dt;
      p.s.y += p.vy * dt;
      p.vx *= 0.95;
      p.vy *= 0.95;
      p.s.alpha = p.life / p.max;
    }
  });

  return () => {
    floats.remove();
    app.destroy(true, { children: true });
  };
}

function mulberry(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

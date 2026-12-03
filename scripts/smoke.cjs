// End-to-end smoke test on an iPhone-sized viewport. Run `npm run preview` first, then:
//   node scripts/smoke.cjs [url] [screenshotDir]
const { chromium, devices } = require('playwright');
const path = require('path');
const fs = require('fs');

const URL = process.argv[2] || 'http://localhost:4173/';
const OUT = process.argv[3] || path.join(__dirname, '..', 'screenshots');
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) fails.push(msg); };

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto(URL);
  await page.waitForSelector('.universe-canvas', { timeout: 15000 });
  await sleep(500);
  const energy = async () => page.$eval('[data-testid=energy]', (e) => e.textContent);
  check((await energy()) === '0', 'starts with 0 energy');

  // tap the universe 20 times
  const box = await page.locator('.universe-canvas').boundingBox();
  for (let i = 0; i < 20; i++) await page.touchscreen.tap(box.x + box.width * (0.3 + (i % 5) * 0.1), box.y + box.height * 0.7);
  await sleep(200);
  check(Number(await energy()) >= 20, `tapping earns energy (${await energy()})`);
  await page.screenshot({ path: path.join(OUT, '1-tapping.png') });

  // buy first generator
  const buy = page.locator('[data-testid=gen-quark] button.buy');
  await buy.tap();
  await sleep(1200);
  const owned = await page.$eval('[data-testid=gen-quark] .owned', (e) => e.textContent);
  check(owned === '1', 'bought a Quark Spark');
  check((await page.$eval('[data-testid=rate]', (e) => e.textContent)).startsWith('0.1'), 'income is 0.1/s');

  // upgrades tab appears after 20 taps
  await page.getByTestId('tab-upgrades').tap();
  check(await page.getByTestId('upg-tap1').isVisible(), 'Static Fingers upgrade unlocked');
  await page.getByTestId('tab-gens').tap();

  // reload: save restored
  await page.evaluate(() => window.__game.save());
  await page.reload();
  await page.waitForSelector('.universe-canvas');
  await sleep(300);
  check((await page.$eval('[data-testid=gen-quark] .owned', (e) => e.textContent)) === '1', 'save restored after reload');

  // mid-game state for screenshots: inject a richer universe
  await page.evaluate(() => {
    const g = window.__game;
    const s = g.state;
    Object.assign(s.gens, { quark: 45, proton: 40, atom: 30, molecule: 22, dust: 15, nursery: 6, pulsar: 0 });
    s.stellarUnlocked = true;
    s.stars = s.stars.add(400);
    s.energy = s.energy.add(3.2e6);
    s.lifetimeEnergy = s.lifetimeEnergy.add(4e7);
    s.stats.taps = 600;
    s.nextCometAt = s.time; // spawn a comet now
    g.save();
  });
  await sleep(1500);
  await page.screenshot({ path: path.join(OUT, '2-midgame.png') });
  // catch the comet by tapping its position
  const cometPos = await page.evaluate(() => {
    const c = window.__game.state.comet;
    if (!c) return null;
    const p = Math.min(1, (Date.now() - c.spawnedAt) / 9000);
    const x = c.dir > 0 ? -12 + p * 184 : 172 - p * 184;
    const y = c.lane * 120 + Math.sin(p * Math.PI) * 10;
    return { x, y };
  });
  check(!!cometPos, 'comet spawned');
  if (cometPos) {
    const b = await page.locator('.universe-canvas').boundingBox();
    await page.touchscreen.tap(b.x + (cometPos.x / 160) * b.width, b.y + (cometPos.y / 120) * b.height);
    await sleep(300);
    check(await page.evaluate(() => window.__game.state.stats.comets === 1), 'comet caught by tapping it');
    await page.screenshot({ path: path.join(OUT, '3-comet.png') });
  }

  await page.getByTestId('tab-upgrades').tap();
  await sleep(200);
  await page.screenshot({ path: path.join(OUT, '4-upgrades.png') });

  // prestige panel
  await page.evaluate(() => { const s = window.__game.state; s.lifetimeEnergy = s.lifetimeEnergy.add(1.5e12); });
  await page.getByTestId('tab-cosmos').tap();
  await sleep(300);
  await page.screenshot({ path: path.join(OUT, '5-cosmos.png') });
  await page.getByTestId('bigbang').tap();
  await page.getByText('Yes, BANG!').tap();
  await sleep(300);
  check(await page.evaluate(() => window.__game.state.bigBangs === 1 && window.__game.state.constants > 0), 'Big Bang grants Constants');
  await page.screenshot({ path: path.join(OUT, '6-after-bigbang.png'), fullPage: false });

  // offline: pretend we left 2 hours ago
  await page.evaluate(() => {
    const g = window.__game;
    g.state.gens.proton = 10;
    g.state.time -= 2 * 3600 * 1000;
    g.save();
  });
  // stop the live game so it doesn't overwrite the backdated save, then reload
  await page.evaluate(() => { window.__game.stop(); window.removeEventListener('pagehide', window.__game.save); window.__game.save = () => {}; });
  await page.reload();
  await page.waitForSelector('[data-testid=offline-modal]', { timeout: 5000 }).catch(() => {});
  check(await page.getByTestId('offline-modal').isVisible(), 'offline modal shows after a 2h absence');
  await page.screenshot({ path: path.join(OUT, '7-offline.png') });

  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await browser.close();
  console.log(fails.length ? `\n${fails.length} FAILED` : '\nALL PASSED');
  process.exit(fails.length ? 1 : 0);
})();

# Tiny Cosmos

A mobile-first pixel-art idle game: grow a universe from a single quark into stars, then trigger a **Big Bang** to earn permanent Constants.

**Stack:** Vite + TypeScript + React (UI) · PixiJS v8 (pixel-art universe view) · break_eternity.js (huge numbers) · Vitest.

## Run locally

```bash
npm install
npm run dev        # dev server (open on your phone via the LAN URL)
npm test           # unit tests
npm run build      # production build -> dist/
npm run sim        # balance simulator: time to each unlock / first Big Bang
```

## Project layout

- `src/core/` – pure game logic (economy, tick loop, prestige, offline, events, saves). No DOM.
- `src/data/` – **all balance numbers** (generators, upgrades, eras, perks). Tune here.
- `src/render/` – PixiJS scene + procedural pixel sprite registry (swap in PNG sprite sheets later via `sprites.ts`).
- `src/ui/` – React components. `src/game.ts` – store, real-time loop, autosave.
- `scripts/` – `sim.ts` (balance bot), `smoke.cjs` (Playwright mobile e2e), `make-icons.mjs`.

## CI / deploy

GitHub Actions (`.github/workflows/ci.yml`) runs tests, build, balance sim and a mobile Playwright smoke test on every push, uploads screenshots, and deploys `main` to GitHub Pages.

## Roadmap ideas

Planetary → Life → Civilization eras, a second prestige layer, achievements, sound, real sprite art, Capacitor wrap for iOS/Android.

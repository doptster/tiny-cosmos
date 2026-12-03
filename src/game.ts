// The game store: owns the state, runs the real-time loop, autosaves, and exposes actions to the UI.
import { initialState, type GameState, type BuyAmount } from './core/state';
import { tick, TICK_MS, type GameEvent } from './core/loop';
import { applyOffline, OFFLINE_MIN_MS, type OfflineReport } from './core/offline';
import { buyGenerator, buyUpgrade, tap as doTap } from './core/economy';
import { bigBang, buyPerk } from './core/prestige';
import { catchComet, claimAnomaly, type CometReward } from './core/events';
import { serialize, deserialize, exportSave, importSave, SAVE_KEY } from './core/save';
import { browserStorage, type Storage } from './core/storage';
import { fmt, fmtTime, type Notation } from './core/num';
import type { GenId } from './data/generators';
import type { PerkId } from './data/constants';

export interface Toast {
  id: number;
  text: string;
  kind: 'info' | 'good' | 'era';
}

const AUTOSAVE_MS = 15_000;

export class Game {
  state: GameState;
  /** Bumped on every change; React subscribes to it. */
  rev = 0;
  toasts: Toast[] = [];
  offlineReport: OfflineReport | null = null;
  private listeners = new Set<() => void>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastSave = 0;
  private toastId = 0;

  constructor(private storage: Storage = browserStorage()) {
    this.state = this.load();
  }

  // ---------- lifecycle ----------

  private load(): GameState {
    const now = Date.now();
    const raw = this.storage.get(SAVE_KEY);
    if (!raw) return initialState(now);
    try {
      const s = deserialize(raw, now);
      this.state = s;
      this.catchUp(now);
      return s;
    } catch (e) {
      console.error('Could not load save, starting fresh', e);
      this.storage.set(SAVE_KEY + '-broken-' + now, raw);
      return initialState(now);
    }
  }

  /** Handles long gaps: page reopened, phone slept, tab in background. */
  private catchUp(now: number) {
    const report = applyOffline(this.state, now);
    if (report) {
      this.handleEvents(report.events);
      if (report.energyGained.gt(0)) this.offlineReport = report;
    }
  }

  start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.step(), TICK_MS);
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('pagehide', this.save);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('pagehide', this.save);
  }

  private onVisibility = () => {
    if (document.hidden) this.save();
    else this.step();
  };

  private step() {
    const now = Date.now();
    const dt = now - this.state.time;
    if (dt >= OFFLINE_MIN_MS) {
      this.catchUp(now);
    } else if (dt > 0) {
      this.handleEvents(tick(this.state, dt));
    }
    if (now - this.lastSave > AUTOSAVE_MS) this.save();
    this.emit();
  }

  save = () => {
    try {
      this.storage.set(SAVE_KEY, serialize(this.state));
      this.lastSave = Date.now();
    } catch (e) {
      console.error('save failed', e);
    }
  };

  // ---------- subscription ----------

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  };
  getRev = () => this.rev;
  private emit() {
    this.rev++;
    this.listeners.forEach((l) => l());
  }

  // ---------- toasts ----------

  toast(text: string, kind: Toast['kind'] = 'info') {
    const t = { id: ++this.toastId, text, kind };
    this.toasts = [...this.toasts.slice(-3), t];
    setTimeout(() => {
      this.toasts = this.toasts.filter((x) => x.id !== t.id);
      this.emit();
    }, kind === 'era' ? 5000 : 2800);
    this.emit();
  }

  private handleEvents(events: GameEvent[]) {
    for (const e of events) if (e.type === 'era') this.toast(`${e.name}! ${e.blurb}`, 'era');
  }

  // ---------- actions ----------

  tap() {
    const r = doTap(this.state);
    this.emit();
    return r;
  }

  buyGen(id: GenId, amount: BuyAmount = this.state.settings.buyAmount) {
    const n = buyGenerator(this.state, id, amount);
    if (n) this.emit();
    return n;
  }

  buyUpgrade(id: string) {
    const ok = buyUpgrade(this.state, id);
    if (ok) this.emit();
    return ok;
  }

  catchComet(): CometReward | null {
    const r = catchComet(this.state);
    if (r) {
      if (r.kind === 'boost') this.toast(`Comet! x${r.mult} production for ${fmtTime(r.ms)}`, 'good');
      else this.toast(`Comet! +${fmt(r.amount, this.state.settings.notation)} energy`, 'good');
      this.emit();
    }
    return r;
  }

  claimAnomaly() {
    if (claimAnomaly(this.state, Date.now())) {
      this.toast('Daily Anomaly: x3 production for 15 minutes!', 'good');
      this.save();
      this.emit();
    }
  }

  bigBang() {
    const gain = bigBang(this.state);
    if (gain) {
      this.toast(`BIG BANG! +${gain} Constants`, 'era');
      this.save();
      this.emit();
    }
    return gain;
  }

  buyPerk(id: PerkId) {
    const ok = buyPerk(this.state, id);
    if (ok) {
      this.save();
      this.emit();
    }
    return ok;
  }

  setNotation(n: Notation) {
    this.state.settings.notation = n;
    this.emit();
  }

  setBuyAmount(a: BuyAmount) {
    this.state.settings.buyAmount = a;
    this.emit();
  }

  dismissOffline() {
    this.offlineReport = null;
    this.emit();
  }

  exportSave() {
    return exportSave(this.state);
  }

  importSave(text: string) {
    const s = importSave(text, Date.now());
    this.state = s;
    this.catchUp(Date.now());
    this.save();
    this.emit();
  }

  hardReset() {
    this.state = initialState(Date.now());
    this.offlineReport = null;
    this.save();
    this.emit();
  }
}

export const game = new Game();
// handy for debugging / tests in the browser console
(globalThis as any).__game = game;

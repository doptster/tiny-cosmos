// Versioned saves with a migration chain. Saves are JSON; exports are base64 of that JSON.
import { D } from './num';
import { initialState, SAVE_VERSION, DECIMAL_KEYS, type GameState } from './state';

export const SAVE_KEY = 'tiny-cosmos-save';

interface SaveFile {
  version: number;
  savedAt: number;
  state: Record<string, unknown>;
}

/** migrations[n] upgrades a raw state from version n to n+1. Add one whenever the shape changes. */
const migrations: Record<number, (raw: Record<string, any>) => Record<string, any>> = {
  // v0 (pre-release) stored upgrades as an array of ids
  0: (raw) => ({ ...raw, upgrades: Array.isArray(raw.upgrades) ? Object.fromEntries(raw.upgrades.map((id: string) => [id, true])) : raw.upgrades }),
};

export function serialize(s: GameState, now = Date.now()): string {
  const state: Record<string, unknown> = { ...s };
  for (const k of DECIMAL_KEYS) state[k] = s[k].toString();
  return JSON.stringify({ version: SAVE_VERSION, savedAt: now, state } satisfies SaveFile);
}

export function deserialize(json: string, now = Date.now()): GameState {
  const file = JSON.parse(json) as SaveFile;
  if (!file || typeof file !== 'object' || typeof file.state !== 'object') throw new Error('Not a Tiny Cosmos save');
  let raw = file.state as Record<string, any>;
  let v = typeof file.version === 'number' ? file.version : 0;
  if (v > SAVE_VERSION) throw new Error('Save is from a newer version of the game');
  while (v < SAVE_VERSION) {
    const m = migrations[v];
    if (m) raw = m(raw);
    v++;
  }
  const base = initialState(now);
  const merged: any = { ...base, ...raw };
  // deep-merge nested records so newly added fields get defaults
  merged.gens = { ...base.gens, ...(raw.gens ?? {}) };
  merged.stats = { ...base.stats, ...(raw.stats ?? {}) };
  merged.settings = { ...base.settings, ...(raw.settings ?? {}) };
  merged.perks = { ...(raw.perks ?? {}) };
  merged.upgrades = { ...(raw.upgrades ?? {}) };
  merged.boosts = Array.isArray(raw.boosts) ? raw.boosts : [];
  for (const k of DECIMAL_KEYS) merged[k] = D(raw[k] ?? 0);
  if (typeof merged.time !== 'number' || !isFinite(merged.time)) merged.time = now;
  return merged as GameState;
}

const toB64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const fromB64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.trim()), (c) => c.charCodeAt(0)));

export const exportSave = (s: GameState): string => toB64(serialize(s));
export const importSave = (text: string, now = Date.now()): GameState => deserialize(fromB64(text), now);

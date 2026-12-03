// Storage adapter: localStorage today, Capacitor Preferences (native) later.
export interface Storage {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

export function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return { get: (k) => m.get(k) ?? null, set: (k, v) => void m.set(k, v), remove: (k) => void m.delete(k) };
}

/** Uses localStorage when it works (it can throw in sandboxed iframes / private mode). */
export function browserStorage(): Storage {
  try {
    const t = '__tc_test__';
    window.localStorage.setItem(t, '1');
    window.localStorage.removeItem(t);
    return {
      get: (k) => window.localStorage.getItem(k),
      set: (k, v) => window.localStorage.setItem(k, v),
      remove: (k) => window.localStorage.removeItem(k),
    };
  } catch {
    console.warn('localStorage unavailable; progress will not persist');
    return memoryStorage();
  }
}

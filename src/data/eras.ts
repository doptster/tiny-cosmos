import type { EraId } from './generators';

export interface EraDef {
  id: EraId;
  name: string;
  /** Lifetime energy (this universe) needed to unlock */
  unlockAt: number;
  blurb: string;
}

export const ERAS: EraDef[] = [
  { id: 'quantum', name: 'Quantum Era', unlockAt: 0, blurb: 'Everything starts small.' },
  { id: 'stellar', name: 'Stellar Era', unlockAt: 5e5, blurb: 'Dust collapses. The first Stars ignite!' },
];
// Later eras (ideas for the 1-month curve): Planetary, Life, Civilization, Galactic.

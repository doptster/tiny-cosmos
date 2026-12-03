import { useSyncExternalStore } from 'react';
import { game } from '../game';

/** Re-renders the caller whenever the game state changes (about 10x per second). */
export function useGame() {
  useSyncExternalStore(game.subscribe, game.getRev);
  return game;
}

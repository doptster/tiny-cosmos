import { memo, useEffect, useRef } from 'react';
import { createUniverse } from '../render/universe';
import { game } from '../game';

/** Hosts the PixiJS canvas. Memoised: never re-renders with the 10 fps UI updates. */
export const UniverseView = memo(function UniverseView() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let dispose: (() => void) | null = null;
    let cancelled = false;
    createUniverse(ref.current!, game)
      .then((d) => (cancelled ? d() : (dispose = d)))
      .catch((e) => console.error('Universe renderer failed', e));
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);
  return <div className="universe" ref={ref} data-testid="universe" />;
});

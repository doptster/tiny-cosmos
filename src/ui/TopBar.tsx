import { useGame } from './useGame';
import { energyPerSec, boostMult } from '../core/economy';
import { fmt, fmtClock, fmtInt } from '../core/num';
import { Icon } from './Icon';

export function TopBar() {
  const g = useGame();
  const s = g.state;
  const n = s.settings.notation;
  const now = Date.now();
  const boosts = s.boosts.filter((b) => b.endsAt > now);
  return (
    <header className="topbar">
      <div className="energy-row">
        <Icon name="energy" scale={3} />
        <span className="energy" data-testid="energy">{fmt(s.energy, n)}</span>
      </div>
      <div className="rate" data-testid="rate">
        {fmt(energyPerSec(s), n)} /s
        {boostMult(s, now) > 1 && <span className="boosted"> (x{fmt(boostMult(s, now))})</span>}
      </div>
      <div className="sub-row">
        {s.stellarUnlocked && (
          <span className="chip"><Icon name="star" scale={2} /> {fmt(s.stars, n)} stars</span>
        )}
        {s.constantsEarned > 0 && (
          <span className="chip"><Icon name="constant" scale={2} /> {fmtInt(s.constants)}</span>
        )}
        {boosts.map((b) => (
          <span key={b.source} className={'chip boost ' + b.source}>
            {b.source === 'comet' ? '☄' : '✦'} x{b.mult} {fmtClock(b.endsAt - now)}
          </span>
        ))}
      </div>
    </header>
  );
}

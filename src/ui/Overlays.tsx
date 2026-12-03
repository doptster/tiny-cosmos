import { useGame } from './useGame';
import { fmt, fmtTime } from '../core/num';
import { Icon } from './Icon';

export function OfflineModal() {
  const g = useGame();
  const r = g.offlineReport;
  if (!r) return null;
  const n = g.state.settings.notation;
  const capped = r.simulatedMs < r.awayMs;
  return (
    <div className="modal-back" onClick={() => g.dismissOffline()}>
      <div className="modal" onClick={(e) => e.stopPropagation()} data-testid="offline-modal">
        <h3>While you were away…</h3>
        <p className="muted">You were gone for {fmtTime(r.awayMs)}.</p>
        <p className="big-gain"><Icon name="energy" scale={3} /> +{fmt(r.energyGained, n)}</p>
        {r.starsGained.gt(0) && <p><Icon name="star" scale={2} /> +{fmt(r.starsGained, n)} stars</p>}
        {capped && <p className="muted">Your universe only grows for {fmtTime(r.simulatedMs)} while you're away. Check in more often, or get the Deep Sleep perk.</p>}
        <button className="action" onClick={() => g.dismissOffline()}>Collect</button>
      </div>
    </div>
  );
}

export function Toasts() {
  const g = useGame();
  return (
    <div className="toasts">
      {g.toasts.map((t) => (
        <div key={t.id} className={'toast ' + t.kind}>{t.text}</div>
      ))}
    </div>
  );
}

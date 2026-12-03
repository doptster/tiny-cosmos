import { useState } from 'react';
import { useGame } from './useGame';
import { canBigBang, pendingConstants, nextConstantAt, perkCost, perkState } from '../core/prestige';
import { constantsBonus } from '../core/economy';
import { anomalyAvailable } from '../core/events';
import { PERKS, BIG_BANG_MIN } from '../data/constants';
import { ERAS } from '../data/eras';
import { fmt, fmtInt, fmtTime } from '../core/num';
import { perkLevel } from '../core/state';
import { Icon } from './Icon';

export function PrestigePanel() {
  const g = useGame();
  const s = g.state;
  const n = s.settings.notation;
  const [confirm, setConfirm] = useState(false);
  const pending = pendingConstants(s);
  const era = s.stellarUnlocked ? ERAS[1] : ERAS[0];
  const anomaly = anomalyAvailable(s, Date.now());
  const progress = Math.min(1, s.lifetimeEnergy.toNumber() / BIG_BANG_MIN);

  return (
    <section className="panel">
      <div className="card">
        <h3>{era.name}</h3>
        <p className="muted">{era.blurb} This universe is {fmtTime(s.time - s.stats.runStartedAt)} old.</p>
      </div>

      <div className={'card' + (anomaly ? ' glow' : '')}>
        <h3>✦ Daily Anomaly</h3>
        <p className="muted">Once per day: x3 production for 15 minutes.</p>
        <button className="action" disabled={!anomaly} onClick={() => g.claimAnomaly()} data-testid="anomaly">
          {anomaly ? 'Claim' : 'Come back tomorrow'}
        </button>
      </div>

      <div className={'card bigbang' + (canBigBang(s) ? ' glow' : '')}>
        <h3>💥 Big Bang</h3>
        {pending > 0 ? (
          <>
            <p>Collapse this universe and start over for <b>+{pending} Constants</b>.</p>
            <p className="muted">Next Constant at {fmt(nextConstantAt(s), n)} lifetime energy.</p>
            {!confirm ? (
              <button className="action danger" onClick={() => setConfirm(true)} data-testid="bigbang">Big Bang</button>
            ) : (
              <div className="confirm">
                <p>All matter, upgrades and stars reset. Constants and perks stay forever.</p>
                <button className="action danger" onClick={() => { g.bigBang(); setConfirm(false); }}>Yes, BANG!</button>
                <button className="action" onClick={() => setConfirm(false)}>Not yet</button>
              </div>
            )}
          </>
        ) : (
          <>
            <p className="muted">Reach {fmt(BIG_BANG_MIN, n)} lifetime energy in this universe.</p>
            <div className="bar big"><div style={{ width: `${progress * 100}%` }} /><span>{fmt(s.lifetimeEnergy, n)} / {fmt(BIG_BANG_MIN, n)}</span></div>
          </>
        )}
      </div>

      {s.constantsEarned > 0 && (
        <div className="card">
          <h3><Icon name="constant" scale={2} /> Constants: {fmtInt(s.constants)}</h3>
          <p className="muted">Unspent Constants boost production by +{Math.round((constantsBonus(s) - 1) * 100)}%. Spend them on permanent perks:</p>
          {PERKS.map((p) => {
            const st = perkState(s, p.id);
            const lvl = perkLevel(s, p.id);
            const cost = perkCost(p.id, lvl);
            return (
              <div className={'row perk ' + st} key={p.id}>
                <div className="row-main">
                  <div className="row-title">{p.name} <span className="owned">{lvl}/{p.maxLevel}</span></div>
                  <div className="row-desc">{st === 'locked' ? `Requires ${PERKS.find((x) => x.id === p.requires)?.name}` : p.desc(lvl)}</div>
                </div>
                {st !== 'maxed' ? (
                  <button className="buy" disabled={st !== 'available' || s.constants < cost} onClick={() => g.buyPerk(p.id)}>
                    <span>Buy</span>
                    <span className="cost"><Icon name="constant" scale={2} />{cost}</span>
                  </button>
                ) : (
                  <span className="maxed">MAX</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

import { useGame } from './useGame';
import { GENERATORS } from '../data/generators';
import { costFor, buyCount, genProduction, isGenVisible, nextMilestone, upgradeModifiers, permanentGlobalMult, boostMult } from '../core/economy';
import { fmt, fmtInt } from '../core/num';
import type { BuyAmount } from '../core/state';
import { Icon } from './Icon';

const AMOUNTS: BuyAmount[] = [1, 10, 'max'];

export function GeneratorList() {
  const g = useGame();
  const s = g.state;
  const n = s.settings.notation;
  const mods = upgradeModifiers(s);
  const global = permanentGlobalMult(s, mods) * boostMult(s);
  const visible = GENERATORS.filter((d) => isGenVisible(s, d.id));
  const nextLocked = GENERATORS.find((d) => !isGenVisible(s, d.id) && (d.era === 'quantum' || s.stellarUnlocked));

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Matter</h2>
        <div className="seg">
          {AMOUNTS.map((a) => (
            <button key={a} className={s.settings.buyAmount === a ? 'on' : ''} onClick={() => g.setBuyAmount(a)}>
              {a === 'max' ? 'Max' : `x${a}`}
            </button>
          ))}
        </div>
      </div>
      {visible.map((d) => {
        const owned = s.gens[d.id];
        const count = buyCount(s, d.id, s.settings.buyAmount);
        const cost = costFor(d.id, owned, count);
        const afford = s.energy.gte(cost);
        const prod = genProduction(s, d.id, mods, global);
        const ms = nextMilestone(owned);
        return (
          <div className="row gen" key={d.id} data-testid={`gen-${d.id}`}>
            <div className="gen-icon"><Icon name={d.sprite} scale={3} /></div>
            <div className="row-main">
              <div className="row-title">
                {d.name} <span className="owned">{fmtInt(owned)}</span>
              </div>
              <div className="row-desc">
                {owned > 0 ? `${fmt(prod, n)}/s total` : d.desc}
                {d.starProd && s.stellarUnlocked && owned > 0 ? ' · makes Stars' : ''}
              </div>
              {ms && owned > 0 && (
                <div className="bar" title={`x2 at ${ms}`}>
                  <div style={{ width: `${(owned / ms) * 100}%` }} />
                  <span>x2 at {ms}</span>
                </div>
              )}
            </div>
            <button className="buy" disabled={!afford} onClick={() => g.buyGen(d.id)}>
              <span>Buy {count > 1 || s.settings.buyAmount !== 1 ? `x${count}` : ''}</span>
              <span className="cost"><Icon name="energy" scale={2} />{fmt(cost, n)}</span>
            </button>
          </div>
        );
      })}
      {nextLocked && (
        <div className="row locked">
          <div className="gen-icon">?</div>
          <div className="row-main">
            <div className="row-title">???</div>
            <div className="row-desc">Reach {fmt(nextLocked.baseCost * 0.5, n)} energy to discover</div>
          </div>
        </div>
      )}
      {!s.stellarUnlocked && <p className="hint">Something stirs at 500K lifetime energy…</p>}
    </section>
  );
}

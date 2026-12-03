import { useGame } from './useGame';
import { availableUpgrades } from '../core/economy';
import { UPGRADES } from '../data/upgrades';
import { fmt } from '../core/num';
import { Icon } from './Icon';

export function UpgradeList() {
  const g = useGame();
  const s = g.state;
  const n = s.settings.notation;
  const list = availableUpgrades(s);
  const owned = Object.keys(s.upgrades).length;
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Upgrades</h2>
        <span className="muted">{owned}/{UPGRADES.length}</span>
      </div>
      {list.length === 0 && <p className="hint">No upgrades right now. Buy more matter and keep tapping!</p>}
      {list.map((u) => {
        const afford = s.energy.gte(u.cost);
        return (
          <div className="row" key={u.id} data-testid={`upg-${u.id}`}>
            <div className="row-main">
              <div className="row-title">{u.name}</div>
              <div className="row-desc">{u.desc}</div>
            </div>
            <button className="buy" disabled={!afford} onClick={() => g.buyUpgrade(u.id)}>
              <span>Buy</span>
              <span className="cost"><Icon name="energy" scale={2} />{fmt(u.cost, n)}</span>
            </button>
          </div>
        );
      })}
    </section>
  );
}

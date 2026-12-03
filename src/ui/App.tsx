import { useState } from 'react';
import { useGame } from './useGame';
import { TopBar } from './TopBar';
import { UniverseView } from './UniverseView';
import { GeneratorList } from './GeneratorList';
import { UpgradeList } from './UpgradeList';
import { PrestigePanel } from './PrestigePanel';
import { SettingsPanel } from './SettingsPanel';
import { Tabs, type TabId } from './Tabs';
import { OfflineModal, Toasts } from './Overlays';
import { availableUpgrades } from '../core/economy';
import { canBigBang } from '../core/prestige';
import { anomalyAvailable } from '../core/events';

export function App() {
  const g = useGame();
  const [tab, setTab] = useState<TabId>('gens');
  const s = g.state;
  const badges = {
    upgrades: availableUpgrades(s).some((u) => s.energy.gte(u.cost)),
    cosmos: canBigBang(s) || anomalyAvailable(s, Date.now()),
  };
  return (
    <div className="app">
      <TopBar />
      <UniverseView />
      <main className="content">
        {tab === 'gens' && <GeneratorList />}
        {tab === 'upgrades' && <UpgradeList />}
        {tab === 'cosmos' && <PrestigePanel />}
        {tab === 'settings' && <SettingsPanel />}
      </main>
      <Tabs tab={tab} setTab={setTab} badges={badges} />
      <Toasts />
      <OfflineModal />
    </div>
  );
}

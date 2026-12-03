export type TabId = 'gens' | 'upgrades' | 'cosmos' | 'settings';

const TABS: { id: TabId; label: string }[] = [
  { id: 'gens', label: 'Matter' },
  { id: 'upgrades', label: 'Upgrades' },
  { id: 'cosmos', label: 'Cosmos' },
  { id: 'settings', label: 'More' },
];

export function Tabs({ tab, setTab, badges }: { tab: TabId; setTab: (t: TabId) => void; badges: Partial<Record<TabId, boolean>> }) {
  return (
    <nav className="tabs">
      {TABS.map((t) => (
        <button key={t.id} className={'tab' + (t.id === tab ? ' active' : '')} onClick={() => setTab(t.id)} data-testid={`tab-${t.id}`}>
          {t.label}
          {badges[t.id] && <span className="badge" />}
        </button>
      ))}
    </nav>
  );
}

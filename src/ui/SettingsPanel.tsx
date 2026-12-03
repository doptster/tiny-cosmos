import { useState } from 'react';
import { useGame } from './useGame';
import { fmt, fmtTime, fmtInt } from '../core/num';
import { offlineCapMs } from '../core/offline';

export function SettingsPanel() {
  const g = useGame();
  const s = g.state;
  const [exported, setExported] = useState('');
  const [importText, setImportText] = useState('');
  const [msg, setMsg] = useState('');
  const [resetStep, setResetStep] = useState(0);

  return (
    <section className="panel">
      <div className="card">
        <h3>Numbers</h3>
        <div className="seg">
          <button className={s.settings.notation === 'short' ? 'on' : ''} onClick={() => g.setNotation('short')}>1.5M</button>
          <button className={s.settings.notation === 'sci' ? 'on' : ''} onClick={() => g.setNotation('sci')}>1.5e6</button>
        </div>
      </div>

      <div className="card">
        <h3>Stats</h3>
        <ul className="stats">
          <li>Play time <b>{fmtTime(s.stats.playMs)}</b></li>
          <li>Taps <b>{fmtInt(s.stats.taps)}</b></li>
          <li>Comets caught <b>{fmtInt(s.stats.comets)}</b></li>
          <li>Big Bangs <b>{s.bigBangs}</b></li>
          <li>Energy, all time <b>{fmt(s.totalEnergy, s.settings.notation)}</b></li>
          <li>Offline cap <b>{fmtTime(offlineCapMs(s))}</b></li>
        </ul>
      </div>

      <div className="card">
        <h3>Save</h3>
        <p className="muted">The game saves automatically. Copy this code to move your progress to another device.</p>
        <button className="action" onClick={() => { g.save(); setExported(g.exportSave()); }}>Export save</button>
        {exported && (
          <>
            <textarea readOnly value={exported} onFocus={(e) => e.currentTarget.select()} />
            <button className="action" onClick={() => navigator.clipboard?.writeText(exported).then(() => setMsg('Copied!'), () => setMsg('Select and copy the text above'))}>Copy</button>
          </>
        )}
        <textarea placeholder="Paste a save code here" value={importText} onChange={(e) => setImportText(e.target.value)} />
        <button className="action" disabled={!importText.trim()} onClick={() => {
          try { g.importSave(importText); setMsg('Save loaded!'); setImportText(''); } catch (e) { setMsg('That save code did not work: ' + (e as Error).message); }
        }}>Import save</button>
        {msg && <p className="muted">{msg}</p>}
      </div>

      <div className="card">
        <h3>Danger zone</h3>
        {resetStep === 0 && <button className="action danger" onClick={() => setResetStep(1)}>Hard reset</button>}
        {resetStep === 1 && <button className="action danger" onClick={() => setResetStep(2)}>Really? Everything is lost.</button>}
        {resetStep === 2 && <button className="action danger" onClick={() => { g.hardReset(); setResetStep(0); }}>Yes, erase my universe</button>}
        {resetStep > 0 && <button className="action" onClick={() => setResetStep(0)}>Cancel</button>}
      </div>
      <p className="hint">Tiny Cosmos v0.1 · prototype</p>
    </section>
  );
}

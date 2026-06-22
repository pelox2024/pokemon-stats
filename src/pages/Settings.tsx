import { useState } from 'react';
import { useApp } from '../store/AppContext';
import { PageHeader, Banner } from '../components/ui';
import { Segmented } from '../components/inputs';
import { saveSettings, clearAllData } from '../db/db';
import { GAME_MODES, MATCH_FORMATS } from '../lib/constants';
import type { AppSettings } from '../types';

export function Settings() {
  const { settings, matches } = useApp();
  const [msg, setMsg] = useState('');
  const [confirmText, setConfirmText] = useState('');

  const update = async (patch: Partial<AppSettings>) => {
    await saveSettings(patch);
  };

  async function wipe() {
    if (confirmText !== 'DELETE') {
      setMsg('Type DELETE to confirm.');
      return;
    }
    await clearAllData();
    setConfirmText('');
    setMsg('All data deleted. Default archetypes will be re-seeded.');
  }

  return (
    <>
      <PageHeader title="Settings" subtitle="Preferences, card API and data management." />

      {msg && <Banner tone="info">{msg}</Banner>}

      <div className="card">
        <h3>Statistics</h3>
        <div className="field" style={{ maxWidth: 280 }}>
          <label>Sample-size warning threshold</label>
          <input
            type="number"
            min={1}
            value={settings.sampleSizeThreshold}
            onChange={(e) => update({ sampleSizeThreshold: Math.max(1, Number(e.target.value) || 5) })}
          />
          <span className="hint">Stats based on fewer than this many matches are flagged as “low sample”.</span>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Defaults for new matches</h3>
        <div className="form-grid">
          <div className="field">
            <span className="field-label">Default mode</span>
            <select value={settings.defaultMode} onChange={(e) => update({ defaultMode: e.target.value as AppSettings['defaultMode'] })}>
              {GAME_MODES.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <span className="field-label">Default format</span>
            <Segmented options={MATCH_FORMATS} value={settings.defaultFormat} onChange={(v) => update({ defaultFormat: v })} />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Card API</h3>
        <p className="muted small">
          Optional. The app is fully functional without any API. No secret keys are bundled. If a
          provider requires a key or hits CORS limits, calls stay disabled and your manual data is
          untouched.
        </p>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={settings.apiEnabled}
            onChange={(e) => update({ apiEnabled: e.target.checked })}
          />
          Enable live card lookups
        </label>
        <div className="field" style={{ maxWidth: 280, marginTop: 10 }}>
          <span className="field-label">Provider</span>
          <Segmented
            options={[
              { value: 'tcgdex', label: 'TCGdex' },
              { value: 'scrydex', label: 'ScryDex' },
            ]}
            value={settings.apiProvider === 'none' ? 'tcgdex' : settings.apiProvider}
            onChange={(v) => update({ apiProvider: v as AppSettings['apiProvider'] })}
          />
          <span className="hint">
            TCGdex is keyless and works out of the box. ScryDex requires credentials (not stored in
            this build).
          </span>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16, borderColor: 'rgba(248,114,114,0.35)' }}>
        <h3 style={{ color: 'var(--bad)' }}>Danger zone</h3>
        <p className="muted small">
          Permanently delete <strong>all</strong> local data ({matches.length} matches and every deck,
          version, session and archetype). This cannot be undone — export a backup first.
        </p>
        <div className="row" style={{ maxWidth: 360 }}>
          <input
            placeholder='Type "DELETE" to confirm'
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
          />
          <button className="btn danger" onClick={wipe} disabled={confirmText !== 'DELETE'}>
            Delete all data
          </button>
        </div>
      </div>
    </>
  );
}

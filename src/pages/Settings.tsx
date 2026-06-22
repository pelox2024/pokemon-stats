import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import { PageHeader, Banner } from '../components/ui';
import { Segmented } from '../components/inputs';
import { saveSettings, clearAllData } from '../db/db';
import { GAME_MODES, MATCH_FORMATS } from '../lib/constants';
import { t, modeLabel } from '../i18n/fr';
import type { AppSettings } from '../types';

export function Settings() {
  const { settings, matches, decks, versions, versionsForDeck } = useApp();
  const [msg, setMsg] = useState('');
  const [confirmText, setConfirmText] = useState('');

  const update = (patch: Partial<AppSettings>) => saveSettings(patch);

  const activeVersions = settings.activeDeckId ? versionsForDeck(settings.activeDeckId) : [];

  async function wipe() {
    if (confirmText !== 'SUPPRIMER') {
      setMsg('Tapez SUPPRIMER pour confirmer.');
      return;
    }
    await clearAllData();
    setConfirmText('');
    setMsg('Toutes les données ont été supprimées. Les archétypes par défaut seront recréés.');
  }

  return (
    <>
      <PageHeader title={t.nav.settings} subtitle="Préférences, deck actif, API de cartes et gestion des données." />

      {msg && <Banner tone="info">{msg}</Banner>}

      <div className="card">
        <h3>Général</h3>
        <div className="form-grid">
          <div className="field">
            <span className="field-label">Langue</span>
            <Segmented
              options={[{ value: 'fr', label: 'Français' }, { value: 'en', label: 'English (bientôt)' }]}
              value={settings.language}
              onChange={(v) => v === 'fr' && update({ language: 'fr' })}
            />
            <span className="hint">L’app est en français par défaut. L’anglais arrivera dans une prochaine version.</span>
          </div>
          <div className="field">
            <span className="field-label">Thème</span>
            <Segmented options={[{ value: 'dark', label: 'Dark premium' }]} value="dark" onChange={() => {}} />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Deck actif</h3>
        <p className="muted small">Le deck et la version actifs sont présélectionnés dans « Ajouter un match ».</p>
        <div className="form-grid">
          <div className="field">
            <label>Deck actif</label>
            <select
              value={settings.activeDeckId ?? ''}
              onChange={(e) => update({ activeDeckId: e.target.value || undefined, activeVersionId: undefined })}
            >
              <option value="">— aucun —</option>
              {decks.filter((d) => !d.archived).map((d) => (<option key={d.id} value={d.id}>{d.name}</option>))}
            </select>
          </div>
          <div className="field">
            <label>Version active</label>
            <select
              value={settings.activeVersionId ?? ''}
              onChange={(e) => update({ activeVersionId: e.target.value || undefined })}
              disabled={!settings.activeDeckId}
            >
              <option value="">— aucune —</option>
              {activeVersions.filter((v) => !v.archived).map((v) => (<option key={v.id} value={v.id}>{v.name}</option>))}
            </select>
          </div>
        </div>
        <div className="faint small">{versions.length} versions enregistrées.</div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Valeurs par défaut des nouveaux matchs</h3>
        <div className="form-grid">
          <div className="field">
            <span className="field-label">Mode par défaut</span>
            <select value={settings.defaultMode} onChange={(e) => update({ defaultMode: e.target.value as AppSettings['defaultMode'] })}>
              {GAME_MODES.map((m) => (<option key={m} value={m}>{modeLabel(m)}</option>))}
            </select>
          </div>
          <div className="field">
            <span className="field-label">Format par défaut</span>
            <Segmented options={MATCH_FORMATS} value={settings.defaultFormat} onChange={(v) => update({ defaultFormat: v })} />
          </div>
          <div className="field">
            <label>Seuil d’alerte « échantillon faible »</label>
            <input type="number" min={1} value={settings.sampleSizeThreshold} onChange={(e) => update({ sampleSizeThreshold: Math.max(1, Number(e.target.value) || 5) })} />
            <span className="hint">Les stats basées sur moins de matchs sont signalées.</span>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>API de cartes</h3>
        <p className="muted small">
          Optionnelle. L’app fonctionne entièrement sans API et aucune clé secrète n’est embarquée. Si
          un fournisseur exige une clé ou pose un problème CORS, les appels restent désactivés et vos
          données manuelles sont intactes.
        </p>
        <label className="checkbox-row">
          <input type="checkbox" checked={settings.apiEnabled} onChange={(e) => update({ apiEnabled: e.target.checked })} />
          Activer la recherche de cartes en ligne
        </label>
        <div className="field" style={{ maxWidth: 320, marginTop: 10 }}>
          <span className="field-label">Fournisseur</span>
          <Segmented
            options={[{ value: 'tcgdex', label: 'TCGdex' }, { value: 'scrydex', label: 'ScryDex' }]}
            value={settings.apiProvider === 'none' ? 'tcgdex' : settings.apiProvider}
            onChange={(v) => update({ apiProvider: v as AppSettings['apiProvider'] })}
          />
          <span className="hint">TCGdex fonctionne sans clé. ScryDex nécessite des identifiants (non stockés dans cette version).</span>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Données</h3>
        <p className="muted small">Sauvegardez, restaurez ou exportez vos données.</p>
        <Link to="/export" className="btn">📦 {t.nav.exportImport}</Link>
      </div>

      <div className="card" style={{ marginTop: 16, borderColor: 'rgba(255,107,129,0.4)' }}>
        <h3 style={{ color: 'var(--danger)' }}>Zone sensible</h3>
        <p className="muted small">
          Supprimer <strong>toutes</strong> les données locales ({matches.length} matchs et tous les
          decks, versions, sessions, archétypes et métriques). Irréversible — exportez une sauvegarde
          d’abord.
        </p>
        <div className="row" style={{ maxWidth: 380 }}>
          <input placeholder='Tapez « SUPPRIMER »' value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
          <button className="btn danger" onClick={wipe} disabled={confirmText !== 'SUPPRIMER'}>Tout supprimer</button>
        </div>
      </div>
    </>
  );
}

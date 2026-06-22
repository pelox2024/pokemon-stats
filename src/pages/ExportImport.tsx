import { useRef, useState } from 'react';
import { useApp } from '../store/AppContext';
import { PageHeader, Banner } from '../components/ui';
import {
  exportJson,
  importJson,
  matchesToCsv,
  decksToCsv,
  versionsToCsv,
  matchupsToCsv,
  buildChatGptSummary,
  type ImportResult,
} from '../lib/exportImport';
import { loadDemoData } from '../lib/demoData';
import { downloadFile } from '../lib/utils';
import { t } from '../i18n/fr';

export function ExportImport() {
  const { matches, decks, versions, deckName, versionName, archetypeName, sessionName, threshold } = useApp();
  const [msg, setMsg] = useState<{ tone: 'good' | 'warn' | 'info'; text: string } | null>(null);
  const [summary, setSummary] = useState('');
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');
  const fileRef = useRef<HTMLInputElement>(null);

  const stamp = () => new Date().toISOString().slice(0, 10);

  async function handleExportJson() {
    downloadFile(`pokesight-backup-${stamp()}.json`, await exportJson(), 'application/json');
    setMsg({ tone: 'good', text: 'Sauvegarde JSON complète exportée.' });
  }

  async function handleImport(file: File) {
    try {
      const res: ImportResult = await importJson(await file.text(), importMode);
      setMsg({ tone: 'good', text: `Importé : ${res.matches} matchs, ${res.decks} decks, ${res.deckVersions} versions, ${res.archetypes} archétypes, ${res.sessions} sessions.` });
    } catch (err) {
      setMsg({ tone: 'warn', text: err instanceof Error ? err.message : 'Échec de l’import.' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  function exportCsv(kind: 'matches' | 'decks' | 'versions' | 'matchups') {
    let csv = '';
    if (kind === 'matches') csv = matchesToCsv(matches, { deckName, versionName, archetypeName, sessionName });
    else if (kind === 'decks') csv = decksToCsv(decks);
    else if (kind === 'versions') csv = versionsToCsv(versions, deckName);
    else csv = matchupsToCsv(matches, archetypeName);
    downloadFile(`pokesight-${kind}-${stamp()}.csv`, csv, 'text/csv');
    setMsg({ tone: 'good', text: `CSV « ${kind} » exporté (compatible Google Sheets).` });
  }

  function makeSummary() {
    setSummary(buildChatGptSummary(matches, decks, versions, { deckName, versionName, archetypeName }, threshold));
  }

  async function copySummary() {
    const text = summary || buildChatGptSummary(matches, decks, versions, { deckName, versionName, archetypeName }, threshold);
    if (!summary) setSummary(text);
    try {
      await navigator.clipboard.writeText(text);
      setMsg({ tone: 'good', text: 'Résumé copié — collez-le dans ChatGPT.' });
    } catch {
      setMsg({ tone: 'info', text: 'Presse-papiers inaccessible ; copiez le texte ci-dessous manuellement.' });
    }
  }

  async function handleDemo() {
    if (matches.length > 0 && !window.confirm('Ajouter les données de démonstration par-dessus vos données existantes ?')) return;
    const res = await loadDemoData();
    setMsg({ tone: 'good', text: `${res.matches} matchs de démo chargés sur ${res.decks} decks.` });
  }

  return (
    <>
      <PageHeader title={t.nav.exportImport} subtitle="Sauvegarde, restauration, export tableur et résumé pour ChatGPT." />

      {msg && <Banner tone={msg.tone}>{msg.text}</Banner>}

      <div className="grid cols-2">
        <div className="card">
          <h3>Sauvegarde complète (JSON)</h3>
          <p className="muted small">Tout : decks, versions, matchs, archétypes, sessions, métriques, cartes en cache, réglages.</p>
          <div className="btn-row">
            <button className="btn primary" onClick={handleExportJson}>⬇ Exporter le JSON</button>
          </div>
          <div className="divider" />
          <h4 className="muted small">Restaurer depuis un JSON</h4>
          <div className="field">
            <div className="segmented">
              <button className={importMode === 'replace' ? 'active' : ''} onClick={() => setImportMode('replace')}>Tout remplacer</button>
              <button className={importMode === 'merge' ? 'active' : ''} onClick={() => setImportMode('merge')}>Fusionner</button>
            </div>
          </div>
          <input ref={fileRef} type="file" accept="application/json" onChange={(e) => e.target.files?.[0] && handleImport(e.target.files[0])} />
        </div>

        <div className="card">
          <h3>Exports CSV (Google Sheets)</h3>
          <p className="muted small">Propres, séparés par des virgules, prêts pour un tableur.</p>
          <div className="btn-row">
            <button className="btn" onClick={() => exportCsv('matches')}>Matchs CSV</button>
            <button className="btn" onClick={() => exportCsv('decks')}>Decks CSV</button>
            <button className="btn" onClick={() => exportCsv('versions')}>Versions CSV</button>
            <button className="btn" onClick={() => exportCsv('matchups')}>Match-ups CSV</button>
          </div>
          <div className="divider" />
          <h3>Données de démonstration</h3>
          <p className="muted small">Charge plusieurs decks (Hydrapple, Dragapult, Mega Lucario, Gardevoir) avec des matchs d’exemple.</p>
          <button className="btn" onClick={handleDemo}>✨ Charger la démo</button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0 }}>Résumé pour ChatGPT</h3>
          <div className="btn-row">
            <button className="btn sm" onClick={makeSummary}>Générer</button>
            <button className="btn primary sm" onClick={copySummary}>📋 Copier pour ChatGPT</button>
          </div>
        </div>
        <p className="muted small">Un résumé texte compact à coller directement dans ChatGPT pour une analyse approfondie.</p>
        {summary && (
          <textarea readOnly value={summary} className="decklist-mono" style={{ minHeight: 320 }} />
        )}
      </div>
    </>
  );
}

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

export function ExportImport() {
  const { matches, decks, versions, deckName, versionName, archetypeName, sessionName, threshold } =
    useApp();
  const [msg, setMsg] = useState<{ tone: 'good' | 'warn' | 'info'; text: string } | null>(null);
  const [summary, setSummary] = useState('');
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('replace');
  const fileRef = useRef<HTMLInputElement>(null);

  const stamp = () => new Date().toISOString().slice(0, 10);

  async function handleExportJson() {
    const json = await exportJson();
    downloadFile(`pokesight-backup-${stamp()}.json`, json, 'application/json');
    setMsg({ tone: 'good', text: 'Full JSON backup exported.' });
  }

  async function handleImport(file: File) {
    try {
      const text = await file.text();
      const res: ImportResult = await importJson(text, importMode);
      setMsg({
        tone: 'good',
        text: `Imported ${res.matches} matches, ${res.decks} decks, ${res.deckVersions} versions, ${res.archetypes} archetypes, ${res.sessions} sessions.`,
      });
    } catch (err) {
      setMsg({ tone: 'warn', text: err instanceof Error ? err.message : 'Import failed.' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  function exportCsv(kind: 'matches' | 'decks' | 'versions' | 'matchups') {
    let csv = '';
    if (kind === 'matches') {
      csv = matchesToCsv(matches, { deckName, versionName, archetypeName, sessionName });
    } else if (kind === 'decks') {
      csv = decksToCsv(decks);
    } else if (kind === 'versions') {
      csv = versionsToCsv(versions, deckName);
    } else {
      csv = matchupsToCsv(matches, archetypeName);
    }
    downloadFile(`pokesight-${kind}-${stamp()}.csv`, csv, 'text/csv');
    setMsg({ tone: 'good', text: `${kind} CSV exported (Google Sheets compatible).` });
  }

  function makeSummary() {
    const text = buildChatGptSummary(
      matches,
      decks,
      versions,
      { deckName, versionName, archetypeName },
      threshold,
    );
    setSummary(text);
  }

  async function copySummary() {
    if (!summary) makeSummary();
    const text = summary || buildChatGptSummary(matches, decks, versions, { deckName, versionName, archetypeName }, threshold);
    try {
      await navigator.clipboard.writeText(text);
      setMsg({ tone: 'good', text: 'Summary copied to clipboard — paste it into ChatGPT.' });
    } catch {
      setMsg({ tone: 'info', text: 'Could not access clipboard; copy the text below manually.' });
      setSummary(text);
    }
  }

  async function handleDemo() {
    if (matches.length > 0 && !window.confirm('Add demo data on top of your existing data?')) return;
    const res = await loadDemoData();
    setMsg({ tone: 'good', text: `Loaded ${res.matches} demo matches across ${res.decks} decks.` });
  }

  return (
    <>
      <PageHeader title="Export / Import" subtitle="Backup, restore, export to spreadsheets, and summarise for ChatGPT." />

      {msg && <Banner tone={msg.tone}>{msg.text}</Banner>}

      <div className="grid cols-2">
        <div className="card">
          <h3>Full backup (JSON)</h3>
          <p className="muted small">Everything: decks, versions, matches, archetypes, sessions, cached cards, settings.</p>
          <div className="btn-row">
            <button className="btn primary" onClick={handleExportJson}>
              ⬇ Export JSON
            </button>
          </div>
          <div className="divider" />
          <h4 className="muted small">Restore from JSON</h4>
          <div className="field">
            <div className="segmented">
              <button className={importMode === 'replace' ? 'active' : ''} onClick={() => setImportMode('replace')}>
                Replace all
              </button>
              <button className={importMode === 'merge' ? 'active' : ''} onClick={() => setImportMode('merge')}>
                Merge
              </button>
            </div>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={(e) => e.target.files?.[0] && handleImport(e.target.files[0])}
          />
        </div>

        <div className="card">
          <h3>CSV exports (Google Sheets)</h3>
          <p className="muted small">Clean, comma-separated, ready to import into a spreadsheet.</p>
          <div className="btn-row">
            <button className="btn" onClick={() => exportCsv('matches')}>
              Matches CSV
            </button>
            <button className="btn" onClick={() => exportCsv('decks')}>
              Decks CSV
            </button>
            <button className="btn" onClick={() => exportCsv('versions')}>
              Versions CSV
            </button>
            <button className="btn" onClick={() => exportCsv('matchups')}>
              Matchups CSV
            </button>
          </div>
          <div className="divider" />
          <h3>Demo data</h3>
          <p className="muted small">
            Loads several decks (Hydrapple, Dragapult, Mega Lucario, Gardevoir) with sample matches.
          </p>
          <button className="btn" onClick={handleDemo}>
            ✨ Load demo data
          </button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0 }}>ChatGPT summary</h3>
          <div className="btn-row">
            <button className="btn sm" onClick={makeSummary}>
              Generate
            </button>
            <button className="btn primary sm" onClick={copySummary}>
              📋 Copy for ChatGPT
            </button>
          </div>
        </div>
        <p className="muted small">A compact text summary you can paste straight into ChatGPT for deeper analysis.</p>
        {summary && (
          <textarea
            readOnly
            value={summary}
            style={{ minHeight: 320, fontFamily: 'ui-monospace, monospace', fontSize: '0.78rem' }}
          />
        )}
      </div>
    </>
  );
}

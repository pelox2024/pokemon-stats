import { useState } from 'react';
import { useApp } from '../store/AppContext';
import { PageHeader, EmptyState, Tag, WinRateBar } from '../components/ui';
import { Modal } from '../components/Modal';
import { createSession, updateSession, deleteSession } from '../db/repository';
import { tally } from '../lib/stats';
import { formatDate, todayInput, pct } from '../lib/utils';
import { SESSION_DECISIONS } from '../lib/constants';
import { t } from '../i18n/fr';
import type { TestSession, SessionDecision } from '../types';

const DECISION_LABEL: Record<SessionDecision, string> = {
  'keep-version': 'Garder la version',
  'cut-card': 'Couper une carte',
  'add-card': 'Ajouter une carte',
  'needs-more-testing': 'À tester davantage',
  'abandon-version': 'Abandonner la version',
};

export function TestSessions() {
  const { sessions, matches, decks, deckName } = useApp();
  const [editing, setEditing] = useState<TestSession | 'new' | null>(null);

  const sorted = [...sessions].sort((a, b) => b.dateStart.localeCompare(a.dateStart));

  return (
    <>
      <PageHeader
        title={t.nav.sessions}
        subtitle="Regroupez vos matchs en blocs de test : ladder, sets BO3, prépa tournoi."
        actions={<button className="btn primary" onClick={() => setEditing('new')}>＋ Nouvelle session</button>}
      />

      {sorted.length === 0 ? (
        <EmptyState emoji="🧪" title="Aucune session">
          Créez une session, puis associez-y des matchs depuis « Ajouter un match ».
        </EmptyState>
      ) : (
        <div className="grid auto">
          {sorted.map((s) => {
            const ms = matches.filter((m) => m.sessionId === s.id);
            const rec = tally(ms);
            const planned = s.plannedGames ?? 0;
            return (
              <div key={s.id} className="card hover">
                <h3 style={{ margin: 0 }}>{s.name}</h3>
                <div className="faint small">
                  {formatDate(s.dateStart)}{s.dateEnd ? ` → ${formatDate(s.dateEnd)}` : ''}
                </div>
                {s.objective && <p className="muted small" style={{ marginTop: 8 }}>🎯 {s.objective}</p>}
                {s.deckIds.length > 0 && (
                  <div className="tag-list" style={{ margin: '8px 0' }}>
                    {s.deckIds.map((id) => (<Tag key={id} variant="purple">{deckName(id)}</Tag>))}
                  </div>
                )}
                <div className="divider" />
                <div className="row small" style={{ justifyContent: 'space-between' }}>
                  <span className="muted">
                    {rec.total}{planned ? ` / ${planned}` : ''} matchs · {rec.wins}V-{rec.losses}D-{rec.ties}É
                  </span>
                  <span className="muted">{pct(rec.winRate)}</span>
                </div>
                <div style={{ marginTop: 6 }}><WinRateBar rate={rec.winRate} /></div>
                {planned > 0 && (
                  <div className="wr-bar" style={{ marginTop: 8 }} title={`${rec.total}/${planned} games`}>
                    <span style={{ width: `${Math.min(100, (rec.total / planned) * 100)}%`, background: 'var(--accent-cyan)' }} />
                  </div>
                )}
                {s.decision && <div style={{ marginTop: 10 }}><Tag variant="good">Décision : {DECISION_LABEL[s.decision]}</Tag></div>}
                {s.conclusion && <p className="small muted" style={{ marginTop: 10 }}>{s.conclusion}</p>}
                <div className="btn-row" style={{ marginTop: 14 }}>
                  <button className="btn sm" onClick={() => setEditing(s)}>{t.common.edit}</button>
                  <button
                    className="btn sm danger"
                    onClick={() => {
                      if (window.confirm(`Supprimer la session « ${s.name} » ? Les matchs sont conservés mais détachés.`)) {
                        void deleteSession(s.id);
                      }
                    }}
                  >
                    {t.common.delete}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <SessionModal session={editing === 'new' ? null : editing} decks={decks} onClose={() => setEditing(null)} />
      )}
    </>
  );
}

function SessionModal({
  session,
  decks,
  onClose,
}: {
  session: TestSession | null;
  decks: ReturnType<typeof useApp>['decks'];
  onClose: () => void;
}) {
  const { archetypes } = useApp();
  const [name, setName] = useState(session?.name ?? '');
  const [dateStart, setDateStart] = useState(session?.dateStart ?? todayInput());
  const [dateEnd, setDateEnd] = useState(session?.dateEnd ?? '');
  const [objective, setObjective] = useState(session?.objective ?? '');
  const [notes, setNotes] = useState(session?.notes ?? '');
  const [deckIds, setDeckIds] = useState<string[]>(session?.deckIds ?? []);
  const [targetMatchupIds, setTargetMatchupIds] = useState<string[]>(session?.targetMatchupIds ?? []);
  const [plannedGames, setPlannedGames] = useState(session?.plannedGames ? String(session.plannedGames) : '');
  const [conclusion, setConclusion] = useState(session?.conclusion ?? '');
  const [decision, setDecision] = useState<SessionDecision | ''>(session?.decision ?? '');
  const [error, setError] = useState('');

  const toggle = (arr: string[], setArr: (v: string[]) => void, id: string) =>
    setArr(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);

  async function save() {
    if (!name.trim()) return setError('Le nom est requis.');
    const payload = {
      name: name.trim(),
      dateStart,
      dateEnd: dateEnd || undefined,
      objective,
      notes,
      deckIds,
      targetMatchupIds: targetMatchupIds.length ? targetMatchupIds : undefined,
      plannedGames: plannedGames ? Number(plannedGames) : undefined,
      conclusion: conclusion.trim() || undefined,
      decision: decision || undefined,
    };
    if (session) await updateSession(session.id, payload);
    else await createSession(payload);
    onClose();
  }

  return (
    <Modal
      title={session ? 'Modifier la session' : 'Nouvelle session'}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>{t.common.cancel}</button>
          <button className="btn primary" onClick={save}>{t.common.save}</button>
        </>
      }
    >
      {error && <div className="banner warn">{error}</div>}
      <div className="field">
        <label>Nom *</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Ladder PTCG Live — Hydrapple vs méta" autoFocus />
      </div>
      <div className="form-grid">
        <div className="field">
          <label>Date de début</label>
          <input type="date" value={dateStart} onChange={(e) => setDateStart(e.target.value)} />
        </div>
        <div className="field">
          <label>Date de fin</label>
          <input type="date" value={dateEnd} onChange={(e) => setDateEnd(e.target.value)} />
        </div>
        <div className="field">
          <label>Objectif</label>
          <input value={objective} onChange={(e) => setObjective(e.target.value)} />
        </div>
        <div className="field">
          <label>Nombre de games prévu</label>
          <input type="number" min={0} value={plannedGames} onChange={(e) => setPlannedGames(e.target.value)} />
        </div>
      </div>

      <div className="field">
        <label>Decks testés</label>
        <div className="tag-list">
          {decks.length === 0 && <span className="muted small">Aucun deck.</span>}
          {decks.map((d) => (
            <button key={d.id} type="button" className={`tag ${deckIds.includes(d.id) ? 'primary' : ''} removable`} onClick={() => toggle(deckIds, setDeckIds, d.id)}>
              {d.name}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label>Match-ups ciblés</label>
        <div className="tag-list">
          {archetypes.filter((a) => !a.archived).map((a) => (
            <button key={a.id} type="button" className={`tag ${targetMatchupIds.includes(a.id) ? 'primary' : ''} removable`} onClick={() => toggle(targetMatchupIds, setTargetMatchupIds, a.id)}>
              {a.name}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label>Conclusion</label>
        <textarea value={conclusion} onChange={(e) => setConclusion(e.target.value)} placeholder="Ce que ce test a montré…" />
      </div>
      <div className="field">
        <label>Décision finale</label>
        <select value={decision} onChange={(e) => setDecision(e.target.value as SessionDecision | '')}>
          <option value="">— aucune —</option>
          {SESSION_DECISIONS.map((d) => (<option key={d.value} value={d.value}>{DECISION_LABEL[d.value]}</option>))}
        </select>
      </div>
      <div className="field">
        <label>Notes</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
    </Modal>
  );
}

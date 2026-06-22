import { useState } from 'react';
import { useApp } from '../store/AppContext';
import { PageHeader, EmptyState, Tag, WinRateBar } from '../components/ui';
import { Modal } from '../components/Modal';
import { createSession, updateSession, deleteSession } from '../db/repository';
import { tally } from '../lib/stats';
import { formatDate, todayInput } from '../lib/utils';
import type { TestSession } from '../types';

export function TestSessions() {
  const { sessions, matches, decks, deckName } = useApp();
  const [editing, setEditing] = useState<TestSession | 'new' | null>(null);

  const sorted = [...sessions].sort((a, b) => b.dateStart.localeCompare(a.dateStart));

  return (
    <>
      <PageHeader
        title="Test Sessions"
        subtitle="Group matches into testing blocks — ladder runs, BO3 sets, tournament prep."
        actions={
          <button className="btn primary" onClick={() => setEditing('new')}>
            + New Session
          </button>
        }
      />

      {sorted.length === 0 ? (
        <EmptyState emoji="🧪" title="No sessions yet">
          Create a session, then attach matches to it from the Add Match form.
        </EmptyState>
      ) : (
        <div className="grid auto">
          {sorted.map((s) => {
            const ms = matches.filter((m) => m.sessionId === s.id);
            const rec = tally(ms);
            return (
              <div key={s.id} className="card">
                <h3 style={{ margin: 0 }}>{s.name}</h3>
                <div className="faint small">
                  {formatDate(s.dateStart)}
                  {s.dateEnd ? ` → ${formatDate(s.dateEnd)}` : ''}
                </div>
                {s.objective && <p className="muted small" style={{ marginTop: 8 }}>🎯 {s.objective}</p>}
                {s.deckIds.length > 0 && (
                  <div className="tag-list" style={{ margin: '8px 0' }}>
                    {s.deckIds.map((id) => (
                      <Tag key={id} variant="purple">
                        {deckName(id)}
                      </Tag>
                    ))}
                  </div>
                )}
                <div className="divider" />
                <div className="row small" style={{ justifyContent: 'space-between' }}>
                  <span className="muted">{rec.total} matches · {rec.wins}W-{rec.losses}L-{rec.ties}T</span>
                </div>
                <div style={{ marginTop: 6 }}>
                  <WinRateBar rate={rec.winRate} />
                </div>
                {s.notes && <p className="small muted" style={{ marginTop: 10 }}>{s.notes}</p>}
                <div className="btn-row" style={{ marginTop: 14 }}>
                  <button className="btn sm" onClick={() => setEditing(s)}>
                    Edit
                  </button>
                  <button
                    className="btn sm danger"
                    onClick={() => {
                      if (window.confirm(`Delete session "${s.name}"? Matches are kept but detached.`)) {
                        void deleteSession(s.id);
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <SessionModal
          session={editing === 'new' ? null : editing}
          decks={decks.map((d) => ({ id: d.id, name: d.name }))}
          onClose={() => setEditing(null)}
        />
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
  decks: { id: string; name: string }[];
  onClose: () => void;
}) {
  const [name, setName] = useState(session?.name ?? '');
  const [dateStart, setDateStart] = useState(session?.dateStart ?? todayInput());
  const [dateEnd, setDateEnd] = useState(session?.dateEnd ?? '');
  const [objective, setObjective] = useState(session?.objective ?? '');
  const [notes, setNotes] = useState(session?.notes ?? '');
  const [deckIds, setDeckIds] = useState<string[]>(session?.deckIds ?? []);
  const [error, setError] = useState('');

  const toggleDeck = (id: string) =>
    setDeckIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  async function save() {
    if (!name.trim()) return setError('Name is required.');
    const payload = {
      name: name.trim(),
      dateStart,
      dateEnd: dateEnd || undefined,
      objective,
      notes,
      deckIds,
    };
    if (session) await updateSession(session.id, payload);
    else await createSession(payload);
    onClose();
  }

  return (
    <Modal
      title={session ? 'Edit Session' : 'New Session'}
      onClose={onClose}
      footer={
        <>
          <button className="btn ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" onClick={save}>
            Save
          </button>
        </>
      }
    >
      {error && <div className="banner warn">{error}</div>}
      <div className="field">
        <label>Name *</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ladder PTCG Live — Hydrapple vs meta" autoFocus />
      </div>
      <div className="form-grid">
        <div className="field">
          <label>Start date</label>
          <input type="date" value={dateStart} onChange={(e) => setDateStart(e.target.value)} />
        </div>
        <div className="field">
          <label>End date</label>
          <input type="date" value={dateEnd} onChange={(e) => setDateEnd(e.target.value)} />
        </div>
      </div>
      <div className="field">
        <label>Objective</label>
        <input value={objective} onChange={(e) => setObjective(e.target.value)} />
      </div>
      <div className="field">
        <label>Decks tested</label>
        <div className="tag-list">
          {decks.length === 0 && <span className="muted small">No decks yet.</span>}
          {decks.map((d) => (
            <button
              key={d.id}
              type="button"
              className={`tag ${deckIds.includes(d.id) ? 'primary' : ''} removable`}
              onClick={() => toggleDeck(d.id)}
            >
              {d.name}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <label>Notes</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
    </Modal>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import { PageHeader, Banner } from '../components/ui';
import { Segmented } from '../components/inputs';
import {
  GAME_MODES,
  MATCH_FORMATS,
  BO3_SCORES,
  PRIMARY_REASONS,
  LOSS_REASONS,
  WIN_REASONS,
  TRISTATE_OPTIONS,
  MISSING_RESOURCE_SUGGESTIONS,
} from '../lib/constants';
import { createMatch, updateMatch, createArchetype, createSession } from '../db/repository';
import { db } from '../db/db';
import type { GameMode, MatchFormat, MatchResult, Match, TriState } from '../types';
import { todayInput, dateInputToIso, isoToDateInput } from '../lib/utils';

const TRI_OPTS = TRISTATE_OPTIONS.map((v) => ({ value: v, label: v }));

interface FormState {
  date: string;
  mode: GameMode;
  format: MatchFormat;
  deckId: string;
  deckVersionId: string;
  opponentArchetypeId: string;
  opponentName: string;
  sessionId: string;
  tournamentName: string;
  round: string;
  result: MatchResult | '';
  bo3Score: string;
  wentFirst: 'first' | 'second' | 'unknown';
  mulligans: string;
  firstKO: Match['firstKO'] | '';
  firstPrize: Match['firstPrize'] | '';
  earlySetup: TriState;
  midgameSetup: TriState;
  gameplanExecuted: TriState;
  primaryReason: string;
  missingResource: string;
  deadCardInHand: string;
  keyCard: string;
  usefulTechCard: string;
  prizeTradeIssue: boolean;
  sequencingIssue: boolean;
  benchIssue: boolean;
  misplay: boolean;
  slowPlayPressure: boolean;
  notes: string;
}

function emptyForm(mode: GameMode, format: MatchFormat): FormState {
  return {
    date: todayInput(),
    mode,
    format,
    deckId: '',
    deckVersionId: '',
    opponentArchetypeId: '',
    opponentName: '',
    sessionId: '',
    tournamentName: '',
    round: '',
    result: '',
    bo3Score: '',
    wentFirst: 'unknown',
    mulligans: '',
    firstKO: '',
    firstPrize: '',
    earlySetup: 'unknown',
    midgameSetup: 'unknown',
    gameplanExecuted: 'unknown',
    primaryReason: '',
    missingResource: '',
    deadCardInHand: '',
    keyCard: '',
    usefulTechCard: '',
    prizeTradeIssue: false,
    sequencingIssue: false,
    benchIssue: false,
    misplay: false,
    slowPlayPressure: false,
    notes: '',
  };
}

export function AddMatch() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get('edit');
  const { decks, versionsForDeck, archetypes, sessions, settings } = useApp();

  const [form, setForm] = useState<FormState>(() =>
    emptyForm(settings.defaultMode, settings.defaultFormat),
  );
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [error, setError] = useState('');
  const [savedNote, setSavedNote] = useState('');
  const [quickSession, setQuickSession] = useState('');

  // Load match when editing.
  useEffect(() => {
    if (!editId) return;
    void db.matches.get(editId).then((m) => {
      if (!m) return;
      setShowAdvanced(true);
      setForm({
        date: isoToDateInput(m.date),
        mode: m.mode,
        format: m.format,
        deckId: m.deckId,
        deckVersionId: m.deckVersionId,
        opponentArchetypeId: m.opponentArchetypeId,
        opponentName: m.opponentName ?? '',
        sessionId: m.sessionId ?? '',
        tournamentName: m.tournamentName ?? '',
        round: m.round ?? '',
        result: m.result,
        bo3Score: m.bo3Score ?? '',
        wentFirst: m.wentFirst === true ? 'first' : m.wentFirst === false ? 'second' : 'unknown',
        mulligans: m.mulligans != null ? String(m.mulligans) : '',
        firstKO: m.firstKO ?? '',
        firstPrize: m.firstPrize ?? '',
        earlySetup: m.earlySetup,
        midgameSetup: m.midgameSetup ?? 'unknown',
        gameplanExecuted: m.gameplanExecuted ?? 'unknown',
        primaryReason: m.primaryReason,
        missingResource: m.missingResource ?? '',
        deadCardInHand: m.deadCardInHand ?? '',
        keyCard: m.keyCard ?? '',
        usefulTechCard: m.usefulTechCard ?? '',
        prizeTradeIssue: !!m.prizeTradeIssue,
        sequencingIssue: !!m.sequencingIssue,
        benchIssue: !!m.benchIssue,
        misplay: !!m.misplay,
        slowPlayPressure: !!m.slowPlayPressure,
        notes: m.notes ?? '',
      });
    });
  }, [editId]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const versions = useMemo(
    () => (form.deckId ? versionsForDeck(form.deckId) : []),
    [form.deckId, versionsForDeck],
  );

  // Suggest reasons matching the chosen result first.
  const reasonOptions = useMemo(() => {
    if (form.result === 'Win') return [...WIN_REASONS, ...LOSS_REASONS, 'other'];
    if (form.result === 'Loss') return [...LOSS_REASONS, ...WIN_REASONS, 'other'];
    return PRIMARY_REASONS;
  }, [form.result]);

  const noDecks = decks.length === 0;

  async function handleQuickArchetype() {
    const name = window.prompt('New opponent archetype name?');
    if (!name?.trim()) return;
    const id = await createArchetype({ name: name.trim(), tags: [], notes: '', archived: false });
    set('opponentArchetypeId', id);
  }

  async function handleQuickSession() {
    if (!quickSession.trim()) return;
    const id = await createSession({
      name: quickSession.trim(),
      dateStart: form.date,
      deckIds: form.deckId ? [form.deckId] : [],
      objective: '',
      notes: '',
    });
    set('sessionId', id);
    setQuickSession('');
  }

  async function save(addAnother: boolean) {
    setError('');
    if (!form.deckId) return setError('Please choose a deck.');
    if (!form.deckVersionId) return setError('Please choose a deck version.');
    if (!form.opponentArchetypeId) return setError('Please choose an opponent archetype.');
    if (!form.result) return setError('Please choose a result.');
    if (!form.primaryReason) return setError('Please choose a primary reason.');

    const payload: Omit<Match, 'id' | 'createdAt' | 'updatedAt'> = {
      date: dateInputToIso(form.date),
      mode: form.mode,
      format: form.format,
      deckId: form.deckId,
      deckVersionId: form.deckVersionId,
      opponentArchetypeId: form.opponentArchetypeId,
      opponentName: form.opponentName.trim() || undefined,
      sessionId: form.sessionId || undefined,
      tournamentName: form.tournamentName.trim() || undefined,
      round: form.round.trim() || undefined,
      result: form.result,
      bo3Score: form.format === 'BO3' && form.bo3Score ? form.bo3Score : undefined,
      wentFirst: form.wentFirst === 'first' ? true : form.wentFirst === 'second' ? false : null,
      mulligans: form.mulligans ? Number(form.mulligans) : undefined,
      firstKO: form.firstKO || undefined,
      firstPrize: form.firstPrize || undefined,
      earlySetup: form.earlySetup,
      midgameSetup: form.midgameSetup,
      gameplanExecuted: form.gameplanExecuted,
      primaryReason: form.primaryReason,
      missingResource: form.missingResource.trim() || undefined,
      deadCardInHand: form.deadCardInHand.trim() || undefined,
      keyCard: form.keyCard.trim() || undefined,
      usefulTechCard: form.usefulTechCard.trim() || undefined,
      prizeTradeIssue: form.prizeTradeIssue,
      sequencingIssue: form.sequencingIssue,
      benchIssue: form.benchIssue,
      misplay: form.misplay,
      slowPlayPressure: form.slowPlayPressure,
      notes: form.notes.trim() || undefined,
    };

    if (editId) {
      await updateMatch(editId, payload);
      navigate('/history');
      return;
    }

    await createMatch(payload);
    if (addAnother) {
      // Keep deck/version/mode/format/session for fast repeated entry.
      setForm((f) => ({
        ...emptyForm(f.mode, f.format),
        deckId: f.deckId,
        deckVersionId: f.deckVersionId,
        sessionId: f.sessionId,
        date: f.date,
      }));
      setSavedNote('Match saved. Ready for the next one.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => setSavedNote(''), 2500);
    } else {
      navigate('/');
    }
  }

  if (noDecks) {
    return (
      <>
        <PageHeader title="Add Match" />
        <Banner tone="info">
          You need at least one deck and version before logging matches.{' '}
          <Link to="/decks">Create a deck</Link>, then a version, or{' '}
          <Link to="/export">load demo data</Link>.
        </Banner>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={editId ? 'Edit Match' : 'Add Match'}
        subtitle="Log a match in under a minute. Required fields first; advanced details optional."
      />

      {savedNote && <Banner tone="good">✓ {savedNote}</Banner>}
      {error && <Banner tone="warn">{error}</Banner>}

      {/* ---- Essentials ---- */}
      <div className="card">
        <h3>Essentials</h3>
        <div className="form-grid">
          <div className="field">
            <label>Date</label>
            <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
          </div>
          <div className="field">
            <label>Mode</label>
            <select value={form.mode} onChange={(e) => set('mode', e.target.value as GameMode)}>
              {GAME_MODES.map((mo) => (
                <option key={mo}>{mo}</option>
              ))}
            </select>
          </div>

          <div className="field full">
            <span className="field-label">Format</span>
            <Segmented options={MATCH_FORMATS} value={form.format} onChange={(v) => set('format', v)} />
          </div>

          <div className="field">
            <label>Deck</label>
            <select
              value={form.deckId}
              onChange={(e) =>
                setForm((f) => ({ ...f, deckId: e.target.value, deckVersionId: '' }))
              }
            >
              <option value="">— select deck —</option>
              {decks.filter((d) => !d.archived).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Version {versions.length === 0 && form.deckId && '(create one in Deck Versions)'}</label>
            <select
              value={form.deckVersionId}
              onChange={(e) => set('deckVersionId', e.target.value)}
              disabled={!form.deckId}
            >
              <option value="">— select version —</option>
              {versions.filter((v) => !v.archived).map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>
              Opponent archetype{' '}
              <button type="button" className="btn ghost sm" onClick={handleQuickArchetype} style={{ padding: '0 6px' }}>
                + new
              </button>
            </label>
            <select
              value={form.opponentArchetypeId}
              onChange={(e) => set('opponentArchetypeId', e.target.value)}
            >
              <option value="">— select opponent —</option>
              {archetypes.filter((a) => !a.archived).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <span className="field-label">Result</span>
            <Segmented
              options={['Win', 'Loss', 'Tie'] as const}
              value={form.result || null}
              onChange={(v) => set('result', v)}
            />
          </div>

          <div className="field">
            <span className="field-label">Did I go first?</span>
            <Segmented
              options={[
                { value: 'first', label: 'First' },
                { value: 'second', label: 'Second' },
                { value: 'unknown', label: 'Unknown' },
              ]}
              value={form.wentFirst}
              onChange={(v) => set('wentFirst', v)}
            />
          </div>

          <div className="field">
            <span className="field-label">Early setup</span>
            <Segmented options={TRI_OPTS} value={form.earlySetup} onChange={(v) => set('earlySetup', v)} />
          </div>

          <div className="field full">
            <label>Primary reason for the result</label>
            <select value={form.primaryReason} onChange={(e) => set('primaryReason', e.target.value)}>
              <option value="">— select reason —</option>
              {reasonOptions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="field full">
            <label>Quick notes</label>
            <textarea
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
              placeholder="What happened? Anything to remember for next time…"
              style={{ minHeight: 60 }}
            />
          </div>
        </div>
      </div>

      {/* ---- Advanced ---- */}
      <div className="section-title">
        <h3 style={{ margin: 0 }}>Advanced details (optional)</h3>
        <button className="btn ghost sm" onClick={() => setShowAdvanced((s) => !s)}>
          {showAdvanced ? 'Hide' : 'Show'}
        </button>
      </div>

      {showAdvanced && (
        <div className="card">
          <div className="form-grid">
            <div className="field">
              <label>Opponent name / handle</label>
              <input value={form.opponentName} onChange={(e) => set('opponentName', e.target.value)} />
            </div>
            <div className="field">
              <label>Session</label>
              <select value={form.sessionId} onChange={(e) => set('sessionId', e.target.value)}>
                <option value="">— none —</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <div className="row" style={{ marginTop: 6 }}>
                <input
                  placeholder="…or create a new session"
                  value={quickSession}
                  onChange={(e) => setQuickSession(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleQuickSession()}
                />
                <button type="button" className="btn sm" onClick={handleQuickSession} disabled={!quickSession.trim()}>
                  Add
                </button>
              </div>
            </div>

            <div className="field">
              <label>Tournament / event</label>
              <input value={form.tournamentName} onChange={(e) => set('tournamentName', e.target.value)} />
            </div>
            <div className="field">
              <label>Round</label>
              <input value={form.round} onChange={(e) => set('round', e.target.value)} />
            </div>

            {form.format === 'BO3' && (
              <div className="field">
                <label>BO3 score</label>
                <select value={form.bo3Score} onChange={(e) => set('bo3Score', e.target.value)}>
                  <option value="">—</option>
                  {BO3_SCORES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="field">
              <label>Mulligans</label>
              <input
                type="number"
                min={0}
                value={form.mulligans}
                onChange={(e) => set('mulligans', e.target.value)}
              />
            </div>

            <div className="field">
              <span className="field-label">First KO</span>
              <Segmented
                options={[
                  { value: 'me', label: 'Me' },
                  { value: 'opponent', label: 'Opp' },
                  { value: 'none', label: 'None' },
                  { value: 'unknown', label: '?' },
                ]}
                value={form.firstKO || null}
                onChange={(v) => set('firstKO', v)}
              />
            </div>
            <div className="field">
              <span className="field-label">First prize taken</span>
              <Segmented
                options={[
                  { value: 'me', label: 'Me' },
                  { value: 'opponent', label: 'Opp' },
                  { value: 'unknown', label: '?' },
                ]}
                value={form.firstPrize || null}
                onChange={(v) => set('firstPrize', v)}
              />
            </div>

            <div className="field">
              <span className="field-label">Mid-game setup</span>
              <Segmented options={TRI_OPTS} value={form.midgameSetup} onChange={(v) => set('midgameSetup', v)} />
            </div>
            <div className="field">
              <span className="field-label">Game plan executed</span>
              <Segmented options={TRI_OPTS} value={form.gameplanExecuted} onChange={(v) => set('gameplanExecuted', v)} />
            </div>

            <div className="field">
              <label>Missing resource</label>
              <input
                list="missing-resources"
                value={form.missingResource}
                onChange={(e) => set('missingResource', e.target.value)}
              />
              <datalist id="missing-resources">
                {MISSING_RESOURCE_SUGGESTIONS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>
            <div className="field">
              <label>Dead card in hand</label>
              <input value={form.deadCardInHand} onChange={(e) => set('deadCardInHand', e.target.value)} />
            </div>
            <div className="field">
              <label>Key card of the game</label>
              <input value={form.keyCard} onChange={(e) => set('keyCard', e.target.value)} />
            </div>
            <div className="field">
              <label>Useful tech card</label>
              <input value={form.usefulTechCard} onChange={(e) => set('usefulTechCard', e.target.value)} />
            </div>

            <div className="field full">
              <span className="field-label">Issue flags</span>
              <div className="grid cols-3">
                <Check label="Bad prize trade" v={form.prizeTradeIssue} on={(b) => set('prizeTradeIssue', b)} />
                <Check label="Bad sequencing" v={form.sequencingIssue} on={(b) => set('sequencingIssue', b)} />
                <Check label="Bad bench" v={form.benchIssue} on={(b) => set('benchIssue', b)} />
                <Check label="Misplay" v={form.misplay} on={(b) => set('misplay', b)} />
                <Check label="Slow play / time pressure" v={form.slowPlayPressure} on={(b) => set('slowPlayPressure', b)} />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="btn-row" style={{ marginTop: 20, position: 'sticky', bottom: 0 }}>
        <button className="btn primary" onClick={() => save(false)}>
          {editId ? 'Save changes' : 'Save match'}
        </button>
        {!editId && (
          <button className="btn" onClick={() => save(true)}>
            Save &amp; add another
          </button>
        )}
        <button className="btn ghost" onClick={() => navigate(-1)}>
          Cancel
        </button>
      </div>
    </>
  );
}

function Check({ label, v, on }: { label: string; v: boolean; on: (b: boolean) => void }) {
  return (
    <label className="checkbox-row">
      <input type="checkbox" checked={v} onChange={(e) => on(e.target.checked)} />
      {label}
    </label>
  );
}

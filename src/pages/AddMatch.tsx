import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import { PageHeader, Banner } from '../components/ui';
import { Segmented } from '../components/inputs';
import { MetricInput } from '../components/MetricInput';
import { useToast } from '../components/Toast';
import {
  GAME_MODES,
  MATCH_FORMATS,
  BO3_SCORES,
  PRIMARY_REASONS,
  LOSS_REASONS,
  WIN_REASONS,
  MISSING_RESOURCE_SUGGESTIONS,
  REASON_CATEGORIES,
} from '../lib/constants';
import { createMatch, updateMatch, createArchetype, createSession } from '../db/repository';
import { db } from '../db/db';
import type {
  GameMode,
  MatchFormat,
  MatchResult,
  Match,
  TriState,
  ReasonCategory,
  MetricValue,
  GameDetail,
} from '../types';
import { todayInput, dateInputToIso, isoToDateInput, uid } from '../lib/utils';
import { t, modeLabel } from '../i18n/fr';

const TRI_OPTS = [
  { value: 'yes' as TriState, label: 'Oui' },
  { value: 'partial' as TriState, label: 'Partiel' },
  { value: 'no' as TriState, label: 'Non' },
  { value: 'unknown' as TriState, label: '?' },
];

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
  reasonCategory: ReasonCategory | '';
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
    reasonCategory: '',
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

function emptyGame(n: 1 | 2 | 3): GameDetail {
  return { id: uid('g'), gameNumber: n, result: 'Win', wentFirst: null, earlySetup: 'unknown' };
}

export function AddMatch() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get('edit');
  const { decks, versionsForDeck, archetypes, sessions, settings, metricsFor } = useApp();
  const { show: toast, node: toastNode } = useToast();

  const [form, setForm] = useState<FormState>(() => {
    const f = emptyForm(settings.defaultMode, settings.defaultFormat);
    // Prefill the active deck/version for a fast workflow.
    if (settings.activeDeckId) f.deckId = settings.activeDeckId;
    if (settings.activeVersionId) f.deckVersionId = settings.activeVersionId;
    return f;
  });
  const [metricValues, setMetricValues] = useState<Record<string, MetricValue>>({});
  const [games, setGames] = useState<GameDetail[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showGames, setShowGames] = useState(false);
  const [error, setError] = useState('');
  const [quickSession, setQuickSession] = useState('');

  useEffect(() => {
    if (!editId) return;
    void db.matches.get(editId).then((mm) => {
      if (!mm) return;
      setShowAdvanced(true);
      setMetricValues(mm.metricValues ?? {});
      if (mm.games?.length) {
        setGames(mm.games);
        setShowGames(true);
      }
      setForm({
        date: isoToDateInput(mm.date),
        mode: mm.mode,
        format: mm.format,
        deckId: mm.deckId,
        deckVersionId: mm.deckVersionId,
        opponentArchetypeId: mm.opponentArchetypeId,
        opponentName: mm.opponentName ?? '',
        sessionId: mm.sessionId ?? '',
        tournamentName: mm.tournamentName ?? '',
        round: mm.round ?? '',
        result: mm.result,
        bo3Score: mm.bo3Score ?? '',
        wentFirst: mm.wentFirst === true ? 'first' : mm.wentFirst === false ? 'second' : 'unknown',
        mulligans: mm.mulligans != null ? String(mm.mulligans) : '',
        firstKO: mm.firstKO ?? '',
        firstPrize: mm.firstPrize ?? '',
        earlySetup: mm.earlySetup,
        midgameSetup: mm.midgameSetup ?? 'unknown',
        gameplanExecuted: mm.gameplanExecuted ?? 'unknown',
        primaryReason: mm.primaryReason,
        reasonCategory: mm.reasonCategory ?? '',
        missingResource: mm.missingResource ?? '',
        deadCardInHand: mm.deadCardInHand ?? '',
        keyCard: mm.keyCard ?? '',
        usefulTechCard: mm.usefulTechCard ?? '',
        prizeTradeIssue: !!mm.prizeTradeIssue,
        sequencingIssue: !!mm.sequencingIssue,
        benchIssue: !!mm.benchIssue,
        misplay: !!mm.misplay,
        slowPlayPressure: !!mm.slowPlayPressure,
        notes: mm.notes ?? '',
      });
    });
  }, [editId]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const versions = useMemo(
    () => (form.deckId ? versionsForDeck(form.deckId) : []),
    [form.deckId, versionsForDeck],
  );

  const metrics = useMemo(
    () => metricsFor(form.deckId || undefined, form.deckVersionId || undefined),
    [metricsFor, form.deckId, form.deckVersionId],
  );

  const reasonOptions = useMemo(() => {
    if (form.result === 'Win') return [...WIN_REASONS, ...LOSS_REASONS, 'autre'];
    if (form.result === 'Loss') return [...LOSS_REASONS, ...WIN_REASONS, 'autre'];
    return PRIMARY_REASONS;
  }, [form.result]);

  const noDecks = decks.length === 0;

  async function handleQuickArchetype() {
    const name = window.prompt('Nom du nouvel archétype adverse ?');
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

  function addGame() {
    const n = (games.length + 1) as 1 | 2 | 3;
    if (n > 3) return;
    setGames([...games, emptyGame(n)]);
  }
  function updateGame(id: string, patch: Partial<GameDetail>) {
    setGames((gs) => gs.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  }

  async function save(addAnother: boolean) {
    setError('');
    if (!form.deckId) return setError('Choisissez un deck.');
    if (!form.deckVersionId) return setError('Choisissez une version de deck.');
    if (!form.opponentArchetypeId) return setError('Choisissez un archétype adverse.');
    if (!form.result) return setError('Choisissez un résultat.');
    if (!form.primaryReason) return setError('Choisissez une cause principale.');

    const cleanMetrics = Object.fromEntries(
      Object.entries(metricValues).filter(([, v]) => v !== null && v !== undefined && v !== ''),
    );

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
      reasonCategory: form.reasonCategory || undefined,
      games: form.format === 'BO3' && games.length ? games : undefined,
      metricValues: Object.keys(cleanMetrics).length ? cleanMetrics : undefined,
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
      setForm((f) => ({
        ...emptyForm(f.mode, f.format),
        deckId: f.deckId,
        deckVersionId: f.deckVersionId,
        sessionId: f.sessionId,
        date: f.date,
      }));
      setMetricValues({});
      setGames([]);
      toast('Match enregistré');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      toast('Match enregistré');
      navigate('/');
    }
  }

  if (noDecks) {
    return (
      <>
        <PageHeader title="Ajouter un match" />
        <Banner tone="info">
          Il faut au moins un deck et une version avant d’enregistrer des matchs.{' '}
          <Link to="/decks">Créer un deck</Link>, puis une version, ou{' '}
          <Link to="/export">charger les données de démonstration</Link>.
        </Banner>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={editId ? 'Modifier le match' : 'Ajouter un match'}
        subtitle="Notez un match en moins d’une minute. L’essentiel d’abord, le détail reste optionnel."
      />

      {error && <Banner tone="warn">{error}</Banner>}

      {/* Étape 1 — Contexte */}
      <div className="card step">
        <div className="step-head">
          <span className="step-num">1</span>
          <h3>Contexte</h3>
        </div>
        <div className="form-grid">
          <div className="field">
            <label>Deck</label>
            <select
              value={form.deckId}
              onChange={(e) => setForm((f) => ({ ...f, deckId: e.target.value, deckVersionId: '' }))}
            >
              <option value="">— choisir un deck —</option>
              {decks.filter((d) => !d.archived).map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Version</label>
            <select
              value={form.deckVersionId}
              onChange={(e) => set('deckVersionId', e.target.value)}
              disabled={!form.deckId}
            >
              <option value="">— choisir une version —</option>
              {versions.filter((v) => !v.archived).map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>
              Archétype adverse{' '}
              <button type="button" className="btn ghost sm" onClick={handleQuickArchetype} style={{ padding: '0 6px' }}>
                + nouveau
              </button>
            </label>
            <select value={form.opponentArchetypeId} onChange={(e) => set('opponentArchetypeId', e.target.value)}>
              <option value="">— adversaire —</option>
              {archetypes.filter((a) => !a.archived).map((a) => (
                <option key={a.id} value={a.id}>{a.name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Mode</label>
            <select value={form.mode} onChange={(e) => set('mode', e.target.value as GameMode)}>
              {GAME_MODES.map((mo) => (
                <option key={mo} value={mo}>{modeLabel(mo)}</option>
              ))}
            </select>
          </div>
          <div className="field full">
            <span className="field-label">Format</span>
            <Segmented options={MATCH_FORMATS} value={form.format} onChange={(v) => set('format', v)} />
          </div>
          <div className="field">
            <label>Date</label>
            <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} />
          </div>
        </div>
      </div>

      {/* Étape 2 — Résultat */}
      <div className="card step">
        <div className="step-head">
          <span className="step-num">2</span>
          <h3>Résultat</h3>
        </div>
        <div className="big-choice">
          {(['Win', 'Loss', 'Tie'] as MatchResult[]).map((r) => (
            <button
              key={r}
              type="button"
              className={`${r.toLowerCase()} ${form.result === r ? 'active' : ''}`}
              onClick={() => set('result', r)}
            >
              <span className="ico">{r === 'Win' ? '🏆' : r === 'Loss' ? '✕' : '＝'}</span>
              {t.result[r]}
            </button>
          ))}
        </div>
        <div className="form-grid" style={{ marginTop: 18 }}>
          <div className="field">
            <span className="field-label">J’ai commencé ?</span>
            <Segmented
              options={[
                { value: 'first', label: 'Oui' },
                { value: 'second', label: 'Non (second)' },
                { value: 'unknown', label: 'Inconnu' },
              ]}
              value={form.wentFirst}
              onChange={(v) => set('wentFirst', v)}
            />
          </div>
          {form.format === 'BO3' && (
            <div className="field">
              <label>Score BO3</label>
              <select value={form.bo3Score} onChange={(e) => set('bo3Score', e.target.value)}>
                <option value="">—</option>
                {BO3_SCORES.map((s) => (<option key={s}>{s}</option>))}
              </select>
            </div>
          )}
        </div>

        {form.format === 'BO3' && (
          <>
            <div className="row" style={{ justifyContent: 'space-between', marginTop: 6 }}>
              <span className="faint small">Détail game par game (optionnel)</span>
              <button className="btn ghost sm" onClick={() => setShowGames((s) => !s)}>
                {showGames ? 'Masquer' : 'Afficher'}
              </button>
            </div>
            {showGames && (
              <div style={{ marginTop: 10 }}>
                {games.map((g) => (
                  <div key={g.id} className="card pad-sm" style={{ marginBottom: 10 }}>
                    <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                      <strong>Game {g.gameNumber}</strong>
                    </div>
                    <div className="form-grid">
                      <div className="field">
                        <span className="field-label">Résultat</span>
                        <Segmented
                          options={[{ value: 'Win', label: 'V' }, { value: 'Loss', label: 'D' }, { value: 'Tie', label: 'É' }]}
                          value={g.result}
                          onChange={(v) => updateGame(g.id, { result: v as MatchResult })}
                        />
                      </div>
                      <div className="field">
                        <span className="field-label">J’ai commencé ?</span>
                        <Segmented
                          options={[{ value: 'first', label: 'Oui' }, { value: 'second', label: 'Non' }, { value: 'unknown', label: '?' }]}
                          value={g.wentFirst === true ? 'first' : g.wentFirst === false ? 'second' : 'unknown'}
                          onChange={(v) => updateGame(g.id, { wentFirst: v === 'first' ? true : v === 'second' ? false : null })}
                        />
                      </div>
                      <div className="field">
                        <span className="field-label">Setup early</span>
                        <Segmented options={TRI_OPTS} value={g.earlySetup ?? 'unknown'} onChange={(v) => updateGame(g.id, { earlySetup: v })} />
                      </div>
                      <div className="field">
                        <label>Note</label>
                        <input value={g.notes ?? ''} onChange={(e) => updateGame(g.id, { notes: e.target.value })} />
                      </div>
                    </div>
                  </div>
                ))}
                {games.length < 3 && (
                  <button className="btn sm" onClick={addGame}>＋ Ajouter game {games.length + 1}</button>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Étape 3 — Lecture rapide */}
      <div className="card step">
        <div className="step-head">
          <span className="step-num">3</span>
          <h3>Lecture rapide</h3>
        </div>
        <div className="form-grid">
          <div className="field">
            <span className="field-label">Setup early réussi ?</span>
            <Segmented options={TRI_OPTS} value={form.earlySetup} onChange={(v) => set('earlySetup', v)} />
          </div>
          <div className="field">
            <span className="field-label">Plan de jeu exécuté ?</span>
            <Segmented options={TRI_OPTS} value={form.gameplanExecuted} onChange={(v) => set('gameplanExecuted', v)} />
          </div>
          <div className="field full">
            <label>Cause principale du résultat</label>
            <select value={form.primaryReason} onChange={(e) => set('primaryReason', e.target.value)}>
              <option value="">— choisir une cause —</option>
              {reasonOptions.map((r) => (<option key={r} value={r}>{r}</option>))}
            </select>
          </div>
          <div className="field full">
            <span className="field-label">Catégorie de la cause (build vs pilotage vs variance…)</span>
            <Segmented
              options={REASON_CATEGORIES.map((c) => ({ value: c.value, label: c.label }))}
              value={form.reasonCategory || null}
              onChange={(v) => set('reasonCategory', v)}
            />
          </div>
          <div className="field">
            <label>Ressource manquante</label>
            <input list="missing-res" value={form.missingResource} onChange={(e) => set('missingResource', e.target.value)} />
            <datalist id="missing-res">
              {MISSING_RESOURCE_SUGGESTIONS.map((s) => (<option key={s} value={s} />))}
            </datalist>
          </div>
          <div className="field">
            <label>Carte clé de la game</label>
            <input value={form.keyCard} onChange={(e) => set('keyCard', e.target.value)} />
          </div>
          <div className="field full">
            <label>Note rapide</label>
            <textarea
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
              placeholder="Que s’est-il passé ? À retenir pour la prochaine fois…"
              style={{ minHeight: 64 }}
            />
          </div>
        </div>

        {/* Custom metrics for this deck/version */}
        {metrics.length > 0 && (
          <>
            <div className="divider" />
            <div className="field-label" style={{ marginBottom: 10 }}>
              📏 Métriques de cette version
            </div>
            <div className="form-grid">
              {metrics.map((mt) => (
                <div className="field" key={mt.id}>
                  <label title={mt.description}>{mt.name}</label>
                  <MetricInput
                    metric={mt}
                    value={metricValues[mt.id]}
                    onChange={(v) => setMetricValues((prev) => ({ ...prev, [mt.id]: v }))}
                  />
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Étape 4 — Avancé */}
      <div className="section-title">
        <h3 style={{ margin: 0 }}>
          <span className="step-num" style={{ marginRight: 8 }}>4</span> Détails avancés ({t.common.optional})
        </h3>
        <button className="btn ghost sm" onClick={() => setShowAdvanced((s) => !s)}>
          {showAdvanced ? 'Masquer' : 'Afficher'}
        </button>
      </div>

      {showAdvanced && (
        <div className="card">
          <div className="form-grid">
            <div className="field">
              <label>Pseudo / nom adverse</label>
              <input value={form.opponentName} onChange={(e) => set('opponentName', e.target.value)} />
            </div>
            <div className="field">
              <label>Session de test</label>
              <select value={form.sessionId} onChange={(e) => set('sessionId', e.target.value)}>
                <option value="">— aucune —</option>
                {sessions.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
              </select>
              <div className="row" style={{ marginTop: 6 }}>
                <input placeholder="…ou créer une session" value={quickSession} onChange={(e) => setQuickSession(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleQuickSession()} />
                <button type="button" className="btn sm" onClick={handleQuickSession} disabled={!quickSession.trim()}>Ajouter</button>
              </div>
            </div>
            <div className="field">
              <label>Tournoi / événement</label>
              <input value={form.tournamentName} onChange={(e) => set('tournamentName', e.target.value)} />
            </div>
            <div className="field">
              <label>Round</label>
              <input value={form.round} onChange={(e) => set('round', e.target.value)} />
            </div>
            <div className="field">
              <label>Mulligans</label>
              <input type="number" min={0} value={form.mulligans} onChange={(e) => set('mulligans', e.target.value)} />
            </div>
            <div className="field">
              <span className="field-label">Premier KO</span>
              <Segmented
                options={[{ value: 'me', label: 'Moi' }, { value: 'opponent', label: 'Adv' }, { value: 'none', label: 'Aucun' }, { value: 'unknown', label: '?' }]}
                value={form.firstKO || null}
                onChange={(v) => set('firstKO', v)}
              />
            </div>
            <div className="field">
              <span className="field-label">Premier prize pris</span>
              <Segmented
                options={[{ value: 'me', label: 'Moi' }, { value: 'opponent', label: 'Adv' }, { value: 'unknown', label: '?' }]}
                value={form.firstPrize || null}
                onChange={(v) => set('firstPrize', v)}
              />
            </div>
            <div className="field">
              <span className="field-label">Setup mid-game</span>
              <Segmented options={TRI_OPTS} value={form.midgameSetup} onChange={(v) => set('midgameSetup', v)} />
            </div>
            <div className="field">
              <label>Carte morte en main</label>
              <input value={form.deadCardInHand} onChange={(e) => set('deadCardInHand', e.target.value)} />
            </div>
            <div className="field">
              <label>Tech card utile</label>
              <input value={form.usefulTechCard} onChange={(e) => set('usefulTechCard', e.target.value)} />
            </div>
            <div className="field full">
              <span className="field-label">Problèmes repérés</span>
              <div className="grid cols-3">
                <Check label="Mauvais prize trade" v={form.prizeTradeIssue} on={(b) => set('prizeTradeIssue', b)} />
                <Check label="Mauvais sequencing" v={form.sequencingIssue} on={(b) => set('sequencingIssue', b)} />
                <Check label="Mauvais bench" v={form.benchIssue} on={(b) => set('benchIssue', b)} />
                <Check label="Erreur de pilotage" v={form.misplay} on={(b) => set('misplay', b)} />
                <Check label="Slow play / pression" v={form.slowPlayPressure} on={(b) => set('slowPlayPressure', b)} />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="btn-row" style={{ marginTop: 22 }}>
        <button className="btn primary lg" onClick={() => save(false)}>
          {editId ? t.common.save : 'Enregistrer le match'}
        </button>
        {!editId && (
          <button className="btn lg" onClick={() => save(true)}>
            {t.common.saveAndAdd}
          </button>
        )}
        <button className="btn ghost lg" onClick={() => navigate(-1)}>
          {t.common.cancel}
        </button>
      </div>

      {toastNode}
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

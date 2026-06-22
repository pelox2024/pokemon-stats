import { db, getSettings, saveSettings } from '../db/db';
import type {
  Deck,
  DeckVersion,
  ExportBundle,
  Match,
  OpponentArchetype,
  TestSession,
} from '../types';
import { pct } from './utils';
import {
  tally,
  winRateByDeck,
  winRateByDeckVersion,
  winRateByMatchup,
  winRateGoingFirst,
  winRateGoingSecond,
  topLossReasons,
  topMissingResources,
  usefulTechCardStats,
} from './stats';

const EXPORT_VERSION = 1;

// ---------------------------------------------------------------------------
// Full JSON export / import (backup + restore) and CSV exports.
// ---------------------------------------------------------------------------

export async function buildExportBundle(): Promise<ExportBundle> {
  const [decks, deckVersions, matches, archetypes, sessions, cards, customMetrics, settings] =
    await Promise.all([
      db.decks.toArray(),
      db.deckVersions.toArray(),
      db.matches.toArray(),
      db.archetypes.toArray(),
      db.sessions.toArray(),
      db.cards.toArray(),
      db.customMetrics.toArray(),
      getSettings(),
    ]);
  return {
    app: 'PokeSight',
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    decks,
    deckVersions,
    matches,
    archetypes,
    sessions,
    cards,
    customMetrics,
    settings,
  };
}

export async function exportJson(): Promise<string> {
  return JSON.stringify(await buildExportBundle(), null, 2);
}

export interface ImportResult {
  decks: number;
  deckVersions: number;
  matches: number;
  archetypes: number;
  sessions: number;
  cards: number;
}

/**
 * Import a full bundle. `mode` "replace" wipes existing tables first; "merge"
 * upserts by id (incoming records win).
 */
export async function importJson(
  raw: string,
  mode: 'replace' | 'merge' = 'replace',
): Promise<ImportResult> {
  const parsed = JSON.parse(raw) as Partial<ExportBundle>;
  if (parsed.app !== 'PokeSight') {
    throw new Error('This file is not a PokéSight export.');
  }

  const decks = parsed.decks ?? [];
  const deckVersions = parsed.deckVersions ?? [];
  const matches = parsed.matches ?? [];
  const archetypes = parsed.archetypes ?? [];
  const sessions = parsed.sessions ?? [];
  const cards = parsed.cards ?? [];
  const customMetrics = parsed.customMetrics ?? [];

  await db.transaction(
    'rw',
    [db.decks, db.deckVersions, db.matches, db.archetypes, db.sessions, db.cards, db.customMetrics],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.decks.clear(),
          db.deckVersions.clear(),
          db.matches.clear(),
          db.archetypes.clear(),
          db.sessions.clear(),
          db.cards.clear(),
          db.customMetrics.clear(),
        ]);
      }
      await Promise.all([
        db.decks.bulkPut(decks as Deck[]),
        db.deckVersions.bulkPut(deckVersions as DeckVersion[]),
        db.matches.bulkPut(matches as Match[]),
        db.archetypes.bulkPut(archetypes as OpponentArchetype[]),
        db.sessions.bulkPut(sessions as TestSession[]),
        db.cards.bulkPut(cards),
        db.customMetrics.bulkPut(customMetrics),
      ]);
    },
  );

  if (parsed.settings) {
    const { id: _id, ...rest } = parsed.settings;
    await saveSettings(rest);
  }

  return {
    decks: decks.length,
    deckVersions: deckVersions.length,
    matches: matches.length,
    archetypes: archetypes.length,
    sessions: sessions.length,
    cards: cards.length,
  };
}

// --- CSV ------------------------------------------------------------------

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const s = String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function toCsv(headers: string[], rows: Array<Array<unknown>>): string {
  const lines = [headers.map(csvCell).join(',')];
  for (const row of rows) lines.push(row.map(csvCell).join(','));
  return lines.join('\n');
}

export function matchesToCsv(
  matches: Match[],
  lookup: {
    deckName: (id: string) => string;
    versionName: (id: string) => string;
    archetypeName: (id: string) => string;
    sessionName: (id?: string) => string;
  },
): string {
  const headers = [
    'date',
    'mode',
    'format',
    'deck',
    'version',
    'opponent',
    'result',
    'bo3Score',
    'wentFirst',
    'session',
    'tournament',
    'round',
    'opponentName',
    'primaryReason',
    'earlySetup',
    'midgameSetup',
    'gameplanExecuted',
    'missingResource',
    'keyCard',
    'usefulTechCard',
    'deadCardInHand',
    'mulligans',
    'firstKO',
    'firstPrize',
    'prizeTradeIssue',
    'sequencingIssue',
    'benchIssue',
    'misplay',
    'slowPlayPressure',
    'notes',
  ];
  const rows = matches.map((m) => [
    m.date.slice(0, 10),
    m.mode,
    m.format,
    lookup.deckName(m.deckId),
    lookup.versionName(m.deckVersionId),
    lookup.archetypeName(m.opponentArchetypeId),
    m.result,
    m.bo3Score ?? '',
    m.wentFirst === true ? 'first' : m.wentFirst === false ? 'second' : 'unknown',
    lookup.sessionName(m.sessionId),
    m.tournamentName ?? '',
    m.round ?? '',
    m.opponentName ?? '',
    m.primaryReason,
    m.earlySetup,
    m.midgameSetup ?? '',
    m.gameplanExecuted ?? '',
    m.missingResource ?? '',
    m.keyCard ?? '',
    m.usefulTechCard ?? '',
    m.deadCardInHand ?? '',
    m.mulligans ?? '',
    m.firstKO ?? '',
    m.firstPrize ?? '',
    m.prizeTradeIssue ? 'yes' : '',
    m.sequencingIssue ? 'yes' : '',
    m.benchIssue ? 'yes' : '',
    m.misplay ? 'yes' : '',
    m.slowPlayPressure ? 'yes' : '',
    m.notes ?? '',
  ]);
  return toCsv(headers, rows);
}

export function decksToCsv(decks: Deck[]): string {
  return toCsv(
    ['name', 'styleTags', 'archived', 'description', 'notes', 'createdAt'],
    decks.map((d) => [
      d.name,
      d.styleTags.join('; '),
      d.archived ? 'yes' : 'no',
      d.description ?? '',
      d.notes ?? '',
      d.createdAt.slice(0, 10),
    ]),
  );
}

export function versionsToCsv(
  versions: DeckVersion[],
  deckName: (id: string) => string,
): string {
  return toCsv(
    ['name', 'deck', 'format', 'techTags', 'objectives', 'archived', 'notes', 'createdAt'],
    versions.map((v) => [
      v.name,
      deckName(v.deckId),
      v.format,
      v.techTags.join('; '),
      v.objectives.join('; '),
      v.archived ? 'yes' : 'no',
      v.notes ?? '',
      v.createdAt.slice(0, 10),
    ]),
  );
}

export function matchupsToCsv(
  matches: Match[],
  archetypeName: (id: string) => string,
): string {
  const records = winRateByMatchup(matches);
  return toCsv(
    ['matchup', 'matches', 'wins', 'losses', 'ties', 'winRate'],
    records.map((r) => [
      archetypeName(r.key),
      r.total,
      r.wins,
      r.losses,
      r.ties,
      isNaN(r.winRate) ? '' : pct(r.winRate, 1),
    ]),
  );
}

// --- ChatGPT text summary -------------------------------------------------

export interface SummaryLookups {
  deckName: (id: string) => string;
  versionName: (id: string) => string;
  archetypeName: (id: string) => string;
}

export function buildChatGptSummary(
  matches: Match[],
  decks: Deck[],
  versions: DeckVersion[],
  lookups: SummaryLookups,
  threshold = 5,
): string {
  if (!matches.length) {
    return 'Aucun match enregistré. Ajoutez des matchs pour générer un résumé.';
  }

  const dates = matches.map((m) => m.date).sort();
  const period = `${dates[0].slice(0, 10)} → ${dates[dates.length - 1].slice(0, 10)}`;
  const overall = tally(matches);

  const line = (label: string, r: { wins: number; losses: number; ties: number; total: number; winRate: number }) =>
    `  - ${label} : ${pct(r.winRate)} (${r.wins}-${r.losses}${r.ties ? `-${r.ties}` : ''}, ${r.total} games)${r.total < threshold ? ' [échantillon faible]' : ''}`;

  const out: string[] = [];
  out.push('# Résumé d’entraînement PokéSight');
  out.push('');
  out.push(`Période analysée : ${period}`);
  out.push(`Nombre total de matchs : ${overall.total}`);
  out.push(
    `Decks testés : ${decks.filter((d) => !d.archived).map((d) => d.name).join(', ') || '—'}`,
  );
  out.push(
    `Versions testées : ${versions.filter((v) => !v.archived).map((v) => v.name).join(', ') || '—'}`,
  );
  out.push('');
  out.push(`Winrate global : ${pct(overall.winRate)} (${overall.wins}V / ${overall.losses}D / ${overall.ties}É)`);
  out.push('');

  out.push('Winrate par deck :');
  for (const r of winRateByDeck(matches)) out.push(line(lookups.deckName(r.key), r));
  out.push('');

  out.push('Winrate par version :');
  for (const r of winRateByDeckVersion(matches)) out.push(line(lookups.versionName(r.key), r));
  out.push('');

  out.push('Winrate par match-up :');
  for (const r of winRateByMatchup(matches)) out.push(line(lookups.archetypeName(r.key), r));
  out.push('');

  const first = winRateGoingFirst(matches);
  const second = winRateGoingSecond(matches);
  out.push('Ordre de jeu :');
  out.push(line('En commençant', first));
  out.push(line('En jouant second', second));
  out.push('');

  out.push('Principales causes de défaite :');
  for (const r of topLossReasons(matches)) out.push(`  - ${r.key} (${r.count})`);
  out.push('');

  out.push('Ressources les plus souvent manquantes :');
  const missing = topMissingResources(matches);
  if (missing.length) for (const r of missing) out.push(`  - ${r.key} (${r.count})`);
  else out.push('  - (aucune enregistrée)');
  out.push('');

  out.push('Tech cards utiles :');
  const tech = usefulTechCardStats(matches);
  if (tech.length)
    for (const tc of tech)
      out.push(
        `  - ${tc.name} : notée dans ${tc.matchesNoted} games, ${isNaN(tc.winRateWhenNoted) ? 'n/a' : pct(tc.winRateWhenNoted)} de winrate quand notée`,
      );
  else out.push('  - (aucune enregistrée)');
  out.push('');

  const notable = matches
    .filter((m) => m.notes && m.notes.trim())
    .slice(-8)
    .map((m) => `  - [${m.date.slice(0, 10)} vs ${lookups.archetypeName(m.opponentArchetypeId)}] ${m.notes!.trim()}`);
  out.push('Notes importantes (récentes) :');
  if (notable.length) out.push(...notable);
  else out.push('  - (aucune enregistrée)');

  return out.join('\n');
}

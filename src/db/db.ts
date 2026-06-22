import Dexie, { type Table } from 'dexie';
import type {
  AppSettings,
  CardRecord,
  CustomMetric,
  Deck,
  DeckVersion,
  Match,
  OpponentArchetype,
  TestSession,
} from '../types';

// ---------------------------------------------------------------------------
// IndexedDB layer (via Dexie). All data is local-first; no backend required.
// ---------------------------------------------------------------------------

export const SETTINGS_ID = 'settings';

export const DEFAULT_SETTINGS: AppSettings = {
  id: SETTINGS_ID,
  theme: 'dark',
  language: 'fr',
  apiProvider: 'none',
  apiEnabled: false,
  defaultMode: 'PTCG Live',
  defaultFormat: 'BO1',
  sampleSizeThreshold: 5,
};

export class PokeSightDB extends Dexie {
  decks!: Table<Deck, string>;
  deckVersions!: Table<DeckVersion, string>;
  matches!: Table<Match, string>;
  archetypes!: Table<OpponentArchetype, string>;
  sessions!: Table<TestSession, string>;
  cards!: Table<CardRecord, string>;
  customMetrics!: Table<CustomMetric, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('pokesight');
    this.version(1).stores({
      decks: 'id, name, archived, createdAt',
      deckVersions: 'id, deckId, name, archived, createdAt',
      matches: 'id, date, deckId, deckVersionId, opponentArchetypeId, sessionId, result, mode, format, createdAt',
      archetypes: 'id, name, archived',
      sessions: 'id, name, dateStart, createdAt',
      cards: 'id, name, provider, providerId, setId',
      settings: 'id',
    });
    // v2 adds deck-specific custom metrics. Existing tables are unchanged, so
    // prior data migrates automatically.
    this.version(2).stores({
      customMetrics: 'id, name, deckId, deckVersionId, archived, createdAt',
    });
  }
}

export const db = new PokeSightDB();

/** Read settings, seeding defaults on first run. */
export async function getSettings(): Promise<AppSettings> {
  const existing = await db.settings.get(SETTINGS_ID);
  if (existing) return existing;
  await db.settings.put(DEFAULT_SETTINGS);
  return DEFAULT_SETTINGS;
}

export async function saveSettings(patch: Partial<AppSettings>): Promise<void> {
  const current = await getSettings();
  await db.settings.put({ ...current, ...patch, id: SETTINGS_ID });
}

/** Wipe every table (used by "Delete all data"). */
export async function clearAllData(): Promise<void> {
  await db.transaction(
    'rw',
    [db.decks, db.deckVersions, db.matches, db.archetypes, db.sessions, db.cards, db.customMetrics],
    async () => {
      await Promise.all([
        db.decks.clear(),
        db.deckVersions.clear(),
        db.matches.clear(),
        db.archetypes.clear(),
        db.sessions.clear(),
        db.cards.clear(),
        db.customMetrics.clear(),
      ]);
    },
  );
}

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getSettings, DEFAULT_SETTINGS, SETTINGS_ID } from '../db/db';
import type {
  AppSettings,
  CustomMetric,
  Deck,
  DeckVersion,
  Match,
  OpponentArchetype,
  TestSession,
} from '../types';
import { DEFAULT_ARCHETYPES } from '../lib/constants';
import { uid } from '../lib/utils';
import { EMPTY_FILTERS, applyFilters, type GlobalFilters } from '../lib/filters';

// ---------------------------------------------------------------------------
// App-wide store: live data from IndexedDB, global filters and lookup helpers.
// ---------------------------------------------------------------------------

interface AppContextValue {
  loading: boolean;
  decks: Deck[];
  versions: DeckVersion[];
  matches: Match[];
  archetypes: OpponentArchetype[];
  sessions: TestSession[];
  customMetrics: CustomMetric[];
  settings: AppSettings;

  /** Matches after global filters applied. */
  filteredMatches: Match[];
  filters: GlobalFilters;
  setFilters: (f: GlobalFilters) => void;
  resetFilters: () => void;

  // Lookups
  deckName: (id: string) => string;
  versionName: (id: string) => string;
  archetypeName: (id: string) => string;
  sessionName: (id?: string) => string;
  versionsForDeck: (deckId: string) => DeckVersion[];
  /** Active metrics applicable to a deck+version (global + deck + version scoped). */
  metricsFor: (deckId?: string, versionId?: string) => CustomMetric[];

  threshold: number;
  refreshKey: number;
  bumpRefresh: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<GlobalFilters>(EMPTY_FILTERS);
  const [refreshKey, setRefreshKey] = useState(0);

  const decks = useLiveQuery(() => db.decks.toArray(), [], undefined as Deck[] | undefined);
  const versions = useLiveQuery(() => db.deckVersions.toArray(), [], undefined as DeckVersion[] | undefined);
  const matches = useLiveQuery(() => db.matches.toArray(), [], undefined as Match[] | undefined);
  const archetypes = useLiveQuery(() => db.archetypes.toArray(), [], undefined as OpponentArchetype[] | undefined);
  const sessions = useLiveQuery(() => db.sessions.toArray(), [], undefined as TestSession[] | undefined);
  const customMetrics = useLiveQuery(() => db.customMetrics.toArray(), [], undefined as CustomMetric[] | undefined);
  // Read-only live query; seeding happens in the effect below so we never
  // write to the DB from inside a live-query observer.
  const settingsRow = useLiveQuery(() => db.settings.get(SETTINGS_ID), [], undefined);

  // First-run seed: settings + default opponent archetypes.
  useEffect(() => {
    void getSettings();
  }, []);

  useEffect(() => {
    if (archetypes && archetypes.length === 0) {
      const seed: OpponentArchetype[] = DEFAULT_ARCHETYPES.map((name) => ({
        id: uid('arch'),
        name,
        tags: [],
        notes: '',
        archived: false,
      }));
      void db.archetypes.bulkPut(seed);
    }
  }, [archetypes]);

  const loading =
    !decks || !versions || !matches || !archetypes || !sessions;

  const deckList = decks ?? [];
  const versionList = versions ?? [];
  const matchList = matches ?? [];
  const archetypeList = archetypes ?? [];
  const sessionList = sessions ?? [];
  const metricList = customMetrics ?? [];
  const settings = settingsRow ?? DEFAULT_SETTINGS;

  const deckMap = useMemo(() => new Map(deckList.map((d) => [d.id, d])), [deckList]);
  const versionMap = useMemo(() => new Map(versionList.map((v) => [v.id, v])), [versionList]);
  const archMap = useMemo(() => new Map(archetypeList.map((a) => [a.id, a])), [archetypeList]);
  const sessionMap = useMemo(() => new Map(sessionList.map((s) => [s.id, s])), [sessionList]);

  const versionIdsForTag = useMemo(() => {
    if (!filters.tag) return undefined;
    const tag = filters.tag.toLowerCase();
    const set = new Set<string>();
    for (const v of versionList) {
      const deck = deckMap.get(v.deckId);
      const tags = [...v.techTags, ...(deck?.styleTags ?? [])].map((t) => t.toLowerCase());
      if (tags.includes(tag)) set.add(v.id);
    }
    return set;
  }, [filters.tag, versionList, deckMap]);

  const filteredMatches = useMemo(
    () => applyFilters(matchList, filters, { versionIdsForTag }),
    [matchList, filters, versionIdsForTag],
  );

  const value: AppContextValue = {
    loading,
    decks: deckList,
    versions: versionList,
    matches: matchList,
    archetypes: archetypeList,
    sessions: sessionList,
    customMetrics: metricList,
    settings,
    filteredMatches,
    filters,
    setFilters,
    resetFilters: () => setFilters(EMPTY_FILTERS),
    deckName: (id) => deckMap.get(id)?.name ?? 'Unknown deck',
    versionName: (id) => versionMap.get(id)?.name ?? 'Unknown version',
    archetypeName: (id) => archMap.get(id)?.name ?? 'Unknown',
    sessionName: (id) => (id ? sessionMap.get(id)?.name ?? '—' : '—'),
    versionsForDeck: (deckId) => versionList.filter((v) => v.deckId === deckId),
    metricsFor: (deckId, versionId) =>
      metricList.filter(
        (m) =>
          !m.archived &&
          ((!m.deckId && !m.deckVersionId) || // global
            (m.deckId && m.deckId === deckId && !m.deckVersionId) || // deck-scoped
            (m.deckVersionId && m.deckVersionId === versionId)), // version-scoped
      ),
    threshold: settings.sampleSizeThreshold ?? 5,
    refreshKey,
    bumpRefresh: () => setRefreshKey((k) => k + 1),
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

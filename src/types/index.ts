// ---------------------------------------------------------------------------
// PokéSight — core domain models
// These models are deck-agnostic: they describe ANY Pokémon TCG deck/version.
// ---------------------------------------------------------------------------

export type GameMode =
  | 'PTCG Live'
  | 'IRL Local'
  | 'Tournament'
  | 'Friend Test'
  | 'Other';

export type MatchFormat = 'BO1' | 'BO3';

export type MatchResult = 'Win' | 'Loss' | 'Tie';

export type TriState = 'yes' | 'partial' | 'no' | 'unknown';

/**
 * Analytical classification of *why* a game went the way it did. Lets the app
 * answer "should I change my list or pilot better?" rather than just count W/L.
 */
export type ReasonCategory =
  | 'variance'
  | 'build'
  | 'pilot'
  | 'matchup'
  | 'tempo'
  | 'resource'
  | 'opponent-outplay';

/** Custom, deck-specific test milestone definition. */
export type MetricType = 'boolean' | 'tristate' | 'number' | 'text' | 'select';

export type MetricValue = boolean | string | number | null;

export interface CustomMetric {
  id: string;
  name: string;
  description?: string;
  type: MetricType;
  /** Choices when type === 'select'. */
  options?: string[];
  /** Scope: global (both undefined), per-deck, or per-version. */
  deckId?: string;
  deckVersionId?: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

/** One game inside a BO3 match (optional granular detail). */
export interface GameDetail {
  id: string;
  gameNumber: 1 | 2 | 3;
  result: MatchResult;
  wentFirst?: boolean | null;
  earlySetup?: TriState;
  primaryReason?: string;
  notes?: string;
}

/** Final decision drawn from a test session. */
export type SessionDecision =
  | 'keep-version'
  | 'cut-card'
  | 'add-card'
  | 'needs-more-testing'
  | 'abandon-version';

export interface Deck {
  id: string;
  name: string;
  description?: string;
  /** aggro, control, engine, combo, setup, one-prize, toolbox, tank... */
  styleTags: string[];
  notes?: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ParsedDeckCard {
  id: string;
  quantity: number;
  name: string;
  setCode?: string;
  number?: string;
  category?: 'Pokemon' | 'Trainer' | 'Energy' | 'Unknown';
  rawLine: string;
  apiCardId?: string;
}

export interface DeckVersion {
  id: string;
  deckId: string;
  name: string;
  description?: string;
  decklistRaw: string;
  parsedCards: ParsedDeckCard[];
  /** Standard / Expanded / Local / Custom (free string for flexibility) */
  format: string;
  techTags: string[];
  objectives: string[];
  notes?: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OpponentArchetype {
  id: string;
  name: string;
  tags: string[];
  notes?: string;
  archived: boolean;
  // --- Matchup preparation sheet (all optional) ---
  gamePlan?: string;
  threats?: string;
  targetPriority?: string;
  problemCards?: string;
  usefulTechs?: string;
  commonMistakes?: string;
  tournamentNotes?: string;
  /** Id of the deck version recommended into this matchup. */
  recommendedVersionId?: string;
}

export interface TestSession {
  id: string;
  name: string;
  dateStart: string;
  dateEnd?: string;
  objective?: string;
  notes?: string;
  deckIds: string[];
  // --- Testing plan (all optional) ---
  deckVersionIds?: string[];
  targetMatchupIds?: string[];
  plannedGames?: number;
  conclusion?: string;
  decision?: SessionDecision;
  createdAt: string;
  updatedAt: string;
}

export interface Match {
  id: string;
  date: string;
  mode: GameMode;
  format: MatchFormat;
  deckId: string;
  deckVersionId: string;
  opponentArchetypeId: string;
  opponentName?: string;
  sessionId?: string;
  tournamentName?: string;
  round?: string;
  result: MatchResult;
  /** 2-0 / 2-1 / 1-2 / 0-2 / N/A */
  bo3Score?: string;
  /** true = went first, false = went second, null/undefined = unknown */
  wentFirst?: boolean | null;
  mulligans?: number;
  firstKO?: 'me' | 'opponent' | 'none' | 'unknown';
  firstPrize?: 'me' | 'opponent' | 'unknown';
  earlySetup: TriState;
  midgameSetup?: TriState;
  gameplanExecuted?: TriState;
  primaryReason: string;
  /** Higher-level classification of the result driver (analytical). */
  reasonCategory?: ReasonCategory;
  /** Optional per-game breakdown for BO3 matches. */
  games?: GameDetail[];
  /** Values for custom metrics, keyed by CustomMetric id. */
  metricValues?: Record<string, MetricValue>;
  missingResource?: string;
  deadCardInHand?: string;
  keyCard?: string;
  usefulTechCard?: string;
  prizeTradeIssue?: boolean;
  sequencingIssue?: boolean;
  benchIssue?: boolean;
  misplay?: boolean;
  slowPlayPressure?: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CardRecord {
  id: string;
  provider: 'tcgdex' | 'scrydex' | 'manual';
  providerId?: string;
  name: string;
  category?: string;
  types?: string[];
  hp?: string;
  setId?: string;
  setName?: string;
  number?: string;
  imageUrl?: string;
  raw?: unknown;
  updatedAt: string;
}

/** App-wide settings persisted locally. */
export interface AppSettings {
  id: string; // always "settings"
  theme: 'dark' | 'light';
  language: 'fr' | 'en';
  apiProvider: 'none' | 'tcgdex' | 'scrydex';
  apiEnabled: boolean;
  defaultMode: GameMode;
  defaultFormat: MatchFormat;
  sampleSizeThreshold: number;
  /** Active deck/version pre-selected when adding a match. */
  activeDeckId?: string;
  activeVersionId?: string;
}

/** Shape of the full JSON export/import payload. */
export interface ExportBundle {
  app: 'PokeSight';
  version: number;
  exportedAt: string;
  decks: Deck[];
  deckVersions: DeckVersion[];
  matches: Match[];
  archetypes: OpponentArchetype[];
  sessions: TestSession[];
  cards: CardRecord[];
  customMetrics?: CustomMetric[];
  settings?: AppSettings;
}

import type { GameMode, MatchFormat } from '../types';

// ---------------------------------------------------------------------------
// Static option lists. These are seeds/defaults — the app stays deck-agnostic
// and users can add their own archetypes, tags, etc. at runtime.
// ---------------------------------------------------------------------------

export const GAME_MODES: GameMode[] = [
  'PTCG Live',
  'IRL Local',
  'Tournament',
  'Friend Test',
  'Other',
];

export const MATCH_FORMATS: MatchFormat[] = ['BO1', 'BO3'];

export const BO3_SCORES = ['2-0', '2-1', '1-2', '0-2', 'N/A'];

export const DECK_FORMATS = ['Standard', 'Expanded', 'Local', 'Custom'];

export const TRISTATE_OPTIONS = ['yes', 'partial', 'no', 'unknown'] as const;

export const DECK_STYLE_TAGS = [
  'aggro',
  'control',
  'engine',
  'combo',
  'setup',
  'one-prize',
  'toolbox',
  'tank',
  'midrange',
  'disruption',
  'mill',
];

export const TECH_TAG_SUGGESTIONS = [
  'Noctowl',
  'Regigigas',
  '3 Boss',
  '13 Energy',
  '14 Energy',
  'consistency',
  'anti-Dragapult',
  'anti-control',
  'anti-Tera',
  'BO1',
  'BO3',
  'local meta',
  'tournament',
];

// Primary reasons are split so the UI can group win vs loss causes,
// but they are stored as a single free string on the match. French-first.
export const LOSS_REASONS = [
  'brick / main morte',
  'mauvais mulligan',
  'setup trop lent',
  'pas assez d’Énergies',
  'pas de Supporter',
  'pas de Stadium',
  'pas de switch / mobilité',
  'pas de gust / Boss au bon moment',
  'pas de recovery',
  'prize trade défavorable',
  'mauvais bench',
  'mauvaise séquence',
  'mauvais target',
  'mauvais timing de disruption',
  'mauvais calcul de dégâts',
  'oubli d’un effet',
  'match-up défavorable',
  'adversaire plus rapide',
  'slow play / pression de temps',
];

export const WIN_REASONS = [
  'victoire — setup rapide',
  'victoire — meilleur prize trade',
  'victoire — tech card',
  'victoire — disruption',
  'victoire — gust final',
  'victoire — erreur adverse',
];

export const PRIMARY_REASONS = [...LOSS_REASONS, ...WIN_REASONS, 'autre'];

// Used by stats/insights to decide whether a reason reads as a "win cause".
export const WIN_REASON_SET = new Set(WIN_REASONS);

export const DEFAULT_ARCHETYPES = [
  'Dragapult',
  'Gardevoir',
  'Charizard',
  'Hydrapple',
  'Mega Lucario ex',
  "N's Zoroark",
  'Crustle',
  'Slowking',
  'Alakazam',
  'Ogerpon Box',
  'Raging Bolt',
  'Miraidon',
  'Roaring Moon',
  'Ancient Box',
  'Lost Box',
  'Lugia',
  'Chien-Pao',
  'Other',
];

// Analytical result-cause categories — answers "build vs pilot vs variance?".
export const REASON_CATEGORIES: { value: import('../types').ReasonCategory; label: string; hint: string }[] = [
  { value: 'variance', label: 'Variance', hint: 'brick, bad mulligan, prized key card' },
  { value: 'build', label: 'Build issue', hint: 'not enough gust / draw / recovery' },
  { value: 'pilot', label: 'Pilot issue', hint: 'sequencing, bench, target, forgot effect' },
  { value: 'matchup', label: 'Matchup', hint: 'naturally unfavourable matchup' },
  { value: 'tempo', label: 'Tempo', hint: 'opponent faster, setup too slow' },
  { value: 'resource', label: 'Resource', hint: 'missing Energy / Stadium / Supporter / Switch' },
  { value: 'opponent-outplay', label: 'Opponent outplay', hint: 'they simply played better' },
];

export const SESSION_DECISIONS: { value: import('../types').SessionDecision; label: string }[] = [
  { value: 'keep-version', label: 'Keep version' },
  { value: 'cut-card', label: 'Cut a card' },
  { value: 'add-card', label: 'Add a card' },
  { value: 'needs-more-testing', label: 'Needs more testing' },
  { value: 'abandon-version', label: 'Abandon version' },
];

export const METRIC_TYPES: { value: import('../types').MetricType; label: string }[] = [
  { value: 'boolean', label: 'Yes / No' },
  { value: 'tristate', label: 'Yes / Partial / No' },
  { value: 'number', label: 'Number' },
  { value: 'select', label: 'Single choice' },
  { value: 'text', label: 'Free text' },
];

// Example deck-specific milestones, offered as quick-add suggestions.
export const METRIC_SUGGESTIONS = [
  'Key evolution online T2',
  'Main attacker ready T3',
  'Energy acceleration online',
  'Stadium found on time',
  'Boss available when needed',
  'Setup target achieved',
  'Prize trade favorable',
];

export const MISSING_RESOURCE_SUGGESTIONS = [
  'Énergie',
  'Supporter',
  'Supporter de pioche',
  'Boss / gust',
  'Stadium',
  'Switch',
  'Pokémon de base',
  'Évolution',
  'Recovery',
  'Outil',
];

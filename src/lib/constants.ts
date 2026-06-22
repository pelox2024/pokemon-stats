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
// but they are stored as a single free string on the match.
export const LOSS_REASONS = [
  'brick / dead hand',
  'bad mulligan',
  'setup too slow',
  'not enough Energy',
  'no Supporter',
  'no Stadium',
  'no switch / mobility',
  'no gust / Boss at the right time',
  'no recovery',
  'unfavorable prize trade',
  'bad bench',
  'bad sequencing',
  'bad target',
  'bad disruption timing',
  'bad damage math',
  'forgot an effect',
  'unfavorable match-up',
  'opponent faster',
  'slow play / time pressure',
];

export const WIN_REASONS = [
  'win — fast setup',
  'win — better prize trade',
  'win — tech card',
  'win — disruption',
  'win — final gust',
  'win — opponent mistake',
];

export const PRIMARY_REASONS = [...LOSS_REASONS, ...WIN_REASONS, 'other'];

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

export const MISSING_RESOURCE_SUGGESTIONS = [
  'Energy',
  'Supporter',
  'Draw Supporter',
  'Boss / gust',
  'Stadium',
  'Switch',
  'Basic Pokémon',
  'Evolution',
  'Recovery',
  'Tool',
];

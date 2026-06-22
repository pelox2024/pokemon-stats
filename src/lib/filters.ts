import type { Match } from '../types';

// ---------------------------------------------------------------------------
// Global filter model shared by every dashboard.
// ---------------------------------------------------------------------------

export interface GlobalFilters {
  dateFrom?: string; // YYYY-MM-DD
  dateTo?: string;
  deckId?: string;
  deckVersionId?: string;
  opponentArchetypeId?: string;
  mode?: string;
  format?: string;
  /** 'first' | 'second' | 'unknown' */
  turnOrder?: string;
  sessionId?: string;
  result?: string;
  tag?: string; // matches deck/version tag (resolved by caller-supplied set)
}

export const EMPTY_FILTERS: GlobalFilters = {};

export function hasActiveFilters(f: GlobalFilters): boolean {
  return Object.values(f).some((v) => v !== undefined && v !== '');
}

export interface FilterContext {
  /** ids of deck versions whose deck/tech tags include the active tag */
  versionIdsForTag?: Set<string>;
}

export function applyFilters(
  matches: Match[],
  f: GlobalFilters,
  ctx: FilterContext = {},
): Match[] {
  return matches.filter((m) => {
    if (f.dateFrom && m.date.slice(0, 10) < f.dateFrom) return false;
    if (f.dateTo && m.date.slice(0, 10) > f.dateTo) return false;
    if (f.deckId && m.deckId !== f.deckId) return false;
    if (f.deckVersionId && m.deckVersionId !== f.deckVersionId) return false;
    if (f.opponentArchetypeId && m.opponentArchetypeId !== f.opponentArchetypeId) return false;
    if (f.mode && m.mode !== f.mode) return false;
    if (f.format && m.format !== f.format) return false;
    if (f.sessionId && m.sessionId !== f.sessionId) return false;
    if (f.result && m.result !== f.result) return false;
    if (f.turnOrder) {
      const order = m.wentFirst === true ? 'first' : m.wentFirst === false ? 'second' : 'unknown';
      if (order !== f.turnOrder) return false;
    }
    if (f.tag && ctx.versionIdsForTag && !ctx.versionIdsForTag.has(m.deckVersionId)) {
      return false;
    }
    return true;
  });
}

import type { Match } from '../types';
import { WIN_REASON_SET } from './constants';

// ---------------------------------------------------------------------------
// Pure statistics functions. None of these mutate input or touch the DB.
// They are defensive: empty arrays and missing fields never throw.
// ---------------------------------------------------------------------------

export interface WinRecord {
  wins: number;
  losses: number;
  ties: number;
  total: number;
  /** Win rate computed over decisive games (wins + losses); ties excluded. */
  winRate: number;
}

export interface GroupedWinRecord extends WinRecord {
  key: string;
}

const EMPTY: WinRecord = { wins: 0, losses: 0, ties: 0, total: 0, winRate: NaN };

export function tally(matches: Match[]): WinRecord {
  if (!matches.length) return { ...EMPTY };
  let wins = 0;
  let losses = 0;
  let ties = 0;
  for (const m of matches) {
    if (m.result === 'Win') wins++;
    else if (m.result === 'Loss') losses++;
    else if (m.result === 'Tie') ties++;
  }
  const decisive = wins + losses;
  return {
    wins,
    losses,
    ties,
    total: matches.length,
    winRate: decisive > 0 ? wins / decisive : NaN,
  };
}

export function totalMatches(matches: Match[]): number {
  return matches.length;
}

export function winRate(matches: Match[]): number {
  return tally(matches).winRate;
}

/** Generic grouping helper returning a sorted array of win records. */
function groupBy(
  matches: Match[],
  keyFn: (m: Match) => string | undefined | null,
): GroupedWinRecord[] {
  const buckets = new Map<string, Match[]>();
  for (const m of matches) {
    const k = keyFn(m);
    if (k === undefined || k === null || k === '') continue;
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k)!.push(m);
  }
  return Array.from(buckets.entries())
    .map(([key, ms]) => ({ key, ...tally(ms) }))
    .sort((a, b) => b.total - a.total);
}

export function winRateByDeck(matches: Match[]): GroupedWinRecord[] {
  return groupBy(matches, (m) => m.deckId);
}

export function winRateByDeckVersion(matches: Match[]): GroupedWinRecord[] {
  return groupBy(matches, (m) => m.deckVersionId);
}

export function winRateByMatchup(matches: Match[]): GroupedWinRecord[] {
  return groupBy(matches, (m) => m.opponentArchetypeId);
}

export function winRateByMode(matches: Match[]): GroupedWinRecord[] {
  return groupBy(matches, (m) => m.mode);
}

export function winRateByFormat(matches: Match[]): GroupedWinRecord[] {
  return groupBy(matches, (m) => m.format);
}

export function winRateGoingFirst(matches: Match[]): WinRecord {
  return tally(matches.filter((m) => m.wentFirst === true));
}

export function winRateGoingSecond(matches: Match[]): WinRecord {
  return tally(matches.filter((m) => m.wentFirst === false));
}

// --- Setup analysis -------------------------------------------------------

/** Share of matches where early setup was logged as "yes". */
export function setupSuccessRate(matches: Match[]): number {
  const logged = matches.filter((m) => m.earlySetup && m.earlySetup !== 'unknown');
  if (!logged.length) return NaN;
  const success = logged.filter((m) => m.earlySetup === 'yes').length;
  return success / logged.length;
}

export function winRateWithSetupSuccess(matches: Match[]): WinRecord {
  return tally(matches.filter((m) => m.earlySetup === 'yes'));
}

export function winRateWithoutSetupSuccess(matches: Match[]): WinRecord {
  return tally(
    matches.filter((m) => m.earlySetup === 'no' || m.earlySetup === 'partial'),
  );
}

// --- Reason / resource frequency ------------------------------------------

export interface CountEntry {
  key: string;
  count: number;
}

function frequency(values: Array<string | undefined | null>): CountEntry[] {
  const map = new Map<string, number>();
  for (const v of values) {
    if (!v) continue;
    map.set(v, (map.get(v) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count);
}

export function topWinReasons(matches: Match[], limit = 5): CountEntry[] {
  return frequency(
    matches
      .filter((m) => m.result === 'Win')
      .map((m) => m.primaryReason),
  ).slice(0, limit);
}

export function topLossReasons(matches: Match[], limit = 5): CountEntry[] {
  return frequency(
    matches
      .filter((m) => m.result === 'Loss')
      .map((m) => m.primaryReason),
  ).slice(0, limit);
}

export function topMissingResources(matches: Match[], limit = 5): CountEntry[] {
  return frequency(matches.map((m) => m.missingResource)).slice(0, limit);
}

// --- Matchup helpers ------------------------------------------------------

export function bestMatchups(
  matches: Match[],
  minSample = 3,
): GroupedWinRecord[] {
  return winRateByMatchup(matches)
    .filter((r) => r.total >= minSample && !isNaN(r.winRate))
    .sort((a, b) => b.winRate - a.winRate);
}

export function worstMatchups(
  matches: Match[],
  minSample = 3,
): GroupedWinRecord[] {
  return winRateByMatchup(matches)
    .filter((r) => r.total >= minSample && !isNaN(r.winRate))
    .sort((a, b) => a.winRate - b.winRate);
}

/** Best-performing deck version against a single opponent archetype. */
export function bestDeckVersionByMatchup(
  matches: Match[],
  opponentArchetypeId: string,
  minSample = 2,
): GroupedWinRecord | null {
  const relevant = matches.filter(
    (m) => m.opponentArchetypeId === opponentArchetypeId,
  );
  const versions = winRateByDeckVersion(relevant)
    .filter((r) => r.total >= minSample && !isNaN(r.winRate))
    .sort((a, b) => b.winRate - a.winRate);
  return versions[0] ?? null;
}

// --- Tech card stats ------------------------------------------------------

export interface TechCardStat {
  name: string;
  matchesNoted: number;
  winsWhenNoted: number;
  winRateWhenNoted: number;
}

export function usefulTechCardStats(matches: Match[]): TechCardStat[] {
  const map = new Map<string, { noted: number; wins: number; losses: number }>();
  for (const m of matches) {
    const tc = m.usefulTechCard?.trim();
    if (!tc) continue;
    if (!map.has(tc)) map.set(tc, { noted: 0, wins: 0, losses: 0 });
    const entry = map.get(tc)!;
    entry.noted++;
    if (m.result === 'Win') entry.wins++;
    else if (m.result === 'Loss') entry.losses++;
  }
  return Array.from(map.entries())
    .map(([name, e]) => {
      const decisive = e.wins + e.losses;
      return {
        name,
        matchesNoted: e.noted,
        winsWhenNoted: e.wins,
        winRateWhenNoted: decisive > 0 ? e.wins / decisive : NaN,
      };
    })
    .sort((a, b) => b.matchesNoted - a.matchesNoted);
}

// --- Sample size ----------------------------------------------------------

export function sampleSizeWarning(sample: number, threshold = 5): boolean {
  return sample < threshold;
}

/** Frequency of any boolean issue flags, for insight generation. */
export function issueFlagFrequency(matches: Match[]): CountEntry[] {
  const flags: Array<[keyof Match, string]> = [
    ['prizeTradeIssue', 'prize trade issue'],
    ['sequencingIssue', 'sequencing issue'],
    ['benchIssue', 'bench issue'],
    ['misplay', 'misplay'],
    ['slowPlayPressure', 'slow play / time pressure'],
  ];
  const result: CountEntry[] = [];
  for (const [key, label] of flags) {
    const count = matches.filter((m) => m[key] === true).length;
    if (count > 0) result.push({ key: label, count });
  }
  return result.sort((a, b) => b.count - a.count);
}

export { WIN_REASON_SET };

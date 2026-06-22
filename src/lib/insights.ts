import type { Deck, DeckVersion, Match, OpponentArchetype } from '../types';
import {
  tally,
  winRateByDeckVersion,
  winRateGoingFirst,
  winRateGoingSecond,
  winRateWithSetupSuccess,
  winRateWithoutSetupSuccess,
  topLossReasons,
  topMissingResources,
  usefulTechCardStats,
  bestMatchups,
  worstMatchups,
} from './stats';
import { pct } from './utils';

// ---------------------------------------------------------------------------
// Automatic, plain-language insights. Each insight carries a tone so the UI
// can colour it, plus a flag when it leans on a weak sample.
// ---------------------------------------------------------------------------

export interface Insight {
  id: string;
  text: string;
  tone: 'good' | 'bad' | 'neutral' | 'warning';
  lowSample?: boolean;
}

export interface InsightContext {
  matches: Match[];
  decks: Deck[];
  versions: DeckVersion[];
  archetypes: OpponentArchetype[];
  threshold: number;
}

export function generateInsights(ctx: InsightContext): Insight[] {
  const { matches, versions, archetypes, threshold } = ctx;
  const out: Insight[] = [];
  if (matches.length < 2) return out;

  const versionName = (id: string) =>
    versions.find((v) => v.id === id)?.name ?? 'Unknown version';
  const archName = (id: string) =>
    archetypes.find((a) => a.id === id)?.name ?? 'Unknown';

  // --- Best version by win rate (with sample-size caveat) ------------------
  const byVersion = winRateByDeckVersion(matches).filter((r) => !isNaN(r.winRate));
  const bestVersion = [...byVersion].sort((a, b) => b.winRate - a.winRate)[0];
  if (bestVersion) {
    const low = bestVersion.total < threshold;
    out.push({
      id: 'best-version',
      tone: low ? 'warning' : 'good',
      lowSample: low,
      text: low
        ? `"${versionName(bestVersion.key)}" has your best win rate (${pct(bestVersion.winRate)}), but only over ${bestVersion.total} matches — low sample size.`
        : `"${versionName(bestVersion.key)}" is your best-performing version at ${pct(bestVersion.winRate)} over ${bestVersion.total} matches.`,
    });
  }

  // --- Turn order ----------------------------------------------------------
  const first = winRateGoingFirst(matches);
  const second = winRateGoingSecond(matches);
  if (first.total >= 3 && second.total >= 3 && !isNaN(first.winRate) && !isNaN(second.winRate)) {
    const diff = first.winRate - second.winRate;
    if (Math.abs(diff) >= 0.15) {
      out.push({
        id: 'turn-order',
        tone: 'neutral',
        text:
          diff > 0
            ? `You win a lot more going first (${pct(first.winRate)}) than going second (${pct(second.winRate)}).`
            : `You actually perform better going second (${pct(second.winRate)}) than going first (${pct(first.winRate)}).`,
      });
    }
  }

  // --- Setup correlation ---------------------------------------------------
  const withSetup = winRateWithSetupSuccess(matches);
  const withoutSetup = winRateWithoutSetupSuccess(matches);
  if (withSetup.total >= 3 && withoutSetup.total >= 3) {
    out.push({
      id: 'setup-correlation',
      tone: 'neutral',
      text: `When early setup succeeds you win ${pct(withSetup.winRate)} (${withSetup.total} games); when it's partial or failed you drop to ${pct(withoutSetup.winRate)} (${withoutSetup.total} games).`,
    });
  }

  // --- Loss reasons --------------------------------------------------------
  const losses = topLossReasons(matches, 3);
  if (losses.length) {
    out.push({
      id: 'loss-reasons',
      tone: 'bad',
      text: `Your losses come mostly from: ${losses.map((l) => `${l.key} (${l.count})`).join(', ')}.`,
    });
  }

  // --- Missing resources ---------------------------------------------------
  const missing = topMissingResources(matches, 3);
  if (missing.length) {
    out.push({
      id: 'missing-resources',
      tone: 'warning',
      text: `Most frequently missing resources: ${missing.map((m) => `${m.key} (${m.count})`).join(', ')}.`,
    });
  }

  // --- Tech cards ----------------------------------------------------------
  for (const t of usefulTechCardStats(matches).slice(0, 2)) {
    if (t.matchesNoted >= 3 && !isNaN(t.winRateWhenNoted)) {
      out.push({
        id: `tech-${t.name}`,
        tone: t.winRateWhenNoted >= 0.5 ? 'good' : 'neutral',
        lowSample: t.matchesNoted < threshold,
        text: `Tech card "${t.name}" is marked useful in ${t.matchesNoted} games, with a ${pct(t.winRateWhenNoted)} win rate when noted.`,
      });
    }
  }

  // --- Best / worst matchups ----------------------------------------------
  const best = bestMatchups(matches, 3)[0];
  const worst = worstMatchups(matches, 3)[0];
  if (best && worst && best.key !== worst.key) {
    out.push({
      id: 'matchup-spread',
      tone: 'neutral',
      text: `Best matchup so far: ${archName(best.key)} (${pct(best.winRate)}). Toughest: ${archName(worst.key)} (${pct(worst.winRate)}).`,
    });
  }

  // --- Per-matchup version recommendation ---------------------------------
  // For the most-played matchup, find which version performs best vs worst.
  const matchupCounts = new Map<string, number>();
  for (const m of matches) {
    matchupCounts.set(m.opponentArchetypeId, (matchupCounts.get(m.opponentArchetypeId) ?? 0) + 1);
  }
  const topMatchup = [...matchupCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (topMatchup && topMatchup[1] >= 4) {
    const sub = matches.filter((m) => m.opponentArchetypeId === topMatchup[0]);
    const subVersions = winRateByDeckVersion(sub)
      .filter((r) => r.total >= 2 && !isNaN(r.winRate))
      .sort((a, b) => b.winRate - a.winRate);
    if (subVersions.length >= 2) {
      const top = subVersions[0];
      const bottom = subVersions[subVersions.length - 1];
      out.push({
        id: 'version-vs-matchup',
        tone: 'neutral',
        lowSample: top.total < threshold,
        text: `Against ${archName(topMatchup[0])}, "${versionName(top.key)}" performs best (${pct(top.winRate)}), while "${versionName(bottom.key)}" struggles (${pct(bottom.winRate)}).`,
      });
    }

    // Dominant loss cause for that matchup.
    const subLosses = topLossReasons(sub, 1);
    if (subLosses.length && sub.filter((m) => m.result === 'Loss').length >= 2) {
      out.push({
        id: 'matchup-loss-cause',
        tone: 'bad',
        text: `Against ${archName(topMatchup[0])}, your main problem seems to be "${subLosses[0].key}".`,
      });
    }
  }

  // --- Overall sample warning ---------------------------------------------
  const overall = tally(matches);
  if (overall.total < threshold) {
    out.push({
      id: 'overall-sample',
      tone: 'warning',
      lowSample: true,
      text: `You only have ${overall.total} matches recorded — treat every stat as directional until you reach ${threshold}+.`,
    });
  }

  return out;
}

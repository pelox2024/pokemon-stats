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
  lossReasonCategories,
  recentForm,
} from './stats';
import { pct } from './utils';
import { t } from '../i18n/fr';

// ---------------------------------------------------------------------------
// Automatic, plain-language insights (French). Each carries a tone (for colour)
// and a priority (for badges), plus a flag when it leans on a weak sample.
// ---------------------------------------------------------------------------

export interface Insight {
  id: string;
  text: string;
  tone: 'good' | 'bad' | 'neutral' | 'warning';
  priority: 'high' | 'medium' | 'low';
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
    versions.find((v) => v.id === id)?.name ?? 'version inconnue';
  const archName = (id: string) =>
    archetypes.find((a) => a.id === id)?.name ?? 'inconnu';

  // Best version by win rate (with sample caveat).
  const byVersion = winRateByDeckVersion(matches).filter((r) => !isNaN(r.winRate));
  const bestVersion = [...byVersion].sort((a, b) => b.winRate - a.winRate)[0];
  if (bestVersion) {
    const low = bestVersion.total < threshold;
    out.push({
      id: 'best-version',
      tone: low ? 'warning' : 'good',
      priority: low ? 'medium' : 'low',
      lowSample: low,
      text: low
        ? `« ${versionName(bestVersion.key)} » a ton meilleur winrate (${pct(bestVersion.winRate)}), mais seulement sur ${bestVersion.total} matchs — échantillon faible.`
        : `« ${versionName(bestVersion.key)} » est ta version la plus performante : ${pct(bestVersion.winRate)} sur ${bestVersion.total} matchs.`,
    });
  }

  // Setup correlation (high priority — it's actionable).
  const withSetup = winRateWithSetupSuccess(matches);
  const withoutSetup = winRateWithoutSetupSuccess(matches);
  if (withSetup.total >= 3 && withoutSetup.total >= 3) {
    const gap = (withSetup.winRate || 0) - (withoutSetup.winRate || 0);
    out.push({
      id: 'setup-correlation',
      tone: gap > 0.15 ? 'bad' : 'neutral',
      priority: gap > 0.15 ? 'high' : 'medium',
      text: `Tu gagnes ${pct(withSetup.winRate)} quand le setup early est réussi, contre ${pct(withoutSetup.winRate)} quand il est partiel ou raté.`,
    });
  }

  // Turn order.
  const first = winRateGoingFirst(matches);
  const second = winRateGoingSecond(matches);
  if (first.total >= 3 && second.total >= 3 && !isNaN(first.winRate) && !isNaN(second.winRate)) {
    const diff = first.winRate - second.winRate;
    if (Math.abs(diff) >= 0.15) {
      out.push({
        id: 'turn-order',
        tone: 'neutral',
        priority: 'medium',
        text:
          diff > 0
            ? `Tu gagnes nettement plus en commençant (${pct(first.winRate)}) qu’en jouant second (${pct(second.winRate)}).`
            : `Tu performes mieux en jouant second (${pct(second.winRate)}) qu’en commençant (${pct(first.winRate)}).`,
      });
    }
  }

  // Build vs pilot vs variance (loss reason categories).
  const cats = lossReasonCategories(matches);
  if (cats.length && matches.filter((m) => m.result === 'Loss').length >= 4) {
    const top = cats[0];
    const label = t.reasonCategory[top.key as keyof typeof t.reasonCategory] ?? top.key;
    out.push({
      id: 'loss-category',
      tone: 'bad',
      priority: 'high',
      text: `La majorité de tes défaites relèvent de « ${label} » (${top.count}). ${
        top.key === 'build' || top.key === 'resource'
          ? 'Piste : ajuster la liste.'
          : top.key === 'pilot'
            ? 'Piste : travailler le pilotage.'
            : 'Piste : surtout de la variance / matchup.'
      }`,
    });
  }

  // Loss reasons (free text).
  const losses = topLossReasons(matches, 3);
  if (losses.length) {
    out.push({
      id: 'loss-reasons',
      tone: 'bad',
      priority: 'medium',
      text: `Tes défaites viennent surtout de : ${losses.map((l) => `${l.key} (${l.count})`).join(', ')}.`,
    });
  }

  // Missing resources.
  const missing = topMissingResources(matches, 3);
  if (missing.length) {
    out.push({
      id: 'missing-resources',
      tone: 'warning',
      priority: 'medium',
      text: `Ressources les plus souvent manquantes : ${missing.map((m) => `${m.key} (${m.count})`).join(', ')}.`,
    });
  }

  // Tech cards.
  for (const tc of usefulTechCardStats(matches).slice(0, 2)) {
    if (tc.matchesNoted >= 3 && !isNaN(tc.winRateWhenNoted)) {
      out.push({
        id: `tech-${tc.name}`,
        tone: tc.winRateWhenNoted >= 0.5 ? 'good' : 'neutral',
        priority: 'low',
        lowSample: tc.matchesNoted < threshold,
        text: `La tech card « ${tc.name} » est notée utile dans ${tc.matchesNoted} games (${pct(tc.winRateWhenNoted)} de winrate quand elle est notée).`,
      });
    }
  }

  // Best / worst matchups.
  const best = bestMatchups(matches, 3)[0];
  const worst = worstMatchups(matches, 3)[0];
  if (best && worst && best.key !== worst.key) {
    out.push({
      id: 'matchup-spread',
      tone: 'neutral',
      priority: 'low',
      text: `Meilleur match-up : ${archName(best.key)} (${pct(best.winRate)}). Le plus difficile : ${archName(worst.key)} (${pct(worst.winRate)}).`,
    });
  }

  // Per-matchup version recommendation + dominant loss cause.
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
      const tv = subVersions[0];
      const bv = subVersions[subVersions.length - 1];
      out.push({
        id: 'version-vs-matchup',
        tone: 'neutral',
        priority: 'medium',
        lowSample: tv.total < threshold,
        text: `Contre ${archName(topMatchup[0])}, « ${versionName(tv.key)} » performe mieux (${pct(tv.winRate)}) que « ${versionName(bv.key)} » (${pct(bv.winRate)}).`,
      });
    }
  }

  // Recent form.
  const form = recentForm(matches, 10);
  if (form.recentGames >= 6 && !isNaN(form.recent) && !isNaN(form.prior) && Math.abs(form.recent - form.prior) >= 0.15) {
    out.push({
      id: 'recent-form',
      tone: form.recent > form.prior ? 'good' : 'bad',
      priority: 'low',
      text:
        form.recent > form.prior
          ? `Ta forme récente s’améliore : ${pct(form.recent)} sur tes 10 derniers matchs.`
          : `Ta forme récente baisse : ${pct(form.recent)} sur tes 10 derniers matchs.`,
    });
  }

  // Overall sample.
  const overall = tally(matches);
  if (overall.total < threshold) {
    out.push({
      id: 'overall-sample',
      tone: 'warning',
      priority: 'high',
      lowSample: true,
      text: `Tu n’as que ${overall.total} matchs enregistrés — considère chaque stat comme indicative jusqu’à ${threshold}+.`,
    });
  }

  // Sort by priority for display.
  const rank = { high: 0, medium: 1, low: 2 };
  return out.sort((a, b) => rank[a.priority] - rank[b.priority]);
}

/** A single recommended "next test" sentence for the dashboard. */
export function nextTestRecommendation(
  matches: Match[],
  versions: DeckVersion[],
  archetypes: OpponentArchetype[],
  threshold: number,
): string | null {
  if (matches.length === 0) return null;

  const versionName = (id: string) =>
    versions.find((v) => v.id === id)?.name ?? 'cette version';
  const archName = (id: string) =>
    archetypes.find((a) => a.id === id)?.name ?? 'cet adversaire';

  // 1) A promising-but-undertested version.
  const byVersion = winRateByDeckVersion(matches).filter((r) => !isNaN(r.winRate));
  const promising = [...byVersion]
    .filter((r) => r.winRate >= 0.55 && r.total < 20)
    .sort((a, b) => b.winRate - a.winRate)[0];
  if (promising) {
    return `« ${versionName(promising.key)} » est prometteuse (${pct(promising.winRate)} sur ${promising.total} matchs). Continue jusqu’à 20 matchs avant de conclure.`;
  }

  // 2) A matchup with too little data.
  const matchupCounts = new Map<string, number>();
  for (const m of matches) {
    matchupCounts.set(m.opponentArchetypeId, (matchupCounts.get(m.opponentArchetypeId) ?? 0) + 1);
  }
  const thin = [...matchupCounts.entries()].find(([, n]) => n > 0 && n < threshold);
  if (thin) {
    return `Tu n’as que ${thin[1]} match(s) contre ${archName(thin[0])} : échantillon trop faible, joue-en quelques-uns de plus.`;
  }

  return `Continue à enregistrer tes matchs — plus l’échantillon grandit, plus tes analyses deviennent fiables.`;
}

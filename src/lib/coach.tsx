import type { ReactNode } from 'react';
import type { Match } from '../types';
import {
  tally,
  winRateGoingFirst,
  winRateGoingSecond,
  setupSuccessRate,
  winRateWithSetupSuccess,
  winRateWithoutSetupSuccess,
  recentForm,
  topLossReasons,
  bestMatchups,
  worstMatchups,
} from './stats';
import { pct } from './utils';

export type CoachConfidence = 'Faible' | 'Moyenne' | 'Élevée';

export interface CoachRead {
  confidence: CoachConfidence;
  body: ReactNode;
}

interface Lookups {
  archetypeName: (id: string) => string;
  threshold: number;
}

const up = (s: ReactNode) => <span className="up">{s}</span>;
const down = (s: ReactNode) => <span className="down">{s}</span>;
const strong = (s: ReactNode) => <strong>{s}</strong>;

/**
 * Generates a short, confident, TCG-flavoured tactical read of the current
 * (already-filtered) match set — PokéSight's answer to InkSight's "coach".
 * Pure: never touches the DB. Picks 3–4 of the most telling signals and
 * writes them as one flowing serif paragraph.
 */
export function coachRead(matches: Match[], { archetypeName, threshold }: Lookups): CoachRead {
  const overall = tally(matches);
  const decisive = overall.wins + overall.losses;

  if (decisive === 0) {
    return {
      confidence: 'Faible',
      body: (
        <>
          Pas encore de partie décisive dans ce périmètre. Loguez quelques matchs et je vous
          dirai sans détour où le bât blesse — {strong('le deck ou le pilote')}.
        </>
      ),
    };
  }

  const segments: ReactNode[] = [];

  // 1) Opening verdict on the global win rate.
  const wr = overall.winRate;
  if (wr >= 0.6) {
    segments.push(
      <>
        {decisive} parties décisives, {up(pct(wr))} de winrate : {strong('ça tourne')}. Le plan
        de jeu tient la route, ne le cassez pas pour le plaisir de bricoler.
      </>,
    );
  } else if (wr >= 0.5) {
    segments.push(
      <>
        {decisive} parties décisives pour {strong(pct(wr))} de winrate : {strong('correct, sans plus')}.
        Vous êtes au-dessus de la ligne de flottaison, mais il reste du gras à couper.
      </>,
    );
  } else {
    segments.push(
      <>
        {decisive} parties décisives, {down(pct(wr))} de winrate : {strong('on a du travail')}.
        Avant de blâmer la variance, regardons les chiffres.
      </>,
    );
  }

  // 2) Turn order — the single most actionable Pokémon TCG lever.
  const first = winRateGoingFirst(matches);
  const second = winRateGoingSecond(matches);
  if (first.wins + first.losses >= 3 && second.wins + second.losses >= 3) {
    const gap = first.winRate - second.winRate;
    if (Math.abs(gap) >= 0.15) {
      const firstBetter = gap > 0;
      segments.push(
        <>
          Vous gagnez {firstBetter ? up(pct(first.winRate)) : pct(first.winRate)} en commençant
          contre {!firstBetter ? up(pct(second.winRate)) : pct(second.winRate)} en second :{' '}
          {firstBetter
            ? <>le deck {strong('veut clairement le tour 1')} — pile en conséquence.</>
            : <>vous êtes {strong('plus à l’aise en réaction')}, surprenant mais assumez-le.</>}
        </>,
      );
    }
  }

  // 3) Setup correlation — does hitting your board early actually convert?
  const setupRate = setupSuccessRate(matches);
  if (isFinite(setupRate)) {
    const withSetup = winRateWithSetupSuccess(matches);
    const withoutSetup = winRateWithoutSetupSuccess(matches);
    if (
      withSetup.wins + withSetup.losses >= 3 &&
      withoutSetup.wins + withoutSetup.losses >= 3
    ) {
      const lift = withSetup.winRate - withoutSetup.winRate;
      if (lift >= 0.2) {
        segments.push(
          <>
            Setup réussi : {up(pct(withSetup.winRate))} ; setup raté : {down(pct(withoutSetup.winRate))}.
            La partie se joue {strong('sur vos premiers tours')} — chaque mulligan compte.
          </>,
        );
      } else if (lift <= -0.05) {
        segments.push(
          <>
            Étrangement, vos parties gagnées ne dépendent {strong('pas')} d’un setup propre
            ({pct(withSetup.winRate)} vs {pct(withoutSetup.winRate)}) : soit vous sur-mulliganez,
            soit le deck grind mieux qu’il ne sprinte.
          </>,
        );
      }
    }
  }

  // 4) Recent form — momentum read.
  const form = recentForm(matches, 10);
  if (form.recentGames >= 5 && isFinite(form.recent) && isFinite(form.prior)) {
    const delta = form.recent - form.prior;
    if (delta >= 0.15) {
      segments.push(
        <>Sur vos {form.recentGames} dernières, la courbe {up('remonte')} ({pct(form.recent)}) : la prep paye.</>,
      );
    } else if (delta <= -0.15) {
      segments.push(
        <>Vos {form.recentGames} dernières {down('décrochent')} ({pct(form.recent)}) : fatigue, tilt ou meta qui s’adapte — identifiez lequel.</>,
      );
    }
  }

  // 5) Dominant loss reason — the thing to fix next.
  const topLoss = topLossReasons(matches, 1)[0];
  if (topLoss && topLoss.count >= 2) {
    segments.push(
      <>Vos défaites tournent autour de {strong(`« ${topLoss.key} »`)} ({topLoss.count}×) : c’est là qu’il faut serrer la liste.</>,
    );
  }

  // 6) Best / worst matchup if we have enough sample.
  const best = bestMatchups(matches, 3)[0];
  const worst = worstMatchups(matches, 3)[0];
  if (best && worst && best.key !== worst.key) {
    segments.push(
      <>
        Vous dominez {up(archetypeName(best.key))} ({pct(best.winRate)}) mais {archetypeName(worst.key)} vous
        punit ({down(pct(worst.winRate))}) : préparez {strong('ce match-up')} avant le prochain tournoi.
      </>,
    );
  }

  // Keep it punchy: opening verdict + up to 3 of the strongest signals.
  const chosen = [segments[0], ...segments.slice(1, 4)].filter(Boolean);

  const confidence: CoachConfidence =
    decisive >= threshold * 4 ? 'Élevée' : decisive >= threshold ? 'Moyenne' : 'Faible';

  return {
    confidence,
    body: (
      <>
        {chosen.map((seg, i) => (
          <span key={i}>
            {seg}
            {i < chosen.length - 1 ? ' ' : ''}
          </span>
        ))}
      </>
    ),
  };
}

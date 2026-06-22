import { db } from '../db/db';
import type {
  CustomMetric,
  Deck,
  DeckVersion,
  Match,
  OpponentArchetype,
  TestSession,
  MatchResult,
  ReasonCategory,
  TriState,
} from '../types';
import { parseDecklist } from './decklistParser';
import { uid, nowIso } from './utils';
import { LOSS_REASONS, WIN_REASONS } from './constants';

// ---------------------------------------------------------------------------
// Demo data. Deliberately multi-deck (Hydrapple, Dragapult, Mega Lucario,
// Gardevoir) to make clear the app is NOT Hydrapple-specific. The Hydrapple
// list below is a real example list; the rest are illustrative.
// ---------------------------------------------------------------------------

const HYDRAPPLE_LIST = `Pokémon: 22
4 Teal Mask Ogerpon ex TWM 211
2 Applin PRE 9
2 Dipplin TWM 170
2 Hydrapple ex SCR 167
2 Chikorita ASC 8
2 Bayleef MEG 9
2 Meganium MEP 1
1 Meowth ex POR 121
1 Celebi MEG 12
1 Tapu Bulu SFA 65
1 Fezandipiti ex ASC 288
1 Noctowl PR-SV 141
1 Hoothoot SCR 114

Trainer: 24
4 Lillie's Determination MEG 184
2 Boss's Orders RCL 189
1 Briar SCR 171
1 Dawn PFL 129
1 Lana's Aid TWM 219
4 Bug Catching Set PRE 102
3 Ultra Ball PLF 122
1 Night Stretcher SSP 251
1 Poké Pad POR 113
1 Special Red Card CRI 113
1 Unfair Stamp TWM 165
4 Forest of Vitality POR 109

Energy: 14
14 Grass Energy PK 103`;

const DRAGAPULT_LIST = `Pokémon: 14
3 Dreepy TWM 128
1 Drakloak TWM 129
3 Dragapult ex TWM 130
2 Dusknoir SFA 69
1 Duskull SFA 68
2 Fezandipiti ex SFA 38
1 Budew PRE 4
1 Mimikyu PAL 97

Trainer: 34
4 Arven OBF 186
3 Iono PAL 185
2 Boss's Orders PAL 172
4 Buddy-Buddy Poffin TEF 144
4 Ultra Ball SVI 196
2 Rare Candy SVI 191
2 Counter Catcher PAR 160
1 Super Rod PAL 188
2 Nest Ball SVI 181
2 Earthen Vessel PAR 163
1 Pal Pad SVI 182
3 Technical Machine: Evolution PAR 178
4 Artazon PAL 171

Energy: 12
6 Fire Energy SVE 10
6 Psychic Energy SVE 13`;

const LUCARIO_LIST = `Pokémon: 12
3 Mega Lucario ex MEG 100
2 Riolu MEG 98
2 Gardenia's Vigor MEG 99
1 Fezandipiti ex SFA 38
2 Squawkabilly ex PAF 75
1 Munkidori TWM 95
1 Budew PRE 4

Trainer: 35
4 Professor's Research SVI 189
3 Iono PAL 185
2 Boss's Orders PAL 172
4 Buddy-Buddy Poffin TEF 144
4 Ultra Ball SVI 196
3 Nest Ball SVI 181
2 Counter Catcher PAR 160
1 Switch SVI 194
2 Earthen Vessel PAR 163
1 Super Rod PAL 188
4 Defiance Band SVI 169
3 Area Zero Underdepths SCR 131

Energy: 13
13 Fighting Energy SVE 6`;

const GARDEVOIR_LIST = `Pokémon: 17
3 Ralts ASC 84
1 Kirlia SIT 68
3 Gardevoir ex SVI 86
1 Zacian ex SSP 138
2 Scream Tail SFA 56
1 Munkidori TWM 95
1 Mimikyu PAL 97
1 Cresselia SSP 74
2 Fezandipiti ex SFA 38
1 Budew PRE 4
1 Manaphy BRS 41

Trainer: 28
4 Arven OBF 186
2 Iono PAL 185
2 Boss's Orders PAL 172
4 Buddy-Buddy Poffin TEF 144
4 Ultra Ball SVI 196
2 Rare Candy SVI 191
2 Counter Catcher PAR 160
1 Super Rod PAL 188
2 Night Stretcher SSP 251
1 Technical Machine: Evolution PAR 178
4 Artazon PAL 171

Energy: 15
11 Psychic Energy SVE 13
4 Reversal Energy PAL 192`;

interface DemoBundle {
  decks: Deck[];
  versions: DeckVersion[];
  archetypes: OpponentArchetype[];
  sessions: TestSession[];
  matches: Match[];
  metrics: CustomMetric[];
}

// Maps a free-text reason to an analytical category for demo realism.
function categoryForReason(reason: string): ReasonCategory {
  if (/brick|mulligan|prized/i.test(reason)) return 'variance';
  if (/Énergie|Supporter|Stadium|switch|recovery|gust|Boss/i.test(reason)) return 'resource';
  if (/séquence|bench|target|effet|pilot/i.test(reason)) return 'pilot';
  if (/lent|rapide/i.test(reason)) return 'tempo';
  if (/match-up|défavorable/i.test(reason)) return 'matchup';
  return 'build';
}

// Tiny deterministic PRNG so demo data looks the same each time.
function makeRng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function buildDemo(): DemoBundle {
  const rng = makeRng(42);
  const ts = nowIso();

  const mkDeck = (name: string, styleTags: string[], description: string): Deck => ({
    id: uid('deck'),
    name,
    description,
    styleTags,
    notes: '',
    archived: false,
    createdAt: ts,
    updatedAt: ts,
  });

  const hydrapple = mkDeck('Hydrapple ex', ['engine', 'toolbox', 'one-prize'], 'Grass toolbox built around Hydrapple ex and Ogerpon acceleration.');
  const dragapult = mkDeck('Dragapult', ['midrange', 'disruption'], 'Spread + snipe deck with Dusknoir disruption.');
  const lucario = mkDeck('Mega Lucario ex', ['aggro'], 'Aggressive single-prize-ish hitter with Mega Lucario ex.');
  const gardevoir = mkDeck('Gardevoir', ['control', 'engine'], 'Psychic engine with Gardevoir ex energy acceleration.');
  const decks = [hydrapple, dragapult, lucario, gardevoir];

  const mkVersion = (
    deck: Deck,
    name: string,
    list: string,
    techTags: string[],
    objectives: string[],
    format = 'Standard',
  ): DeckVersion => {
    const parsed = parseDecklist(list);
    return {
      id: uid('ver'),
      deckId: deck.id,
      name,
      description: '',
      decklistRaw: list,
      parsedCards: parsed.cards,
      format,
      techTags,
      objectives,
      notes: '',
      archived: false,
      createdAt: ts,
      updatedAt: ts,
    };
  };

  const hydraNoctowl = mkVersion(hydrapple, 'Hydrapple — Noctowl toolbox', HYDRAPPLE_LIST, ['Noctowl', 'consistency', '14 Energy'], ['Maximise consistency vs meta']);
  const hydraStable = mkVersion(hydrapple, 'Hydrapple — 2 Meowth stable', HYDRAPPLE_LIST.replace('1 Meowth ex POR 121', '2 Meowth ex POR 121'), ['consistency', 'local meta'], ['Faster early draw']);
  const dragapultTurbo = mkVersion(dragapult, 'Dragapult — turbo', DRAGAPULT_LIST, ['anti-control', 'BO1'], ['Fastest possible Dragapult online']);
  const lucarioStd = mkVersion(lucario, 'Mega Lucario — consistency', LUCARIO_LIST, ['consistency', 'tournament'], ['Stable aggressive build']);
  const gardevoirControl = mkVersion(gardevoir, 'Gardevoir — control', GARDEVOIR_LIST, ['anti-Dragapult', 'BO3'], ['Grind out long games']);
  const versions = [hydraNoctowl, hydraStable, dragapultTurbo, lucarioStd, gardevoirControl];

  const archNames = ['Dragapult', 'Gardevoir', 'Charizard', 'Mega Lucario ex', 'Raging Bolt', 'Lost Box', 'Lugia', 'Ancient Box'];
  const archetypes: OpponentArchetype[] = archNames.map((name) => ({
    id: uid('arch'),
    name,
    tags: [],
    notes: '',
    archived: false,
  }));

  const sessionLadder: TestSession = {
    id: uid('sess'),
    name: 'Ladder PTCG Live — Hydrapple vs meta',
    dateStart: '2026-06-01',
    objective: 'Find the most consistent Hydrapple build for ladder.',
    notes: '',
    deckIds: [hydrapple.id],
    createdAt: ts,
    updatedAt: ts,
  };
  const sessionTournament: TestSession = {
    id: uid('sess'),
    name: 'Local tournament prep',
    dateStart: '2026-06-10',
    objective: 'Test Dragapult and Gardevoir for the regional.',
    notes: '',
    deckIds: [dragapult.id, gardevoir.id],
    createdAt: ts,
    updatedAt: ts,
  };
  const sessions = [sessionLadder, sessionTournament];

  // Demo custom metrics: one global, one per deck.
  const mkMetric = (
    name: string,
    type: CustomMetric['type'],
    scope: { deckId?: string; deckVersionId?: string },
  ): CustomMetric => ({
    id: uid('metric'),
    name,
    type,
    ...scope,
    archived: false,
    createdAt: ts,
    updatedAt: ts,
  });
  const metricGlobal = mkMetric('Cible de setup atteinte ?', 'tristate', {});
  const metricHydra = mkMetric('Meganium en jeu T2 ?', 'boolean', { deckId: hydrapple.id });
  const metricDragapult = mkMetric('Dragapult attaque T3 ?', 'boolean', { deckId: dragapult.id });
  const metrics = [metricGlobal, metricHydra, metricDragapult];
  const deckMetric: Record<string, CustomMetric | undefined> = {
    [hydrapple.id]: metricHydra,
    [dragapult.id]: metricDragapult,
  };

  // Per-version target win rate to make stats interesting but plausible.
  const profile: Record<string, { wr: number; session: string }> = {
    [hydraNoctowl.id]: { wr: 0.62, session: sessionLadder.id },
    [hydraStable.id]: { wr: 0.5, session: sessionLadder.id },
    [dragapultTurbo.id]: { wr: 0.58, session: sessionTournament.id },
    [lucarioStd.id]: { wr: 0.55, session: '' },
    [gardevoirControl.id]: { wr: 0.48, session: sessionTournament.id },
  };

  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
  const setup: TriState[] = ['yes', 'yes', 'partial', 'no', 'unknown'];

  const matches: Match[] = [];
  let dayOffset = 0;
  for (const version of versions) {
    const deck = decks.find((d) => d.id === version.deckId)!;
    const prof = profile[version.id];
    const count = 8 + Math.floor(rng() * 6); // 8–13 matches each
    for (let i = 0; i < count; i++) {
      dayOffset += rng() > 0.5 ? 1 : 0;
      const date = new Date(2026, 5, 1 + dayOffset, 18, 0, 0).toISOString();
      const arch = pick(archetypes);
      const wentFirst = rng() > 0.5;
      const roll = rng();
      let result: MatchResult;
      if (roll < prof.wr) result = 'Win';
      else if (roll < prof.wr + 0.06) result = 'Tie';
      else result = 'Loss';

      const earlySetup = result === 'Win' ? pick(['yes', 'yes', 'partial'] as TriState[]) : pick(setup);
      const reason =
        result === 'Win' ? pick(WIN_REASONS) : pick(LOSS_REASONS);
      const format = rng() > 0.6 ? 'BO3' : 'BO1';

      // Custom-metric values: success correlates with winning, for realism.
      const metricValues: Record<string, boolean | string> = {};
      metricValues[metricGlobal.id] = result === 'Win' ? (rng() > 0.25 ? 'yes' : 'partial') : pick(['partial', 'no', 'yes']);
      const dm = deckMetric[deck.id];
      if (dm) metricValues[dm.id] = result === 'Win' ? rng() > 0.25 : rng() > 0.7;

      matches.push({
        id: uid('match'),
        date,
        mode: rng() > 0.5 ? 'PTCG Live' : 'IRL Local',
        format: format as Match['format'],
        deckId: deck.id,
        deckVersionId: version.id,
        opponentArchetypeId: arch.id,
        sessionId: prof.session || undefined,
        result,
        bo3Score:
          format === 'BO3'
            ? result === 'Win'
              ? pick(['2-0', '2-1'])
              : result === 'Loss'
                ? pick(['1-2', '0-2'])
                : 'N/A'
            : undefined,
        wentFirst,
        earlySetup,
        midgameSetup: pick(setup),
        gameplanExecuted: result === 'Win' ? 'yes' : pick(setup),
        primaryReason: reason,
        reasonCategory: categoryForReason(reason),
        metricValues,
        missingResource: result === 'Loss' && rng() > 0.4 ? pick(['Énergie', 'Boss / gust', 'Supporter', 'Switch']) : undefined,
        usefulTechCard: rng() > 0.7 ? pick(['Noctowl', 'Briar', 'Unfair Stamp', 'Counter Catcher']) : undefined,
        keyCard: rng() > 0.6 ? pick(['Hydrapple ex', 'Boss\'s Orders', 'Iono', 'Mega Lucario ex']) : undefined,
        prizeTradeIssue: result === 'Loss' && rng() > 0.6,
        sequencingIssue: rng() > 0.85,
        benchIssue: rng() > 0.9,
        misplay: rng() > 0.85,
        slowPlayPressure: rng() > 0.92,
        notes:
          rng() > 0.8
            ? pick([
                'Game serrée, jouée au dernier prize.',
                'L’adversaire a brické tôt.',
                'Il manquait une Énergie au tour clé.',
                'Bon test de la ligne tech.',
              ])
            : '',
        createdAt: ts,
        updatedAt: ts,
      });
    }
  }

  return { decks, versions, archetypes, sessions, matches, metrics };
}

/** Insert demo data. Returns counts. Does NOT clear existing data. */
export async function loadDemoData(): Promise<{ matches: number; decks: number }> {
  const demo = buildDemo();
  await db.transaction(
    'rw',
    [db.decks, db.deckVersions, db.matches, db.archetypes, db.sessions, db.customMetrics],
    async () => {
      await db.decks.bulkPut(demo.decks);
      await db.deckVersions.bulkPut(demo.versions);
      await db.archetypes.bulkPut(demo.archetypes);
      await db.sessions.bulkPut(demo.sessions);
      await db.matches.bulkPut(demo.matches);
      await db.customMetrics.bulkPut(demo.metrics);
    },
  );
  return { matches: demo.matches.length, decks: demo.decks.length };
}

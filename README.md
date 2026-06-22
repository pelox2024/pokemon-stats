# PokéSight — Pokémon TCG Training Tracker

A **local-first** web app to log, analyse and compare your Pokémon TCG practice
matches. Built for competitive players who seriously test multiple decks,
multiple versions of a deck, multiple match-ups and multiple formats.

> 🇫🇷 **The interface is in French by default** (premium dark / glassmorphism
> UI). Labels live in `src/i18n/fr.ts` so an English locale can be added later
> without touching the components. The docs below stay in English for devs.

> PokéSight is **deck-agnostic**. It works with any deck (Dragapult, Gardevoir,
> Charizard, Mega Lucario, Hydrapple, rogue/local brews…), any version of a
> deck and any meta. Hydrapple is only used as one of several demo examples.

Inspired by the UX philosophy of *InkSight* (a Lorcana analysis app), adapted
for **fast manual entry** — the goal is to log a match in **30–60 seconds**
right after you play it.

---

## ✨ Features

- **Dashboard** — total matches, global win rate, win rate by deck / version /
  matchup / mode / format, going-first vs going-second, BO1 vs BO3, top win &
  loss causes, most missing resources, best/worst match-ups, with **low
  sample-size warnings** (under 5 matches by default).
- **Add Match** — optimised quick-entry form. Required fields are radio
  buttons / dropdowns; advanced fields are optional and collapsed. “Save & add
  another” keeps deck/version/session for rapid logging.
- **Decks** — manage archetypes (style tags, notes, archive).
- **Deck Versions** — specific builds with decklist, parsed cards, tech tags,
  objectives, format; **duplicate** any version.
- **Decklist import** — paste from PTCG Live / Limitless / manual text; a
  best-effort parser extracts quantity, name, set code, number and category and
  never drops unrecognised lines.
- **Matchups** — per-archetype win rate, going first/second, per-version
  breakdown, dominant loss cause, best version into the matchup, strategy notes.
  Preloaded archetype list, fully editable.
- **Test Sessions** — group matches into testing blocks with aggregated results.
- **Card Search** — optional card API layer (TCGdex / ScryDex) with local cache.
  **Disabled by default**; the app works fully offline/manual.
- **Insights** — automatic plain-language read-outs of your data.
- **History** — full searchable/filterable match log with edit & delete.
- **Export / Import** — full JSON backup & restore, CSV exports (matches,
  decks, versions, matchups) for Google Sheets, and a “copy summary for
  ChatGPT” button.
- **Global filters** — period, deck, version, matchup, mode, format, turn
  order, session, result.
- **Settings** — sample-size threshold, defaults, API toggle, and a
  confirmation-guarded **Delete all data**.

### Beyond win/loss — understanding *why*

- **Custom metrics** — define your own deck/version test milestones (e.g.
  “Meganium en jeu T2 ?”) as yes/no, tri-state, number, single-choice or text.
  They appear in Add Match for the relevant deck/version and feed the stats
  (win rate when achieved vs missed).
- **Result categories** — every match can be classified (variance / build /
  pilot / match-up / tempo / resource / opponent outplay) to answer “change the
  list or pilot better?”.
- **BO3 game-by-game detail** — optionally record each game of a BO3.
- **Match-up prep sheets** — game plan, threats, target priority, problem
  cards, useful techs, common mistakes, recommended version.
- **Active deck/version** — pre-selected when adding a match for a fast flow.
- **French, premium UI** — glassmorphism design system, simplified 5-item nav,
  mobile bottom-nav, guided onboarding, archive-first (no accidental deletes).

See [`/docs`](./docs) for `PROJECT_CONTEXT`, `POKEMON_TCG_PRIMER`,
`DATA_STRATEGY` and `ROADMAP`.

All data is stored locally in your browser via **IndexedDB** (Dexie). No
backend, no login, nothing leaves your device unless you export it.

---

## 🧱 Tech stack

- [Vite](https://vitejs.dev/) + [React](https://react.dev/) + **TypeScript**
- [Dexie.js](https://dexie.org/) for IndexedDB persistence (+ `dexie-react-hooks`)
- [Recharts](https://recharts.org/) for charts
- [React Router](https://reactrouter.com/) (HashRouter for static hosting)
- Modern hand-written CSS (dark theme), no UI framework dependency

---

## 🚀 Getting started

```bash
# install dependencies
npm install

# start the dev server (http://localhost:5173)
npm run dev

# type-check + production build
npm run build

# preview the production build
npm run preview
```

### Load demo data

Open the app → **Export / Import** → **Load demo data**. This seeds several
decks (Hydrapple ex, Dragapult, Mega Lucario ex, Gardevoir) with sample matches
so you can explore every screen immediately.

---

## ☁️ Deploying to Vercel

The repo includes `vercel.json`. Either:

- Import the repo in the Vercel dashboard (framework auto-detected as Vite), or
- `npm i -g vercel && vercel`

Build command `npm run build`, output directory `dist`. The app uses
`HashRouter`, so deep links work on static hosting with no rewrites needed.

---

## 🔌 Card API layer

The card data layer is built around **swappable adapters** so a provider can be
changed later without touching the UI:

```
src/api/
  cardApiProvider.ts   # adapter interface
  tcgdexProvider.ts    # TCGdex adapter (keyless)
  scrydexProvider.ts   # ScryDex adapter (ready, needs runtime credentials)
  cardCache.ts         # provider resolver + IndexedDB cache + fallback
```

- **Disabled by default.** Enable it in **Settings**.
- **No secret keys are bundled.** ScryDex requires a key/team id supplied at
  runtime; if a provider needs a key or hits CORS, real calls stay off and your
  manual data is unaffected.
- Fetched cards are cached in IndexedDB, so previously-seen cards work offline.
- *Limitless TCG* and *PTCG Live battle-log import* are intentionally left for a
  future V2; the data model already carries Limitless/PTCGL-compatible fields
  (set code, number, raw decklist text).

---

## 🗂️ Project structure

```
src/
  types/        # all TypeScript domain models
  db/           # Dexie schema (db.ts) + CRUD helpers (repository.ts)
  api/          # card API adapters + cache
  lib/          # pure logic: stats, insights, decklist parser, export/import,
                #             filters, demo data, constants, utils
  store/        # AppContext (live data + global filters + lookups)
  components/   # Layout, FilterBar, Modal, inputs, UI primitives
  pages/        # Dashboard, AddMatch, History, Decks, DeckVersions, Matchups,
                # TestSessions, CardSearch, Insights, ExportImport, Settings
  styles/       # global CSS (dark theme)
```

### Statistics functions

Pure, side-effect-free functions in `src/lib/stats.ts`:
`totalMatches`, `winRate`, `winRateByDeck`, `winRateByDeckVersion`,
`winRateByMatchup`, `winRateByMode`, `winRateByFormat`, `winRateGoingFirst`,
`winRateGoingSecond`, `setupSuccessRate`, `winRateWithSetupSuccess`,
`winRateWithoutSetupSuccess`, `topWinReasons`, `topLossReasons`,
`topMissingResources`, `bestDeckVersionByMatchup`, `worstMatchups`,
`bestMatchups`, `usefulTechCardStats`, `sampleSizeWarning`. Win rate is computed
over decisive games (ties excluded from the rate but tracked separately).

---

## 🛣️ Possible next steps (V2)

- Limitless TCG metagame integration (decklists, tournament results, matchup
  data) using the already-compatible fields.
- PTCG Live battle-log (text) import to auto-fill matches.
- Richer charts: win-rate trend over time, prize-trade analysis.
- Per-card mulligan/dead-card analytics powered by parsed decklists.
- Optional cloud sync / multi-device backup.
- PWA / offline install.

---

## Privacy

Everything stays in your browser's IndexedDB. There is no analytics, no
account, and no network call unless you explicitly enable the card API or
export your data.

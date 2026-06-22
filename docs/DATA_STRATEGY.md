# PokéSight — stratégie de données

## Stockage

- **Local-first** via **IndexedDB** (wrapper **Dexie.js**). Aucun backend.
- Une base `pokesight`. Migrations gérées par les versions Dexie :
  - **v1** : `decks`, `deckVersions`, `matches`, `archetypes`, `sessions`,
    `cards`, `settings`.
  - **v2** : ajout de `customMetrics` (les tables existantes sont conservées,
    donc les données migrent automatiquement).
- `settings` est une ligne unique (`id: "settings"`) ; ajouter un champ ne
  nécessite pas de migration de schéma.

## Modèles (voir `src/types/index.ts`)

### Deck
Archétype global. `id, name, description?, styleTags[], notes?, archived,
createdAt, updatedAt`.

### DeckVersion
Un build précis d’un deck. `id, deckId, name, description?, decklistRaw,
parsedCards[], format, techTags[], objectives[], notes?, archived, timestamps`.
`parsedCards` est le résultat du parser de decklist (non bloquant).

### ParsedDeckCard
`id, quantity, name, setCode?, number?, category?(Pokemon|Trainer|Energy|
Unknown), rawLine, apiCardId?`. `rawLine` garantit qu’aucune ligne n’est perdue.

### Match
Le cœur. Champs essentiels (deck, version, adversaire, résultat, ordre de jeu,
setup early, cause principale) + nombreux champs optionnels. Ajouts récents :

- `reasonCategory?` — classification analytique (variance/build/pilot/…).
- `games?: GameDetail[]` — détail game par game pour les BO3.
- `metricValues?: Record<metricId, boolean|string|number|null>` — valeurs des
  métriques personnalisées.

### GameDetail
Une game d’un BO3 : `id, gameNumber(1|2|3), result, wentFirst?, earlySetup?,
primaryReason?, notes?`.

### CustomMetric
Jalon de test défini par l’utilisateur. `id, name, description?, type(boolean|
tristate|number|select|text), options?, deckId?, deckVersionId?, archived,
timestamps`. Portée : globale (aucun id), par deck, ou par version. Affichée
dans « Ajouter un match » via `metricsFor(deckId, versionId)`.

### OpponentArchetype
Archétype adverse + **fiche de préparation** : `gamePlan?, threats?,
targetPriority?, problemCards?, usefulTechs?, commonMistakes?, tournamentNotes?,
recommendedVersionId?`. La suppression **réassigne** les matchs liés vers
« Other » plutôt que de les orpheliner.

### TestSession
Bloc de test + **plan** : `deckIds[], deckVersionIds?, targetMatchupIds?,
plannedGames?, conclusion?, decision?(keep/cut/add/needs-more/abandon)`. La
suppression **détache** les matchs (ne les supprime pas).

### CardRecord
Carte récupérée via l’API et **mise en cache** : `id, provider(tcgdex|scrydex|
manual), providerId?, name, category?, types?, hp?, setId?, setName?, number?,
imageUrl?, raw?, updatedAt`.

### AppSettings
`theme, language(fr|en), apiProvider, apiEnabled, defaultMode, defaultFormat,
sampleSizeThreshold, activeDeckId?, activeVersionId?`.

### ExportBundle
Payload d’export/import JSON complet : toutes les tables ci-dessus +
`customMetrics` + `settings`. Versionné (`version`) et marqué (`app:"PokeSight"`).

## Suppression & sécurité des données

- L’action principale est **Archiver**, pas Supprimer.
- Toute suppression destructive demande une **confirmation explicite** et
  indique le nombre de matchs impactés.
- Archétype supprimé → matchs **réassignés** ; session supprimée → matchs
  **détachés** ; « Tout supprimer » exige de taper `SUPPRIMER`.

## Statistiques

Fonctions **pures** dans `src/lib/stats.ts` (jamais d’effet de bord, robustes
aux champs vides) : winrate global/par deck/version/match-up/mode/format,
going first/second, setup success, top causes, ressources manquantes, meilleures
/pires match-ups, stats de tech cards, **stats de métriques personnalisées**,
catégories de cause, **tendance de winrate** et **forme récente**.

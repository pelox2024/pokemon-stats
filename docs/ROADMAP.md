# PokéSight — Roadmap

## V1 — Tracker manuel (livré)
- Vite + React + TypeScript, local-first (IndexedDB/Dexie), Recharts.
- Modèles Deck / DeckVersion / Match / OpponentArchetype / TestSession /
  CardRecord.
- Pages : Tableau de bord, Ajouter, Historique, Decks, Versions, Match-ups,
  Sessions, Recherche de cartes, Analyses, Export/Import, Réglages.
- Parser de decklist, stats pures, insights, filtres globaux, données de démo,
  export JSON/CSV + résumé ChatGPT.

## V2 — Métriques personnalisées (livré)
- `CustomMetric` par deck/version (boolean, tri-state, nombre, choix, texte).
- Saisie dans « Ajouter un match » selon deck/version.
- Statistiques : taux de réussite, winrate quand réussie vs ratée.
- Catégorisation analytique des causes (variance/build/pilot/match-up/tempo/
  resource/outplay) + insights associés.

## V3 — BO3 détaillé (livré)
- `GameDetail` optionnel (game par game) sur les matchs BO3.
- Base pour analyser game 1 / 2 / 3 et l’impact de l’ordre de jeu.
- À venir : stats dédiées « je perds surtout game X », vues d’agrégation BO3.

## V4 — Préparation des match-ups (livré, à étendre)
- Fiche de prépa par archétype : plan de jeu, menaces, priorités de target,
  cartes problématiques, tech cards, erreurs fréquentes, version recommandée.
- À venir : checklist de prépa tournoi, export d’une fiche match-up.

## V5 — Enrichissement cartes / API
- Adapters TCGdex (sans clé) et ScryDex (prêt, credentials runtime), cache local.
- À venir : bouton « enrichir cette decklist » (images/types/sets), indicateur
  « x cartes reconnues / x inconnues », cache plus visible.

## V6 — Import PTCG Live (futur)
- Import manuel de decklist PTCGL (déjà supporté par le parser FR/EN).
- À venir : import de **battle logs** PTCGL (fichier texte) pour pré-remplir les
  matchs ; intégration **Limitless** (métagame, decklists, résultats) via les
  champs déjà compatibles.

## Transverse / qualité
- ✅ Refonte UX/UI premium (glassmorphism, dark, mobile-first), interface
  **française** par défaut (architecture `src/i18n/fr.ts`).
- ✅ Navigation simplifiée (5 entrées + outils), bottom-nav mobile.
- ✅ Deck/version **actifs**, onboarding vide, archivage par défaut.
- ✅ Code-splitting des routes + chunk Recharts séparé.
- À venir : i18n anglais complet, thème clair optionnel, PWA/offline install,
  tendance de winrate avancée, sync cloud optionnelle.

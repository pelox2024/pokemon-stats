# PokéSight — Contexte du projet

## But

PokéSight est une application **personnelle, locale et réutilisable** de suivi
d’entraînement pour le **Pokémon TCG**. Elle aide un joueur compétitif à
comprendre **pourquoi** il gagne ou perd, et pas seulement à compter ses
victoires/défaites.

L’application est **globale et deck-agnostique** : elle fonctionne avec
n’importe quel deck (Dragapult, Gardevoir, Charizard, Mega Lucario, Hydrapple,
decks rogue/locaux, decks futurs), n’importe quelle version d’un deck et
n’importe quelle méta. Hydrapple n’est qu’un exemple parmi les données de
démonstration.

## Logique compétitive

Un joueur sérieux teste beaucoup pour répondre à des questions concrètes :

- Quel deck est le plus performant ?
- Quelle **version** d’un deck est la plus stable ?
- Quels **match-ups** sont favorables ou défavorables ?
- Quelles **tech cards** sont réellement utiles ?
- Mes défaites viennent-elles du **build**, du **pilotage**, de la **variance**
  ou du **match-up** ?
- Le deck performe-t-il mieux en **commençant** ou en **jouant second** ?
- Quelles situations de jeu reviennent souvent ?

## Besoins utilisateur

- **Saisie ultra rapide** : noter un match en 30–60 s juste après l’avoir joué.
- **Champs essentiels rapides** (boutons, dropdowns, chips) ; détails avancés
  optionnels et masqués par défaut.
- **Utile même avec peu de données**, mais signale les **échantillons faibles**.
- **Insights simples et actionnables**.
- **Local-first** : aucune dépendance réseau, aucune authentification, données
  stockées dans le navigateur (IndexedDB). Export/Import pour sauvegarder.

## Workflow de test typique

1. Créer un **deck** (archétype) et une ou plusieurs **versions** (builds).
2. Définir éventuellement des **métriques personnalisées** par deck/version
   (ex. « Meganium en jeu T2 ? »).
3. Lancer une **session de test** avec un objectif et un nombre de games prévu.
4. Jouer, puis **noter chaque match** (résultat, ordre de jeu, setup, cause,
   métriques…).
5. Lire le **tableau de bord**, les **match-ups** et les **analyses** pour
   décider : garder la version, couper/ajouter une carte, tester davantage, ou
   abandonner.
6. **Exporter** un résumé pour ChatGPT ou un CSV pour un tableur.

## Philosophie UX

Inspirée d’InkSight (outil d’analyse Lorcana) : historique, profils de deck,
dashboards, filtres, statistiques, match-ups, notes. Rendu **premium, sombre,
fluide et lisible** (glassmorphism), pensé **mobile-first** pour la saisie
post-match.

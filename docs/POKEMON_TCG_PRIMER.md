# Pokémon TCG — primer pour développeurs

Un mini-glossaire pour comprendre le domaine modélisé par PokéSight. Pas besoin
d’être joueur : voici l’essentiel.

- **Deck de 60 cartes** : un deck légal contient exactement 60 cartes, réparties
  en trois catégories : **Pokémon**, **Dresseurs** (Trainer) et **Énergies**
  (Energy). PokéSight valide ce total de 60 à l’import.

- **Archétype** : la « famille » d’un deck, identifiée par sa carte/stratégie
  clé (ex. Dragapult, Gardevoir, Hydrapple). On parle d’archétype **joué**
  (le sien) et d’archétype **adverse** (le match-up).

- **Version (build)** : une variante précise d’un archétype — choix de cartes,
  **tech cards**, ratios d’énergie, etc. Comparer des versions est central :
  « +1 Boss’s Orders, −1 Special Red Card » peut changer un match-up.

- **Match-up** : la confrontation entre votre deck et un archétype adverse.
  Certains sont favorables, d’autres non. On suit un winrate par match-up.

- **BO1 / BO3** : *Best of 1* (une seule game) ou *Best of 3* (2 games gagnantes
  l’emportent). En BO3 on peut détailler game par game (qui commence, setup…).

- **Going first / going second** : qui prend le premier tour. Cela influence
  fortement le résultat selon les decks ; on suit un winrate séparé.

- **Prize trade** : en Pokémon, on prend des **prize cards** en mettant KO des
  Pokémon adverses (souvent 1, 2 ou 3 prizes selon la cible). Gérer cet échange
  de prizes (le « prize trade ») est une compétence clé ; un mauvais trade fait
  perdre des games serrées.

- **Setup** : la mise en place des premiers tours (poser ses attaquants,
  accélérer l’énergie, trouver ses pièces). Un **setup early** réussi corrèle
  fortement avec la victoire — PokéSight le suit en oui/partiel/non.

- **Tech card** : une carte incluse spécifiquement pour un match-up ou une
  situation (ex. anti-contrôle, disruption). On note si elle a été **utile**.

- **Gust / Boss** : effets (ex. *Boss’s Orders*) qui forcent l’adversaire à
  remonter un Pokémon de banc en actif — souvent décisifs au bon moment.

- **Stadium / Supporter / Switch / Recovery** : grandes familles de cartes
  Dresseur. En manquer au mauvais moment est une **cause de défaite** fréquente.

- **Consistency (consistance)** : la régularité avec laquelle un deck exécute
  son plan. Beaucoup de choix de build visent à l’améliorer.

- **Session de test** : un bloc de parties avec un objectif (ex. « ladder PTCG
  Live », « 10 games vs Dragapult »). Sert à structurer le testing.

- **Méta (metagame)** : l’ensemble des decks populaires à un moment donné.
  Évolue dans le temps — d’où l’importance d’un outil **réutilisable**.

### Causes de résultat — catégories analytiques

PokéSight classe chaque résultat pour répondre à « changer la liste ou mieux
piloter ? » :

| Catégorie        | Exemples                                              |
|------------------|-------------------------------------------------------|
| Variance         | brick, mauvais mulligan, carte clé prize             |
| Build issue      | pas assez de gust / pioche / recovery                |
| Pilot issue      | mauvais sequencing, bench, target, oubli d’effet     |
| Match-up         | match-up naturellement défavorable                   |
| Tempo            | adversaire plus rapide, setup trop lent              |
| Resource         | manque d’Énergie / Stadium / Supporter / Switch      |
| Opponent outplay | l’adversaire a simplement mieux joué                 |

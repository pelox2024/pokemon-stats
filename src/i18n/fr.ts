import type {
  GameMode,
  MatchFormat,
  MatchResult,
  ReasonCategory,
  TriState,
} from '../types';

// ---------------------------------------------------------------------------
// Centralised French labels. Kept intentionally simple (a flat object) so the
// app is fully French by default while leaving room for a real i18n layer
// later. Data *values* (e.g. GameMode 'PTCG Live') are never translated — only
// their display labels — so stored data stays stable.
// ---------------------------------------------------------------------------

export const t = {
  appTagline: 'Suivi d’entraînement Pokémon TCG',

  nav: {
    dashboard: 'Tableau de bord',
    add: 'Ajouter',
    decks: 'Decks',
    matchups: 'Match-ups',
    analysis: 'Analyse',
    settings: 'Réglages',
    // secondary
    history: 'Historique',
    sessions: 'Sessions de test',
    versions: 'Versions',
    cards: 'Recherche de cartes',
    insights: 'Analyses',
    exportImport: 'Export / Import',
    metrics: 'Métriques',
  },

  common: {
    save: 'Enregistrer',
    saveAndAdd: 'Enregistrer et ajouter un autre',
    cancel: 'Annuler',
    edit: 'Modifier',
    delete: 'Supprimer',
    archive: 'Archiver',
    unarchive: 'Désarchiver',
    duplicate: 'Dupliquer',
    add: 'Ajouter',
    new: 'Nouveau',
    confirm: 'Confirmer',
    close: 'Fermer',
    none: 'Aucun',
    all: 'Tous',
    any: 'Indifférent',
    yes: 'Oui',
    no: 'Non',
    unknown: 'Inconnu',
    matches: 'matchs',
    winrate: 'Winrate',
    games: 'games',
    lowSample: 'échantillon faible',
    showArchived: 'Afficher les archivés',
    archived: 'Archivé',
    active: 'Actif',
    optional: 'optionnel',
    loading: 'Chargement…',
    clearFilters: 'Réinitialiser les filtres',
  },

  result: {
    Win: 'Victoire',
    Loss: 'Défaite',
    Tie: 'Égalité',
  } as Record<MatchResult, string>,

  mode: {
    'PTCG Live': 'PTCG Live',
    'IRL Local': 'IRL Local',
    Tournament: 'Tournoi',
    'Friend Test': 'Test entre amis',
    Other: 'Autre',
  } as Record<GameMode, string>,

  format: {
    BO1: 'BO1',
    BO3: 'BO3',
  } as Record<MatchFormat, string>,

  tristate: {
    yes: 'Oui',
    partial: 'Partiel',
    no: 'Non',
    unknown: 'Inconnu',
  } as Record<TriState, string>,

  turn: {
    first: 'Je commence',
    second: 'Je joue second',
    unknown: 'Inconnu',
  },

  reasonCategory: {
    variance: 'Variance',
    build: 'Problème de build',
    pilot: 'Problème de pilotage',
    matchup: 'Match-up',
    tempo: 'Tempo',
    resource: 'Ressource',
    'opponent-outplay': 'Surjoué par l’adversaire',
  } as Record<ReasonCategory, string>,
};

export function modeLabel(m: GameMode): string {
  return t.mode[m] ?? m;
}
export function resultLabel(r: MatchResult): string {
  return t.result[r] ?? r;
}
export function triLabel(v: TriState): string {
  return t.tristate[v] ?? v;
}

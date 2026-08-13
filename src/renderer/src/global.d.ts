/**
 * Types partagés entre le renderer et la base locale (SQLite / IPC).
 * Sont re-déclarés ici (et non importés depuis preload) pour rester dans le
 * périmètre du tsconfig renderer.
 */

export interface ReponseBaseLocale<T = unknown> {
  ok: boolean
  donnees?: T
  erreur?: string
}

export interface OperationLocale {
  id: number
  type: string
  table_cible: string
  id_local: number | null
  chemin: string
  methode: string
  corps: string | null
  id_serveur: number | null
  created_at: string
  tentatives: number
}

export interface ApiBaseLocale {
  statut(): Promise<{ pret: boolean; fichier: string }>
  lister<T = unknown>(table: string): Promise<ReponseBaseLocale<T[]>>
  lire<T = unknown>(table: string, id: number): Promise<ReponseBaseLocale<T>>
  creer<T = unknown>(table: string, corps: Record<string, unknown>): Promise<ReponseBaseLocale<T>>
  mettreAJour<T = unknown>(table: string, id: number, corps: Record<string, unknown>): Promise<ReponseBaseLocale<T>>
  supprimer(table: string, id: number): Promise<ReponseBaseLocale<{ id: number }>>
  compteEnAttente(): Promise<ReponseBaseLocale<number>>
  marquerSynchronise(table: string, id: number, idServeur: number | null): Promise<ReponseBaseLocale<unknown>>
  alignerSurServeur(table: string, id: number, corps: Record<string, unknown>): Promise<ReponseBaseLocale<unknown>>
  tirerDepuisServeur(table: string, lignes: Record<string, unknown>[]): Promise<ReponseBaseLocale<unknown>>
  operationEnregistrer(op: {
    type: string
    table: string
    idLocal?: number
    chemin: string
    methode: string
    corps?: unknown
  }): Promise<ReponseBaseLocale<{ id: number }>>
  operationEnAttente(): Promise<ReponseBaseLocale<OperationLocale[]>>
  operationSupprimer(id: number): Promise<ReponseBaseLocale<unknown>>
  operationIncrementerTentative(id: number): Promise<ReponseBaseLocale<unknown>>
  operationSetIdServeur(id: number, idServeur: number): Promise<ReponseBaseLocale<unknown>>
  opVider(): Promise<ReponseBaseLocale<unknown>>
  reinitialiser(): Promise<ReponseBaseLocale<unknown>>
  cacheEnregistrer(chemin: string, json: string): Promise<ReponseBaseLocale<unknown>>
  cacheLire(chemin: string): Promise<ReponseBaseLocale<string>>
  sessionLire(): Promise<ReponseBaseLocale<unknown>>
  sessionEnregistrer(session: unknown): Promise<ReponseBaseLocale<unknown>>
  sessionEffacer(): Promise<ReponseBaseLocale<unknown>>
}

declare global {
  interface Window {
    api: {
      appName: string
      platform: string
      version: string
      base: ApiBaseLocale
    }
  }
}
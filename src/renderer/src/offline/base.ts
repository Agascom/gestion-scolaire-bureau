/**
 * Couche « base locale » côté renderer.
 *
 * S'interface avec sql.js (main process) via window.api.base. Fournit :
 *  - la file d'écritures hors-ligne (remplace l'ancien queue localStorage) ;
 *  - la liste des lignes locales en attente (pour le bouton Mise en ligne) ;
 *  - la réconciliation locale <-> serveur.
 */

import type { ReponseBaseLocale, OperationLocale } from '../global'

/** Tables que le bureau sait mettre en cache / synchroniser. */
export type TableLocale =
  | 'eleves'
  | 'encaissements'
  | 'depenses'
  | 'evaluations'
  | 'evaluation_notes'
  | 'classes'
  | 'enseignants'
  | 'frais'
  | 'absences'
  | 'materiel'
  | 'emplois_du_temps'
  | 'utilisateurs'

const TABLES_LOCALES: TableLocale[] = [
  'eleves',
  'encaissements',
  'depenses',
  'evaluations',
  'evaluation_notes',
  'classes',
  'enseignants',
  'frais',
  'absences',
  'materiel',
  'emplois_du_temps',
  'utilisateurs'
]

function aBase(): boolean {
  return typeof window !== 'undefined' && !!window.api?.base
}

// ---------------------------------------------------------------------------
// Opérations locales simples
// ---------------------------------------------------------------------------

export async function basePrette(): Promise<boolean> {
  try {
    const s = await window.api.base.statut()
    return s.pret
  } catch {
    return false
  }
}

export async function cheminFichierBase(): Promise<string> {
  try {
    return (await window.api.base.statut()).fichier
  } catch {
    return ''
  }
}

export async function listerLocaux<T = unknown>(table: TableLocale): Promise<T[]> {
  if (!aBase()) return []
  const r: ReponseBaseLocale<T[]> = await window.api.base.lister(table)
  return r.ok ? (r.donnees ?? []) : []
}

export async function lireLocal<T = unknown>(table: TableLocale, id: number): Promise<T | null> {
  if (!aBase()) return null
  const r: ReponseBaseLocale<T> = await window.api.base.lire(table, id)
  return r.ok ? (r.donnees ?? null) : null
}

export async function creerLocal(
  table: TableLocale,
  corps: Record<string, unknown>
): Promise<{ id: number } | null> {
  if (!aBase()) return null
  const r = await window.api.base.creer<{ id: number }>(table, corps)
  return r.ok ? (r.donnees ?? null) : null
}

export async function mettreAJourLocal(
  table: TableLocale,
  id: number,
  corps: Record<string, unknown>
): Promise<{ id: number } | null> {
  if (!aBase()) return null
  const r = await window.api.base.mettreAJour<{ id: number }>(table, id, corps)
  return r.ok ? (r.donnees ?? null) : null
}

export async function supprimerLocal(table: TableLocale, id: number): Promise<boolean> {
  if (!aBase()) return false
  const r = await window.api.base.supprimer(table, id)
  return r.ok
}

// ---------------------------------------------------------------------------
// File d'écritures hors-ligne (persistée dans SQLite, pas localStorage)
// ---------------------------------------------------------------------------

export interface OperationAEnregistrer {
  type: string
  table: TableLocale
  idLocal?: number
  chemin: string
  methode: string
  corps?: unknown
}

export async function enregistrerOperation(operation: OperationAEnregistrer): Promise<number | null> {
  if (!aBase()) return null
  const r = await window.api.base.operationEnregistrer(operation)
  return r.ok ? (r.donnees?.id ?? null) : null
}

export async function operationsEnAttente(): Promise<OperationLocale[]> {
  if (!aBase()) return []
  const r = await window.api.base.operationEnAttente()
  return r.ok ? (r.donnees ?? []) : []
}

export async function supprimerOperation(idOp: number): Promise<boolean> {
  if (!aBase()) return false
  const r = await window.api.base.operationSupprimer(idOp)
  return r.ok
}

export async function incrementerTentative(idOp: number): Promise<boolean> {
  if (!aBase()) return false
  const r = await window.api.base.operationIncrementerTentative(idOp)
  return r.ok
}

export async function setOperationIdServeur(idOp: number, idServeur: number): Promise<boolean> {
  if (!aBase()) return false
  const r = await window.api.base.operationSetIdServeur(idOp, idServeur)
  return r.ok
}

export async function marquerSynchronise(
  table: TableLocale,
  idLocal: number,
  idServeur: number | null
): Promise<boolean> {
  if (!aBase()) return false
  const r = await window.api.base.marquerSynchronise(table, idLocal, idServeur)
  return r.ok
}

export async function alignerSurServeur(
  table: TableLocale,
  idLocal: number,
  corpsServeur: Record<string, unknown>
): Promise<boolean> {
  if (!aBase()) return false
  const r = await window.api.base.alignerSurServeur(table, idLocal, corpsServeur)
  return r.ok
}

/** Rapatrie des lignes serveur (mirror « pull ») dans une table locale. */
export async function tirerDepuisServeur(
  table: TableLocale,
  lignes: Record<string, unknown>[]
): Promise<boolean> {
  if (!aBase()) return false
  const r = await window.api.base.tirerDepuisServeur(table, lignes)
  return r.ok
}

export async function nombreOperationsEnAttente(): Promise<number> {
  if (!aBase()) return 0
  const r = await window.api.base.operationEnAttente()
  return r.ok ? (r.donnees?.length ?? 0) : 0
}

export async function nombreLignesEnAttente(): Promise<number> {
  if (!aBase()) return 0
  try {
    const r = await window.api.base.operationEnAttente()
    if (r.ok && r.donnees && r.donnees.length > 0) return r.donnees.length
    return 0
  } catch {
    return 0
  }
}

export async function cacheEnregistrer(chemin: string, json: string): Promise<boolean> {
  if (!aBase()) return false
  const r = await window.api.base.cacheEnregistrer(chemin, json)
  return r.ok
}

export async function cacheLire(chemin: string): Promise<string | null> {
  if (!aBase()) return null
  const r = await window.api.base.cacheLire(chemin)
  return r.ok ? (r.donnees ?? null) : null
}

export { TABLES_LOCALES }

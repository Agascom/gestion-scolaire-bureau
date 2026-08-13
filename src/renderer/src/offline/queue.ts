/**
 * File de synchronisation hors-ligne — version persistée dans SQLite
 * (main process), remplaçant l'ancienne implémentation localStorage.
 *
 * Garde les noms d'exports utilisés par les pages mais expose des fonctions
 * asynchrones (IPC vers sql.js).
 */

import type { OperationLocale } from '../global'
import {
  enregistrerOperation as enregistrerOperationBase,
  operationsEnAttente,
  supprimerOperation,
  incrementerTentative,
  type OperationAEnregistrer,
  type TableLocale
} from './base'

export interface OperationFile extends OperationLocale {}

export async function enregistrerOperation(operation: OperationAEnregistrer): Promise<OperationFile | null> {
  const id = await enregistrerOperationBase(operation)
  if (id == null) return null
  return { id, type: operation.type, table_cible: operation.table, id_local: operation.idLocal ?? null, chemin: operation.chemin, methode: operation.methode, corps: operation.corps !== undefined ? JSON.stringify(operation.corps) : null, id_serveur: null, created_at: new Date().toISOString(), tentatives: 0 }
}

export async function supprimer(id: number): Promise<boolean> {
  return supprimerOperation(id)
}

export async function marquerTentativeEchouee(id: number): Promise<boolean> {
  return incrementerTentative(id)
}

export async function lireTouteLaFile(): Promise<OperationFile[]> {
  return operationsEnAttente() as Promise<OperationFile[]>
}

export async function nombreOperationsEnAttente(): Promise<number> {
  const ops = await operationsEnAttente()
  return ops.length
}

export type { OperationAEnregistrer, TableLocale }
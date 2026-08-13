/**
 * Moteur de synchronisation « Mise en ligne ».
 *
 * Rejoue les opérations en attente (file SQLite) vers l'API en ligne, dans
 * l'ordre chronologique. Pour chaque opération réussie :
 *  - l'identifiant serveur renvoyé est mappé sur la ligne locale ;
 *  - la ligne locale passe _synchro=1 ;
 *  - la file devient vide.
 *
 * Conflits « dernière date gagne » : si le serveur répond avec un updated_at
 * plus récent que la modification locale, on aligne la ligne locale sur
 * l'état serveur (le serveur gagne). Sinon la modification locale est
 * conservée (_synchro=1).
 */

import type { OperationLocale } from '../global'
import { requeteHttpBrute, type Enveloppe, type OptionsRequete } from '../api/http'
import {
  marquerSynchronise,
  supprimerOperation,
  incrementerTentative,
  setOperationIdServeur,
  alignerSurServeur,
  operationsEnAttente,
  type TableLocale
} from './base'

export interface ResultatSynchronisation {
  synchronisees: number
  echouees: number
  reste: number
}

/** Type d'opération -> table locale + mode. */
const TYPES_TABLES: Record<string, TableLocale> = {
  eleves: 'eleves',
  encaissements: 'encaissements',
  depenses: 'depenses',
  evaluations: 'evaluations',
  evaluation_notes: 'evaluation_notes',
  classes: 'classes',
  enseignants: 'enseignants',
  frais: 'frais',
  absences: 'absences',
  materiel: 'materiel',
  emplois_du_temps: 'emplois_du_temps',
  utilisateurs: 'utilisateurs'
}

export function tablePourType(operation: { type: string; table?: string }): TableLocale {
  return TYPES_TABLES[operation.type] ?? (operation.table as TableLocale) ?? 'eleves'
}

function corpsDe(operation: OperationLocale): unknown {
  if (!operation.corps) return undefined
  try {
    return JSON.parse(operation.corps)
  } catch {
    return undefined
  }
}

/**
 * Extrait l'id serveur créé depuis une réponse API (« data.id » ou « id »).
 */
function idServeurDe(data: unknown): number | undefined {
  if (data && typeof data === 'object') {
    const d = data as { id?: unknown }
    return typeof d.id === 'number' ? d.id : undefined
  }
  return undefined
}

function dateMajDe(data: unknown): string | undefined {
  if (data && typeof data === 'object') {
    const d = data as { updated_at?: unknown; date_encaissement?: unknown }
    const v = d.updated_at ?? d.date_encaissement
    return typeof v === 'string' && v ? v : undefined
  }
  return undefined
}

/**
 * Rejoue une opération. `jouerEcriture` est injecter pour permettre aux tests
 * de fournir un faux client (retourne false si hors-ligne).
 */
export async function synchroniser(
  jouerEcriture: (operation: OperationLocale) => Promise<boolean> = jouerEcritureReelle
): Promise<ResultatSynchronisation> {
  const operations = await operationsEnAttente()
  let synchronisees = 0
  let echouees = 0

  for (const operation of operations) {
    const succes = await jouerEcriture(operation)
    if (succes) {
      await supprimerOperation(operation.id)
      synchronisees++
    } else {
      await incrementerTentative(operation.id)
      echouees++
    }
  }

  const reste = await operationsEnAttente()
  return { synchronisees, echouees, reste: reste.length }
}

/**
 * Rejoueur réel : envoie l'opération à l'API et réconcilie la ligne locale.
 */
async function jouerEcritureReelle(operation: OperationLocale): Promise<boolean> {
  const methodes = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const
  const methode = (operation.methode.toUpperCase() as (typeof methodes)[number]) || 'POST'
  const options: OptionsRequete = { methode, corps: corpsDe(operation) }

  const reponse = await requeteHttpBrute<Enveloppe<unknown>>(operation.chemin, options)
  if (!reponse.ok) return false

  // 1. Identifier l'id serveur créé/mis à jour.
  let idServeur = idServeurDe(reponse.donnees)
  if (idServeur === undefined && reponse.donnees && typeof reponse.donnees === 'object') {
    idServeur = idServeurDe((reponse.donnees as { data?: unknown }).data)
  }
  if (idServeur !== undefined) {
    await setOperationIdServeur(operation.id, idServeur)
  }

  const table = tablePourType(operation)

  // 2. Réconcilier la ligne locale.
  if (operation.type === 'eleves' || operation.type === 'encaissements' || operation.type === 'depenses' || operation.type === 'evaluations' || operation.type === 'frais' || operation.type === 'materiel' || operation.type === 'absences' || operation.type === 'emplois_du_temps' || operation.type === 'classes' || operation.type === 'enseignants' || operation.type === 'evaluation_notes' || operation.type === 'utilisateurs') {
    if (operation.id_local != null) {
      // Conflit « dernière date gagne » : si le serveur a été modifié après
      // nous, on aligne la ligne locale sur l'état serveur.
      const reponseDonnees =
        reponse.donnees && typeof reponse.donnees === 'object'
          ? ((reponse.donnees as { data?: Record<string, unknown> }).data ?? (reponse.donnees as Record<string, unknown>))
          : undefined
      const dateMajServeur = dateMajDe(reponse.donnees)
      const ligneLocale = await lireLigneLocale(table, operation.id_local)
      const dateMajLocale = ligneLocale?._modifie_le
      if (dateMajServeur && dateMajLocale && dateMajServeur > dateMajLocale) {
        await alignerSurServeur(table, operation.id_local, (reponseDonnees as Record<string, unknown>) ?? {})
      } else {
        await marquerSynchronise(table, operation.id_local, idServeur ?? null)
      }
    }
  } else if (operation.id_local != null) {
    await marquerSynchronise(table, operation.id_local, idServeur ?? null)
  }

  return true
}

async function lireLigneLocale(
  table: TableLocale,
  idLocal: number
): Promise<Record<string, unknown> & { _modifie_le?: string } | null> {
  const reponse = await window.api.base.lire(table, idLocal)
  if (!reponse.ok) return null
  const d = reponse.donnees as (Record<string, unknown> & { _modifie_le?: string }) | undefined
  return d ?? null
}
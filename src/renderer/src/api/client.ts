import { lireTouteLaFile, enregistrerOperation, supprimer, marquerTentativeEchouee } from '../offline/queue'
import { fichierParametres } from './stockage'

/**
 * Client API Laravel — mode hors-ligne.
 *
 * En ligne : requêtes envoyées directement à la base URL configurée (Paramètres).
 * Hors ligne : les opérations d'écriture sont mises en file et rejouées dès que
 * la connexion revient. Les lectures hors ligne retombent sur les données mock.
 */

export interface ReponseApi<T> {
  ok: boolean
  statut: number
  donnees?: T
  erreur?: string
}

export interface OptionsRequete {
  methode?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  corps?: unknown
  enFile?: boolean // force la mise en file même en ligne (0 ou 1 pour le moment)
}

function baseUrl(): string {
  const params = fichierParametres.lire()
  return (params.baseUrlApi || '').trim().replace(/\/+$/, '') || 'http://localhost:8000/api'
}

function estEnLigne(): boolean {
  return navigator.onLine === true
}

/**
 * Opération hors-ligne : est une écriture (elle doit être rejouée) ?
 */
function estUneEciture(methode: string): boolean {
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(methode.toUpperCase())
}

/**
 * Requête HTTP vraie vers l'API Laravel (body JSON, en-têtes de base).
 */
async function requeteHttp<T>(
  chemin: string,
  options: OptionsRequete
): Promise<ReponseApi<T>> {
  const url = `${baseUrl()}/${chemin.replace(/^\/+/, '')}`
  try {
    const reponse = await fetch(url, {
      method: options.methode ?? 'GET',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: options.corps !== undefined ? JSON.stringify(options.corps) : undefined
    })
    let donnees: T | undefined
    try {
      donnees = (await reponse.json()) as T
    } catch {
      donnees = undefined
    }
    return { ok: reponse.ok, statut: reponse.status, donnees }
  } catch (erreur) {
    return { ok: false, statut: 0, erreur: String(erreur) }
  }
}

/**
 * Rejoue toutes les opérations en attente (appelé quand la connexion revient).
 */
async function rejouerFile(): Promise<{ synchronisees: number; echouees: number }> {
  const enAttente = lireTouteLaFile()
  let synchronisees = 0
  let echouees = 0

  for (const operation of enAttente) {
    const resultat = await requeteHttp<unknown>(operation.chemin, {
      methode: operation.methode,
      corps: operation.corps
    })
    if (resultat.ok) {
      supprimer(operation.id)
      synchronisees++
    } else {
      marquerTentativeEchouee(operation.id)
      echouees++
    }
  }
  return { synchronisees, echouees }
}

/**
 * Client principal.
 */
export const client = {
  /**
   * Requête générique. En hors-ligne, les écritures sont mises en file ;
   * les lectures retournent ok=false (le page gère le repli sur les mocks).
   */
  async requete<T>(chemin: string, options: OptionsRequete = {}): Promise<ReponseApi<T>> {
    const methode = (options.methode ?? 'GET').toUpperCase()
    const horsLigne = !estEnLigne()

    if (horsLigne && estUneEciture(methode)) {
      const operation = enregistrerOperation({
        chemin,
        methode,
        corps: options.corps
      })
      return {
        ok: true,
        statut: 0,
        donnees: { operationIds: [operation.id], file: true } as T
      }
    }

    return requeteHttp<T>(chemin, options)
  },

  get<T>(chemin: string): Promise<ReponseApi<T>> {
    return this.requete<T>(chemin, { methode: 'GET' })
  },

  post<T>(chemin: string, corps: unknown): Promise<ReponseApi<T>> {
    return this.requete<T>(chemin, { methode: 'POST', corps })
  },

  put<T>(chemin: string, corps: unknown): Promise<ReponseApi<T>> {
    return this.requete<T>(chemin, { methode: 'PUT', corps })
  },

  del<T>(chemin: string): Promise<ReponseApi<T>> {
    return this.requete<T>(chemin, { methode: 'DELETE' })
  },

  rejouerFile
}

// Branche la synchronisation sur les évènements onLine / offLine.
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    void client.rejouerFile()
  })
}
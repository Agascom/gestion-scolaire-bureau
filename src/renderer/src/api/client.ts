import { lireTouteLaFile, enregistrerOperation, supprimer, marquerTentativeEchouee } from '../offline/queue'
import { fichierParametres } from './stockage'
import { lireJeton, effacerSession } from './token'

/**
 * Client API Laravel — mode dégradé / hors-ligne.
 *
 * En ligne : requêtes envoyées à la base URL configurée (Paramètres), avec le
 * jeton Sanctum (Authorization: Bearer) et déballage de l'enveloppe
 * `{ success, data, message }` : `reponse.donnees` est donc la vraie payload.
 * Hors ligne : les opérations d'écriture sont mises en file et rejouées dès
 * que la connexion revient. Les lectures hors ligne retournent ok=false (la
 * page retombe sur les données mock de repli).
 */

export interface ReponseApi<T> {
  ok: boolean
  statut: number
  donnees?: T
  erreur?: string
  message?: string
}

export interface OptionsRequete {
  methode?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  corps?: unknown
  enFile?: boolean // force la mise en file même en ligne (0 ou 1 pour le moment)
}

function baseUrl(): string {
  const params = fichierParametres.lire()
  return (params.baseUrlApi || '').trim().replace(/\/+$/, '') || 'https://api.agascom.com/api/v1'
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

export interface Enveloppe<T> {
  success?: boolean
  data?: T
  message?: string
  errors?: Record<string, string[]>
}

/**
 * Requête HTTP vraie vers l'API Laravel (body JSON, jeton Bearer, enveloppe).
 */
async function requeteHttp<T>(
  chemin: string,
  options: OptionsRequete
): Promise<ReponseApi<T>> {
  const url = `${baseUrl()}/${chemin.replace(/^\/+/, '')}`
  try {
    const jeton = lireJeton()
    const reponse = await fetch(url, {
      method: options.methode ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(jeton ? { Authorization: `Bearer ${jeton}` } : {})
      },
      body: options.corps !== undefined ? JSON.stringify(options.corps) : undefined
    })

    let corps: Enveloppe<T> | undefined
    try {
      corps = (await reponse.json()) as Enveloppe<T>
    } catch {
      corps = undefined
    }

    if (reponse.status === 401) {
      effacerSession()
      return {
        ok: false,
        statut: 401,
        erreur: corps?.message ?? 'Session expirée. Veuillez vous reconnecter.'
      }
    }

    if (!reponse.ok) {
      const message = typeof corps?.message === 'string' && corps.message.trim() ? corps.message : `Erreur HTTP ${reponse.status}`
      const details = corps?.errors
        ? Object.values(corps.errors)
            .flat()
            .slice(0, 3)
            .join(' · ')
        : undefined
      return {
        ok: false,
        statut: reponse.status,
        erreur: details ? `${message} (${details})` : message,
        message
      }
    }

    // Enveloppe uniforme { success, data, message } (ApiController::success).
    if (corps && typeof corps === 'object' && 'data' in corps) {
      return {
        ok: true,
        statut: reponse.status,
        donnees: corps.data as T,
        message: corps.message
      }
    }

    // Réponse non enveloppée (rare) : retournée telle quelle.
    return { ok: true, statut: reponse.status, donnees: corps as T }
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
      methode: operation.methode as OptionsRequete['methode'],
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
   * les lectures retournent ok=false (la page gère le repli sur les mocks).
   */
  async requete<T>(chemin: string, options: OptionsRequete = {}): Promise<ReponseApi<T>> {
    const methode = (options.methode ?? 'GET').toUpperCase()
    const horsLigne = !estEnLigne()
    const estAuthentification = chemin.replace(/^\/+/, '').startsWith('auth/')

    // La connexion n'est jamais mise en file : elle doit échouer si hors-ligne.
    if (horsLigne && estUneEciture(methode) && !estAuthentification) {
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
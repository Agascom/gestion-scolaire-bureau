/**
 * Requête HTTP brute vers l'API Laravel (fetch + enveloppe), partagée par le
 * client en ligne et le moteur de synchronisation hors-ligne.
 */

import { fichierParametres } from './stockage'
import { attendreJeton, effacerSession } from './token'

export interface Enveloppe<T> {
  success?: boolean
  data?: T
  message?: string
  errors?: Record<string, string[]>
}

export interface OptionsRequete {
  methode?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  corps?: unknown
}

export interface ReponseBrute<T> {
  ok: boolean
  statut: number
  donnees?: T
  erreur?: string
  message?: string
}

export function baseUrl(): string {
  const params = fichierParametres.lire()
  return (params.baseUrlApi || '').trim().replace(/\/+$/, '') || 'https://api.agascom.com/api/v1'
}

/**
 * Requête HTTP vraie vers l'API Laravel (body JSON, jeton Bearer, enveloppe).
 * Ne met jamais en file : c'est le rôle du client local-first.
 */
export async function requeteHttpBrute<T>(
  chemin: string,
  options: OptionsRequete
): Promise<ReponseBrute<T>> {
  const url = `${baseUrl()}/${chemin.replace(/^\/+/, '')}`
  try {
    const jeton = await attendreJeton()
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
      await effacerSession()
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
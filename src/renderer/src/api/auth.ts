/**
 * Authentification : connexion, déconnexion, relecture de l'utilisateur.
 */

import { client } from './client'
import { ecrireSession, effacerSession, type SessionConnexion } from './token'

export interface ResultatConnexion {
  ok: boolean
  erreur?: string
  session?: SessionConnexion
}

/**
 * POST /auth/login { email, password } → { token, token_type, user }.
 * En cas de succès, la session est persistée (localStorage) et le client
 * l'utilisera automatiquement (Authorization: Bearer).
 */
export async function connexion(email: string, password: string): Promise<ResultatConnexion> {
  const reponse = await client.post<SessionConnexion>('auth/login', { email, password })

  if (reponse.ok && reponse.donnees && reponse.donnees.token) {
    await ecrireSession(reponse.donnees)
    return { ok: true, session: reponse.donnees }
  }

  return {
    ok: false,
    erreur: reponse.erreur ?? 'Connexion impossible. Vérifiez votre connexion réseau.'
  }
}

/**
 * POST /auth/logout puis purge locale de la session.
 */
export async function deconnexion(): Promise<void> {
  try {
    await client.post('auth/logout', {})
  } catch {
    /* la révocation du jeton est best-effort */
  }
  await effacerSession()
}
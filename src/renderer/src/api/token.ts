/**
 * Session authentifiée (jeton Sanctum + utilisateur connecté).
 *
 * Le jeton est persisté en localStorage (clé `gso:token`) et envoyé par le
 * client API sous la forme `Authorization: Bearer <jeton>` sur chaque requête.
 * Toute modification de session (connexion, 401, déconnexion) émet un
 * évènement `gso:session-change` ; le hook `useSession` s'y abonne.
 */

import { useEffect, useState } from 'react'

export interface EcoleSession {
  id: number
  nom: string
  sigle?: string | null
  adresse?: string | null
  telephone?: string | null
  email?: string | null
}

export interface UtilisateurSession {
  id: number
  name: string
  email: string
  school_id: number | null
  ecole?: EcoleSession | null
  roles: string[]
  permissions: string[]
}

export interface SessionConnexion {
  token: string
  token_type: string
  user: UtilisateurSession
}

const CLE_JETON = 'gso:token'
const CLE_UTILISATEUR = 'gso:user'
const EVENEMENT_SESSION = 'gso:session-change'

export function lireJeton(): string | null {
  try {
    return localStorage.getItem(CLE_JETON)
  } catch {
    return null
  }
}

export function lireUtilisateur(): UtilisateurSession | null {
  try {
    const brut = localStorage.getItem(CLE_UTILISATEUR)
    return brut ? (JSON.parse(brut) as UtilisateurSession) : null
  } catch {
    return null
  }
}

export function lireSession(): SessionConnexion | null {
  const token = lireJeton()
  if (!token) return null
  return { token, token_type: 'Bearer', user: lireUtilisateur() ?? { id: 0, name: '', email: '', school_id: null, roles: [], permissions: [] } }
}

export function estConnecte(): boolean {
  return lireJeton() !== null
}

export function ecrireSession(session: SessionConnexion): void {
  try {
    localStorage.setItem(CLE_JETON, session.token)
    localStorage.setItem(CLE_UTILISATEUR, JSON.stringify(session.user))
  } catch (erreur) {
    console.error('Impossible de persister la session :', erreur)
  }
  notifierChangement()
}

export function effacerSession(): void {
  try {
    localStorage.removeItem(CLE_JETON)
    localStorage.removeItem(CLE_UTILISATEUR)
  } catch {
    /* stockage indisponible : rien à nettoyer */
  }
  notifierChangement()
}

function notifierChangement(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENEMENT_SESSION))
  }
}

export function abonnerSession(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined
  window.addEventListener(EVENEMENT_SESSION, cb)
  return () => window.removeEventListener(EVENEMENT_SESSION, cb)
}

/**
 * Hook React : session courante, réactivement mise à jour (connexion, 401, logout).
 */
export function useSession(): SessionConnexion | null {
  const [session, setSession] = useState<SessionConnexion | null>(() => lireSession())

  useEffect(() => {
    const maj = (): void => setSession(lireSession())
    return abonnerSession(maj)
  }, [])

  return session
}
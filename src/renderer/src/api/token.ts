/**
 * Session authentifiée (jeton Sanctum + utilisateur connecté).
 *
 * Le jeton est conservé côté main process (SQLite), inaccessible via
 * localStorage : un script injecté (XSS ou extension) ne peut pas le lire
 * directement. Le renderer garde une copie en mémoire et expose un accès via
 * `window.api.base.session*` ; en environnement sans Electron (dev navigateur),
 * on retombe sur localStorage.
 *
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

/** Copie en mémoire de la session (chargée une fois au démarrage). */
let cacheSession: SessionConnexion | null = null
let promesseInit: Promise<void> | null = null

function aSessionIpc(): boolean {
  return typeof window !== 'undefined' && !!window.api?.base?.sessionLire
}

function aLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined'
  } catch {
    return false
  }
}

function utilisateurVide(): UtilisateurSession {
  return { id: 0, name: '', email: '', school_id: null, roles: [], permissions: [] }
}

/** Lit la session depuis localStorage (repli navigateur / ancienne version). */
function sessionDepuisLocalStorage(): SessionConnexion | null {
  if (!aLocalStorage()) return null
  try {
    const brut = localStorage.getItem(CLE_JETON)
    if (!brut) return null
    let utilisateur: UtilisateurSession | null = null
    try {
      const user = localStorage.getItem(CLE_UTILISATEUR)
      utilisateur = user ? (JSON.parse(user) as UtilisateurSession) : null
    } catch {
      utilisateur = null
    }
    return { token: brut, token_type: 'Bearer', user: utilisateur ?? utilisateurVide() }
  } catch {
    return null
  }
}

/** Charge la session depuis le main (ou migre depuis localStorage). */
async function sessionDepuisIpc(): Promise<SessionConnexion | null> {
  try {
    const r = await window.api.base.sessionLire()
    if (r.ok && r.donnees) return r.donnees as SessionConnexion
  } catch {
    /* base indisponible : on retombe sur la lecture locale */
  }
  const ancienne = sessionDepuisLocalStorage()
  if (!ancienne) return null
  // Migration : on déplace l'ancienne session localStorage vers le main,
  // puis on l'efface du localStorage pour ne plus y laisser le jeton.
  try {
    const ecrit = await window.api.base.sessionEnregistrer(ancienne)
    if (ecrit.ok) {
      localStorage.removeItem(CLE_JETON)
      localStorage.removeItem(CLE_UTILISATEUR)
    }
  } catch {
    /* la migration est best-effort : la session reste en localStorage */
  }
  return ancienne
}

/**
 * Charge la session au démarrage (une seule fois). À appeler avant le premier
 * rendu pour que `lireSession()` soit exact dès le montage.
 */
export function initialiserSession(): Promise<void> {
  if (!promesseInit) {
    promesseInit = (async () => {
      cacheSession = aSessionIpc() ? await sessionDepuisIpc() : sessionDepuisLocalStorage()
    })().catch(() => {
      cacheSession = null
    })
  }
  return promesseInit
}

/**
 * Garantit que la session est chargée puis retourne le jeton. Utilisé par le
 * client HTTP avant toute requête (évite un Bearer envoyé avant chargement).
 */
export function attendreJeton(): Promise<string | null> {
  return initialiserSession().then(() => cacheSession?.token ?? null).catch(() => null)
}

/** Jeton courant (lecture synchrone du cache mémoire). */
export function lireJeton(): string | null {
  return cacheSession?.token ?? null
}

export function lireUtilisateur(): UtilisateurSession | null {
  return cacheSession?.user ?? null
}

export function lireSession(): SessionConnexion | null {
  return cacheSession
}

export function estConnecte(): boolean {
  return lireJeton() !== null
}

/** Persiste la session (main process, ou localStorage en repli navigateur). */
export async function ecrireSession(session: SessionConnexion): Promise<void> {
  cacheSession = session
  try {
    if (aSessionIpc()) {
      await window.api.base.sessionEnregistrer(session)
    } else if (aLocalStorage()) {
      localStorage.setItem(CLE_JETON, session.token)
      localStorage.setItem(CLE_UTILISATEUR, JSON.stringify(session.user))
    }
  } catch (erreur) {
    console.error('Impossible de persister la session :', erreur)
  }
  notifierChangement()
}

/** Purge la session (main process, ou localStorage en repli navigateur). */
export async function effacerSession(): Promise<void> {
  cacheSession = null
  try {
    if (aSessionIpc()) {
      await window.api.base.sessionEffacer()
    } else if (aLocalStorage()) {
      localStorage.removeItem(CLE_JETON)
      localStorage.removeItem(CLE_UTILISATEUR)
    }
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
    void initialiserSession().then(() => setSession(lireSession()))
    const maj = (): void => setSession(lireSession())
    return abonnerSession(maj)
  }, [])

  return session
}
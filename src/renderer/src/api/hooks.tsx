/**
 * Hooks & utilitaires partagés pour charger des listes depuis l'API.
 */

import { useEffect, useState } from 'react'
import { client, type ReponseApi } from './client'

export type EtatRessource = 'chargement' | 'en-ligne' | 'hors-ligne' | 'erreur'

export interface Ressource<T> {
  donnees: T[]
  etat: EtatRessource
  erreur?: string
  recharger: () => void
}

/**
 * Les endpoints Laravel paginés renvoient `data: { data: [...], total, ... }`
 * tandis que les listes simples renvoient `data: [...]`. Cet utilitaire
 * extrait toujours le tableau.
 */
export function listeDe<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object' && Array.isArray((payload as { data?: unknown }).data)) {
    return ((payload as { data: T[] }).data)
  }
  return []
}

export function totalDe(payload: unknown): number {
  if (payload && typeof payload === 'object' && typeof (payload as { total?: unknown }).total === 'number') {
    return (payload as { total: number }).total
  }
  return 0
}

/**
 * Charge une liste GET `chemin` au montage (et à chaque `recharger()`).
 *
 * - En ligne : les lignes brutes `T` sont converties en `R` via `mapper`
 *   (snake_case → camelCase pour l'affichage).
 * - Hors ligne / erreur : `repli` (données mock) est conservé tel quel et
 *   `etat` précise la situation pour l'affichage.
 */
export function useRessources<T, R = T>(
  chemin: string,
  repli: R[] = [],
  mapper?: (brut: T) => R
): Ressource<R> {
  const [donnees, setDonnees] = useState<R[]>(repli)
  const [etat, setEtat] = useState<EtatRessource>('chargement')
  const [erreur, setErreur] = useState<string | undefined>()
  const [jeu, setJeu] = useState(0)

  useEffect(() => {
    let actif = true
    if (!chemin.trim()) return () => { actif = false }
    setEtat('chargement')
    setErreur(undefined)

    client
      .get<unknown>(chemin)
      .then((reponse: ReponseApi<unknown>) => {
        if (!actif) return
        if (reponse.ok && reponse.donnees !== undefined) {
          const lignes = listeDe<T>(reponse.donnees)
          if (lignes.length > 0) {
            setDonnees(mapper ? lignes.map(mapper) : (lignes as unknown as R[]))
          }
          setEtat('en-ligne')
        } else if (reponse.statut === 0) {
          setEtat('hors-ligne')
          setErreur(reponse.erreur)
        } else {
          setEtat('erreur')
          setErreur(reponse.erreur)
        }
      })
      .catch((e: unknown) => {
        if (!actif) return
        setEtat('hors-ligne')
        setErreur(String(e))
      })

    return () => {
      actif = false
    }
  }, [chemin, jeu])

  return { donnees, etat, erreur, recharger: () => setJeu((j) => j + 1) }
}

/**
 * Charge une donnée unique GET `chemin`. Retourne null tant que rien n'est
 * chargé ; `etat` indique en-ligne / hors-ligne / erreur.
 */
export function useDonnee<T>(chemin: string, repli: T | null = null): {
  donnee: T | null
  etat: EtatRessource
  erreur?: string
  recharger: () => void
} {
  const [donnee, setDonnee] = useState<T | null>(repli)
  const [etat, setEtat] = useState<EtatRessource>('chargement')
  const [erreur, setErreur] = useState<string | undefined>()
  const [jeu, setJeu] = useState(0)

  useEffect(() => {
    let actif = true
    if (!chemin.trim()) return () => { actif = false }
    setEtat('chargement')
    setErreur(undefined)

    client
      .get<unknown>(chemin)
      .then((reponse: ReponseApi<unknown>) => {
        if (!actif) return
        if (reponse.ok && reponse.donnees !== undefined) {
          setDonnee(reponse.donnees as T)
          setEtat('en-ligne')
        } else if (reponse.statut === 0) {
          setEtat('hors-ligne')
          setErreur(reponse.erreur)
        } else {
          setEtat('erreur')
          setErreur(reponse.erreur)
        }
      })
      .catch((e: unknown) => {
        if (!actif) return
        setEtat('hors-ligne')
        setErreur(String(e))
      })

    return () => {
      actif = false
    }
  }, [chemin, jeu])

  return { donnee, etat, erreur, recharger: () => setJeu((j) => j + 1) }
}

/**
 * Barre d'état de chargement affichée par les pages.
 */
export function BandeauRessource({
  etat,
  horsLigneTexte = 'Hors ligne : données locales affichées.'
}: {
  etat: EtatRessource
  horsLigneTexte?: string
}): JSX.Element | null {
  if (etat === 'chargement') {
    return <p className="texte-secondaire">Chargement…</p>
  }
  if (etat === 'hors-ligne') {
    return <div className="alert info">{horsLigneTexte}</div>
  }
  if (etat === 'erreur') {
    return <div className="alert erreur">Impossible de charger les données depuis le serveur.</div>
  }
  return null
}
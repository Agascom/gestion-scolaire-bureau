/**
 * Client API Laravel — mode « local-first » (travailler même sans Internet).
 *
 * Lecture (GET) :
 *  - en ligne : requête vers l'API, résultat mis en cache dans SQLite
 *    (table `cache_lecture`, clé = chemin) ;
 *  - hors-ligne / échec réseau : lecture du cache SQLite. S'il existe, la
 *    page reçoit les données (statut 0 = hors-ligne) ; sinon ok=false et la
 *    page retombe sur les données mock de repli.
 *
 * Écriture (POST/PUT/PATCH/DELETE) :
 *  - en ligne : requête réelle. En cas d'échec réseau, l'opération est mise
 *    en file SQLite (rejouée via le bouton « Mise en ligne ») ;
 *  - hors-ligne : mise en file immédiate, réponse ok=true statut=0.
 *
 * La file est persistée dans SQLite (main process), plus robuste que
 * localStorage.
 */

import { requeteHttpBrute, type OptionsRequete, type ReponseBrute } from './http'
import { cacheEnregistrer, cacheLire, listerLocaux } from '../offline/base'
import { enregistrerOperation } from '../offline/base'
import type { TableLocale } from '../offline/base'

export interface ReponseApi<T> {
  ok: boolean
  statut: number
  donnees?: T
  erreur?: string
  message?: string
}

export interface OptionsClient extends OptionsRequete {
  /** Table locale pour la file (défaut : déduite du chemin). */
  tableLocale?: TableLocale
  /** Force la mise en file même si la connexion est présente. */
  enFile?: boolean
}

function estEnLigne(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === true
}

function estUneEcriture(methode: string): boolean {
  return ['POST', 'PUT', 'PATCH', 'DELETE'].includes(methode.toUpperCase())
}

/** Déduit une table locale depuis le chemin (premier segment). */
function tablePourChemin(chemin: string): TableLocale {
  const segment = chemin.replace(/^\/+/, '').split('/')[0] ?? ''
  const correspondances: Record<string, TableLocale> = {
    eleves: 'eleves',
    enseignant: 'enseignants',
    enseignants: 'enseignants',
    evaluations: 'evaluations',
    encaissements: 'encaissements',
    depenses: 'depenses',
    frais: 'frais',
    absences: 'absences',
    materiel: 'materiel',
    'emplois-du-temps': 'emplois_du_temps',
    classes: 'classes'
  }
  return correspondances[segment] ?? 'eleves'
}

function depuisBrute<T>(r: ReponseBrute<T>): ReponseApi<T> {
  return { ok: r.ok, statut: r.statut, donnees: r.donnees, erreur: r.erreur, message: r.message }
}

async function gererCache(chemin: string, donnees: unknown): Promise<void> {
  try {
    await cacheEnregistrer(chemin, JSON.stringify(donnees))
  } catch {
    /* le cache est un confort : on ignore les erreurs */
  }
}

async function lireCache(chemin: string): Promise<{ donnees: unknown } | null> {
  try {
    const brut = await cacheLire(chemin)
    if (!brut) return null
    return { donnees: JSON.parse(brut) as unknown }
  } catch {
    return null
  }
}

/**
 * Les listes qui ont un miroir local (rempli par le pull) et qui peuvent
 * retomber dessus hors ligne. Les chemins de détail (ex. `eleves/12`), les
 * agrégats (`repertoire`, `stats`) et l'auth sont exclus.
 */
const CHEMINS_AVEC_MIROIR: Record<string, TableLocale> = {
  'eleves': 'eleves',
  'classes': 'classes',
  'enseignants': 'enseignants',
  'frais': 'frais',
  'encaissements': 'encaissements',
  'evaluations': 'evaluations',
  'absences': 'absences',
  'materiel': 'materiel',
  'emplois-du-temps': 'emplois_du_temps',
  'utilisateurs': 'utilisateurs'
}

/**
 * Repli best-effort sur le miroir : renvoie `{ data: [...] }` (forme paginée
 * comprise par `listeDe`) construit depuis la table locale du chemin.
 * `id` prend la valeur de `_id_serveur` pour que les éditions hors ligne
 * visent bien la ressource serveur lors du rejeu.
 */
async function lireMiroir(chemin: string): Promise<{ donnees: unknown } | null> {
  const segment = chemin.replace(/^\/+/, '').split('/')[0] ?? ''
  const table = CHEMINS_AVEC_MIROIR[segment]
  if (!table) return null
  try {
    const lignes = (await listerLocaux(table)) as unknown as Record<string, unknown>[]
    if (lignes.length === 0) return null
    const publiees = lignes.map((l) => {
      const clone: Record<string, unknown> = {}
      for (const [cle, valeur] of Object.entries(l)) {
        if (cle.startsWith('_')) continue
        clone[cle] = cle === 'id' ? ((l._id_serveur as number | null) ?? l.id) : valeur
      }
      return clone
    })
    return { donnees: { data: publiees } }
  } catch {
    return null
  }
}

/**
 * Client principal.
 */
export const client = {
  async requete<T>(chemin: string, options: OptionsClient = {}): Promise<ReponseApi<T>> {
    const methode = (options.methode ?? 'GET').toUpperCase()
    const estEcriture = estUneEcriture(methode)
    const estAuthentification = chemin.replace(/^\/+/, '').startsWith('auth/')

    if (!estEcriture) {
      // ---- LECTURE ----
      if (estEnLigne()) {
        const r = await requeteHttpBrute<T>(chemin, options)
        if (r.ok && r.donnees !== undefined) {
          await gererCache(chemin, r.donnees)
          return depuisBrute(r)
        }
        // Échec réseau (statut 0) : on retombe sur le cache local.
        if (r.statut === 0) {
          const cache = await lireCache(chemin)
          if (cache) return { ok: true, statut: 0, donnees: cache.donnees as T }
          const miroir = await lireMiroir(chemin)
          if (miroir) return { ok: true, statut: 0, donnees: miroir.donnees as T }
        }
        return depuisBrute(r)
      }

      // Hors-ligne : lecture du cache SQLite.
      const cache = await lireCache(chemin)
      if (cache) return { ok: true, statut: 0, donnees: cache.donnees as T }
      const miroir = await lireMiroir(chemin)
      if (miroir) return { ok: true, statut: 0, donnees: miroir.donnees as T }
      return { ok: false, statut: 0, erreur: 'Hors ligne et aucune donnée en cache.' }
    }

    // ---- ÉCRITURE ----
    // La connexion n'est jamais mise en file : elle doit échouer si hors-ligne.
    if (estAuthentification) {
      return depuisBrute(await requeteHttpBrute<T>(chemin, options))
    }

    if (estEnLigne() && !options.enFile) {
      const r = await requeteHttpBrute<T>(chemin, options)
      if (r.ok) return depuisBrute(r)
      // Échec réseau : on met en file pour la « Mise en ligne ».
      if (r.statut === 0) {
        await enregistrerOperation({
          type: tablePourChemin(chemin),
          table: options.tableLocale ?? tablePourChemin(chemin),
          chemin,
          methode,
          corps: options.corps
        })
        return { ok: true, statut: 0, donnees: undefined, message: 'Opération mise en file (hors ligne).' }
      }
      // Erreur serveur (validation, 4xx…) : on la renvoie telle quelle.
      return depuisBrute(r)
    }

    // Hors-ligne : mise en file immédiate.
    await enregistrerOperation({
      type: tablePourChemin(chemin),
      table: options.tableLocale ?? tablePourChemin(chemin),
      chemin,
      methode,
      corps: options.corps
    })
    return { ok: true, statut: 0, donnees: undefined, message: 'Opération mise en file (hors ligne).' }
  },

  get<T>(chemin: string): Promise<ReponseApi<T>> {
    return this.requete<T>(chemin, { methode: 'GET' })
  },

  post<T>(chemin: string, corps: unknown, options?: Omit<OptionsClient, 'methode' | 'corps'>): Promise<ReponseApi<T>> {
    return this.requete<T>(chemin, { methode: 'POST', corps, ...options })
  },

  put<T>(chemin: string, corps: unknown, options?: Omit<OptionsClient, 'methode' | 'corps'>): Promise<ReponseApi<T>> {
    return this.requete<T>(chemin, { methode: 'PUT', corps, ...options })
  },

  del<T>(chemin: string, options?: Omit<OptionsClient, 'methode' | 'corps'>): Promise<ReponseApi<T>> {
    return this.requete<T>(chemin, { methode: 'DELETE', ...options })
  }
}
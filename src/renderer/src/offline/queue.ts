/**
 * File de synchronisation hors-ligne.
 *
 * Stocke les opérations d'écriture (POST/PUT/PATCH/DELETE) dans localStorage
 * au format JSON lorsque la connexion est indisponible, puis les rejoue dans
 * l'ordre quand la connexion revient (evènements online/offline), avec
 * plusieurs tentatives simples.
 */

export interface OperationFile {
  id: string
  chemin: string
  methode: string
  corps: unknown
  creeesLe: string
  tentatives: number
}

const CLE_FILE = 'gso:file:operations'
const TENTATIVES_MAX = 5

function charger(): OperationFile[] {
  try {
    const brut = localStorage.getItem(CLE_FILE)
    return brut ? (JSON.parse(brut) as OperationFile[]) : []
  } catch {
    return []
  }
}

function sauvegarder(operations: OperationFile[]): void {
  try {
    localStorage.setItem(CLE_FILE, JSON.stringify(operations))
  } catch (erreur) {
    console.error('Impossible de sauvegarder la file hors-ligne :', erreur)
  }
}

function genererId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/**
 * Ajoute une opération à la file. Retourne l'opération créée.
 */
export function enregistrerOperation(operation: {
  chemin: string
  methode: string
  corps: unknown
}): OperationFile {
  const entree: OperationFile = {
    id: genererId(),
    chemin: operation.chemin,
    methode: operation.methode.toUpperCase(),
    corps: operation.corps,
    creeesLe: new Date().toISOString(),
    tentatives: 0
  }
  const operations = charger()
  operations.push(entree)
  sauvegarder(operations)
  return entree
}

/**
 * Supprime une opération de la file (après synchronisation réussie).
 */
export function supprimer(id: string): void {
  sauvegarder(charger().filter((o) => o.id !== id))
}

/**
 * Incrémente le compteur de tentatives et élimine les opérations
 * trop souvent retentées (considérées comme définitivement en erreur).
 */
export function marquerTentativeEchouee(id: string): void {
  sauvegarder(
    charger()
      .map((o) => (o.id === id ? { ...o, tentatives: o.tentatives + 1 } : o))
      .filter((o) => o.tentatives <= TENTATIVES_MAX)
  )
}

export function lireTouteLaFile(): OperationFile[] {
  return charger()
}

export function viderLaFile(): void {
  localStorage.removeItem(CLE_FILE)
}

/**
 * Joue une opération : fetch réel (base URL + jeton Bearer). Retourne true si réussite.
 */
export async function jouerOperation(operation: OperationFile): Promise<boolean> {
  try {
    const jeton = localStorage.getItem('gso:token')
    const params = readParametres()
    const base = (params.baseUrlApi || 'https://api.agascom.com/api/v1').replace(/\/+$/, '')
    const reponse = await fetch(`${base}/${operation.chemin.replace(/^\/+/, '')}`, {
      method: operation.methode,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(jeton ? { Authorization: `Bearer ${jeton}` } : {})
      },
      body: operation.corps !== undefined ? JSON.stringify(operation.corps) : undefined
    })
    return reponse.ok
  } catch {
    return false
  }
}

function readParametres(): { baseUrlApi?: string } {
  try {
    const brut = localStorage.getItem('gso:parametres')
    return brut ? (JSON.parse(brut) as { baseUrlApi?: string }) : {}
  } catch {
    return {}
  }
}

/**
 * Tente de rejouer toute la file. Retourne le nombre d'opérations réussies.
 * S'arrête à la première erreur persistante pour conserver l'ordre chronologique.
 */
export async function rejouerTouteFile(): Promise<number> {
  const operations = charger()
  let synchronisees = 0
  for (const operation of operations) {
    const succes = await jouerOperation(operation)
    if (succes) {
      supprimer(operation.id)
      synchronisees++
    } else {
      marquerTentativeEchouee(operation.id)
      if (operation.tentatives >= TENTATIVES_MAX) continue
      break
    }
  }
  return synchronisees
}

/**
 * Nombre d'opérations en attente (pour l'affichage dans la topbar).
 */
export function nombreOperationsEnAttente(): number {
  return charger().length
}
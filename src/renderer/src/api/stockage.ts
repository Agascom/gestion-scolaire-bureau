/**
 * Stockage local des paramètres de l'application (localStorage).
 * Persiste la base URL de l'API, le nom de l'école, etc.
 */

export interface ParametresApplication {
  nomEcole: string
  sigle: string
  baseUrlApi: string
  anneeAcademique: string
  devise: string
}

const CLE_PARAMETRES = 'gso:parametres'

export const parametresParDefaut: ParametresApplication = {
  nomEcole: 'Complexe Scolaire Notre-Dame de France',
  sigle: 'CSNDF',
  baseUrlApi: 'https://api.agascom.com/api/v1',
  anneeAcademique: '2025-2026',
  devise: 'FCFA'
}

export const fichierParametres = {
  lire(): ParametresApplication {
    try {
      const brut = localStorage.getItem(CLE_PARAMETRES)
      if (brut) return { ...parametresParDefaut, ...(JSON.parse(brut) as Partial<ParametresApplication>) }
    } catch {
      /* configuration corrompue : retour aux valeurs par défaut */
    }
    return { ...parametresParDefaut }
  },

  enregistrer(params: ParametresApplication): void {
    localStorage.setItem(CLE_PARAMETRES, JSON.stringify(params))
  },

  reinitialiser(): void {
    localStorage.removeItem(CLE_PARAMETRES)
  }
}

export function formaterMontant(montant: number): string {
  return `${montant.toLocaleString('fr-FR')} FCFA`
}
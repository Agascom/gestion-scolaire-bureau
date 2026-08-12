/**
 * Données MOCK gabonaises — utilisées tant que l'API Laravel n'est pas déployée.
 * Montants en FCFA. Ville : Libreville (Gabon).
 */

export interface Eleve {
  id: number
  matricule: string
  nom: string
  prenom: string
  sexe: 'M' | 'F'
  dateNaissance: string
  communeNaissance: string
  nationalite: string
  classe: string
  statut: 'Inscrit' | 'Réinscrit' | 'Transféré' | 'Radié' | 'Diplômé'
  tuteur: string
  telephoneTuteur: string
}

export interface Classe {
  id: number
  nom: string
  niveau: string
  cycle: string
  salle: string
  professeurPrincipal: string
  effectif: number
}

export interface Enseignant {
  id: number
  matricule: string
  nom: string
  prenom: string
  telephone: string
  email: string
  specialite: string
  statut: 'Titulaire' | 'Vacataire'
  salaireBase: number
  affectations: string[]
}

export interface Encaissement {
  id: number
  date: string
  eleve: string
  matricule: string
  libelle: string
  mode: string
  reference: string
  montant: number
  statut: 'Payé' | 'Partiel' | 'En attente'
}

export interface Depense {
  id: number
  date: string
  nature: string
  libelle: string
  fournisseur: string
  montant: number
}

export interface PaieLigne {
  id: number
  enseignant: string
  base: number
  primes: number
  avances: number
  retenues: number
  net: number
}

export interface Matiere {
  nom: string
  coefficient: number
}

export interface NoteEleve {
  nom: string
  prenom: string
  notes: Record<string, number | null>
}

export const listeEleves: Eleve[] = [
  { id: 1, matricule: 'CSNDF-2025-0001', nom: 'BOUKINDA', prenom: 'Aïcha', sexe: 'F', dateNaissance: '2011-04-12', communeNaissance: 'Libreville', nationalite: 'Gabonaise', classe: '6e A', statut: 'Inscrit', tuteur: 'Boukinda Jean' , telephoneTuteur: '+241 06 12 34 56' },
  { id: 2, matricule: 'CSNDF-2025-0002', nom: 'MOUKAGNI', prenom: 'Steeve', sexe: 'M', dateNaissance: '2010-09-03', communeNaissance: 'Franceville', nationalite: 'Gabonaise', classe: '6e A', statut: 'Réinscrit', tuteur: 'Moukagni Léon', telephoneTuteur: '+241 07 98 76 54' },
  { id: 3, matricule: 'CSNDF-2025-0003', nom: 'OBAME', prenom: 'Prisca', sexe: 'F', dateNaissance: '2009-11-21', communeNaissance: 'Port-Gentil', nationalite: 'Gabonaise', classe: '5e B', statut: 'Inscrit', tuteur: 'Obame Marcel', telephoneTuteur: '+241 05 45 67 89' },
  { id: 4, matricule: 'CSNDF-2025-0004', nom: 'NDONG', prenom: 'Patrick', sexe: 'M', dateNaissance: '2008-07-15', communeNaissance: 'Oyem', nationalite: 'Gabonaise', classe: '4e A', statut: 'Transféré', tuteur: 'Ndong Paul', telephoneTuteur: '+241 06 22 33 44' },
  { id: 5, matricule: 'CSNDF-2025-0005', nom: 'MBOUMBOU', prenom: 'Clarisse', sexe: 'F', dateNaissance: '2007-02-27', communeNaissance: 'Lambaréné', nationalite: 'Gabonaise', classe: '3e A', statut: 'Réinscrit', tuteur: 'Mboumbou Aimé', telephoneTuteur: '+241 07 55 66 77' },
  { id: 6, matricule: 'CSNDF-2025-0006', nom: 'AYI', prenom: 'Brice', sexe: 'M', dateNaissance: '2006-05-18', communeNaissance: 'Libreville', nationalite: 'Gabonaise', classe: '2nde A', statut: 'Inscrit', tuteur: 'Ayi Félix', telephoneTuteur: '+241 06 44 55 66' },
  { id: 7, matricule: 'CSNDF-2025-0007', nom: 'ESSONO', prenom: 'Nathalie', sexe: 'F', dateNaissance: '2005-08-09', communeNaissance: 'Tchibanga', nationalite: 'Gabonaise', classe: '1ère D', statut: 'Inscrit', tuteur: 'Essono Vincent', telephoneTuteur: '+241 05 33 22 11' },
  { id: 8, matricule: 'CSNDF-2025-0008', nom: 'TSIBA', prenom: 'Gérard', sexe: 'M', dateNaissance: '2004-03-30', communeNaissance: 'Libreville', nationalite: 'Gabonaise', classe: 'Terminale C', statut: 'Inscrit', tuteur: 'Tsiba Gilbert', telephoneTuteur: '+241 07 12 98 76' }
]

export const listeClasses: Classe[] = [
  { id: 1, nom: '6e A', niveau: '6e', cycle: 'Collège', salle: 'B11', professeurPrincipal: 'Mme BEKA', effectif: 2 },
  { id: 2, nom: '5e B', niveau: '5e', cycle: 'Collège', salle: 'B12', professeurPrincipal: 'M. NZIENGUI', effectif: 1 },
  { id: 3, nom: '4e A', niveau: '4e', cycle: 'Collège', salle: 'B21', professeurPrincipal: 'Mme OYO', effectif: 1 },
  { id: 4, nom: '3e A', niveau: '3e', cycle: 'Collège', salle: 'B22', professeurPrincipal: 'M. AKEBE', effectif: 1 },
  { id: 5, nom: '2nde A', niveau: '2nde', cycle: 'Lycée général', salle: 'L11', professeurPrincipal: 'M. MINKO', effectif: 1 },
  { id: 6, nom: '1ère D', niveau: '1ère', cycle: 'Lycée général', salle: 'L12', professeurPrincipal: 'Mme KOMBILA', effectif: 1 },
  { id: 7, nom: 'Terminale C', niveau: 'Terminale', cycle: 'Lycée général', salle: 'L21', professeurPrincipal: 'M. ABESSOLO', effectif: 1 },
  { id: 8, nom: 'CP1', niveau: 'CP1', cycle: 'Primaire', salle: 'P03', professeurPrincipal: 'Mme MBOUMBA', effectif: 0 },
  { id: 9, nom: 'Grande Section', niveau: 'Grande Section', cycle: 'Maternelle', salle: 'M01', professeurPrincipal: 'Mme EYEGHE', effectif: 0 }
]

export const listeEnseignants: Enseignant[] = [
  { id: 1, matricule: 'ENS-001', nom: 'BEKA', prenom: 'Sylvie', telephone: '+241 06 01 02 03', email: 's.beka@csndf.ga', specialite: 'Mathématiques', statut: 'Titulaire', salaireBase: 350000, affectations: ['6e A — Maths', '5e B — Maths'] },
  { id: 2, matricule: 'ENS-002', nom: 'NZIENGUI', prenom: 'Thierry', telephone: '+241 07 04 05 06', email: 't.nziengui@csndf.ga', specialite: 'Français', statut: 'Titulaire', salaireBase: 320000, affectations: ['6e A — Français', '4e A — Français'] },
  { id: 3, matricule: 'ENS-003', nom: 'MINTOSSA', prenom: 'Paulette', telephone: '+241 05 07 08 09', email: 'p.mintossa@csndf.ga', specialite: 'Physique-Chimie', statut: 'Vacataire', salaireBase: 280000, affectations: ['3e A — Physique-Chimie', '2nde A — Physique-Chimie'] },
  { id: 4, matricule: 'ENS-004', nom: 'KOMBILA', prenom: 'Françoise', telephone: '+241 06 10 11 12', email: 'f.kombila@csndf.ga', specialite: 'SVT', statut: 'Titulaire', salaireBase: 310000, affectations: ['1ère D — SVT'] },
  { id: 5, matricule: 'ENS-005', nom: 'ABESSOLO', prenom: 'Constant', telephone: '+241 07 13 14 15', email: 'c.abessolo@csndf.ga', specialite: 'Anglais', statut: 'Vacataire', salaireBase: 250000, affectations: ['Terminale C — Anglais', '4e A — Anglais'] },
  { id: 6, matricule: 'ENS-006', nom: 'AYOUME', prenom: 'Bertrand', telephone: '+241 05 16 17 18', email: 'b.ayoume@csndf.ga', specialite: 'Histoire-Géographie', statut: 'Titulaire', salaireBase: 340000, affectations: ['5e B — Histoire-Géo'] }
]

export const listeMatiere: Matiere[] = [
  { nom: 'Maths', coefficient: 4 },
  { nom: 'Français', coefficient: 4 },
  { nom: 'Physique-Chimie', coefficient: 3 },
  { nom: 'SVT', coefficient: 3 },
  { nom: 'Histoire-Géo', coefficient: 2 },
  { nom: 'Anglais', coefficient: 2 },
  { nom: 'EPS', coefficient: 1 },
  { nom: 'Informatique', coefficient: 1 }
]

export const listeEncaissements: Encaissement[] = [
  { id: 1, date: '2025-09-02', eleve: 'Aïcha BOUKINDA', matricule: 'CSNDF-2025-0001', libelle: 'Frais d\'inscription 2025-2026', mode: 'Espèces', reference: 'RES-0001', montant: 150000, statut: 'Payé' },
  { id: 2, date: '2025-09-05', eleve: 'Steeve MOUKAGNI', matricule: 'CSNDF-2025-0002', libelle: 'Tranche 1 — Scolarité 6e', mode: 'Mobile Money (Airtel)', reference: 'MM-88231', montant: 200000, statut: 'Payé' },
  { id: 3, date: '2025-09-08', eleve: 'Prisca OBAME', matricule: 'CSNDF-2025-0003', libelle: 'Frais de cantine T1', mode: 'Virement', reference: 'VIR-45512', montant: 90000, statut: 'Payé' },
  { id: 4, date: '2025-09-10', eleve: 'Patrick NDONG', matricule: 'CSNDF-2025-0004', libelle: 'Frais d\'inscription 2025-2026', mode: 'Espèces', reference: 'RES-0002', montant: 100000, statut: 'Partiel' },
  { id: 5, date: '2025-09-12', eleve: 'Brice AYI', matricule: 'CSNDF-2025-0006', libelle: 'Tranche 1 — Scolarité 2nde', mode: 'Espèces', reference: 'RES-0003', montant: 250000, statut: 'Payé' },
  { id: 6, date: '2025-09-15', eleve: 'Nathalie ESSONO', matricule: 'CSNDF-2025-0007', libelle: 'Tranche 1 — Scolarité 1ère', mode: 'Mobile Money (Moov)', reference: 'MM-90410', montant: 0, statut: 'En attente' }
]

export const listeDepenses: Depense[] = [
  { id: 1, date: '2025-09-03', nature: 'Fourniture', libelle: 'Rames de papier + imprimante 03', fournisseur: 'Papeterie de la Sablière', montant: 75000 },
  { id: 2, date: '2025-09-07', nature: 'Maintenance', libelle: 'Réparation climatiseur salle B21', fournisseur: 'Clim Gabon Services', montant: 120000 },
  { id: 3, date: '2025-09-11', nature: 'Facture', libelle: 'Facture électricité — Août', fournisseur: 'SEEG', montant: 184500 },
  { id: 4, date: '2025-09-18', nature: 'Achat', libelle: 'Kits scolaires (cahiers, stylos)', fournisseur: 'Livres & Fournitures SA', montant: 210000 }
]

export const listePaie: PaieLigne[] = [
  { id: 1, enseignant: 'Sylvie BEKA', base: 350000, primes: 35000, avances: 0, retenues: 27500, net: 357500 },
  { id: 2, enseignant: 'Thierry NZIENGUI', base: 320000, primes: 25000, avances: 50000, retenues: 25000, net: 270000 },
  { id: 3, enseignant: 'Paulette MINTOSSA', base: 280000, primes: 0, avances: 0, retenues: 22000, net: 258000 },
  { id: 4, enseignant: 'Françoise KOMBILA', base: 310000, primes: 30000, avances: 0, retenues: 24000, net: 316000 },
  { id: 5, enseignant: 'Constant ABESSOLO', base: 250000, primes: 15000, avances: 25000, retenues: 19000, net: 221000 },
  { id: 6, enseignant: 'Bertrand AYOUME', base: 340000, primes: 40000, avances: 0, retenues: 27000, net: 353000 }
]

export const matriculesDeLaClasse: string[] = [
  'CSNDF-2025-0001',
  'CSNDF-2025-0002'
]

export const notesSaisieMock: NoteEleve[] = [
  { nom: 'BOUKINDA', prenom: 'Aïcha', notes: {} },
  { nom: 'MOUKAGNI', prenom: 'Steeve', notes: {} }
]

export const dossierBulletin = {
  eleve: 'Aïcha BOUKINDA',
  matricule: 'CSNDF-2025-0001',
  classe: '6e A',
  annee: '2025-2026',
  trimestre: 'Premier trimestre',
  moyenneGenerale: 14.25,
  rang: 2,
  effectif: 22,
  conseil: 'Admis',
  mention: 'Bien',
  matieres: [
    { matiere: 'Maths', coefficient: 4, note1: 14, note2: 15, moyenne: 14.5, appreciation: 'Bon travail, encouragements.' },
    { matiere: 'Français', coefficient: 4, note1: 12, note2: 13, moyenne: 12.5, appreciation: 'Satisfaisant.' },
    { matiere: 'Physique-Chimie', coefficient: 3, note1: 15, note2: 14, moyenne: 14.5, appreciation: 'Très bien, continue.' },
    { matiere: 'SVT', coefficient: 3, note1: 16, note2: 15, moyenne: 15.5, appreciation: 'Excellent.' },
    { matiere: 'Histoire-Géo', coefficient: 2, note1: 13, note2: 12, moyenne: 12.5, appreciation: 'Peut mieux faire en Histoire.' },
    { matiere: 'Anglais', coefficient: 2, note1: 11, note2: 12, moyenne: 11.5, appreciation: 'À approfondir.' },
    { matiere: 'EPS', coefficient: 1, note1: 14, note2: 13, moyenne: 13.5, appreciation: 'Participation active.' },
    { matiere: 'Informatique', coefficient: 1, note1: 15, note2: 16, moyenne: 15.5, appreciation: 'Très bon.' }
  ],
  professeurPrincipal: 'Mme Sylvie BEKA',
  directeur: 'M. Félix ONDO'
}
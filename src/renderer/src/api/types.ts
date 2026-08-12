/**
 * Types du contrat avec l'API Laravel (`https://api.agascom.com/api/v1`).
 *
 * Deux familles :
 *  - modèles « Api » : miroir exact des payloads backend (snake_case, resources) ;
 *  - modèles « Affichage » : camelCase, utilisés par les pages.
 * Les mappeurs convertissent entre les deux.
 */

// ---------------------------------------------------------------------------
// Données de référence
// ---------------------------------------------------------------------------

export interface NiveauApi {
  id: number
  libelle: string
  ordre: number
  cycle_id?: number | null
}

export interface CycleApi {
  id: number
  libelle: string
  ordre: number
  niveaux: NiveauApi[]
}

export interface MatiereApi {
  id: number
  libelle: string
  abreviation?: string | null
  coefficient_par_defaut?: number | null
}

export interface ClasseApi {
  id: number
  libelle?: string
  section?: string | null
  niveau?: Pick<NiveauApi, 'id' | 'libelle'> | null
  effectif?: number
}

export interface FraisApi {
  id: number
  libelle: string
  montant: number
  periodicite: string
  cycle?: string | null
  classe?: string | null
  actif: boolean
}

export interface EcoleApi {
  id: number
  nom: string
  sigle?: string | null
  adresse?: string | null
  telephone?: string | null
  email?: string | null
  statut?: string | null
}

// ---------------------------------------------------------------------------
// Élèves / parents / enseignants
// ---------------------------------------------------------------------------

export interface ParentApi {
  nom: string
  prenom: string
  telephone?: string | null
  email?: string | null
  profession?: string | null
  est_tuteur?: boolean
}

export interface EleveApi {
  id: number
  matricule?: string | null
  nom: string
  prenom: string
  nom_complet?: string
  sexe: 'M' | 'F'
  date_naissance?: string | null
  commune_naissance?: string | null
  nationalite?: string | null
  adresse?: string | null
  statut?: string | null
  classe_actuelle?: { id: number; libelle: string } | null
  parent?: ParentApi | null
  created_at?: string | null
}

export interface EnseignantApi {
  id: number
  nom: string
  prenom: string
  nom_complet?: string
  telephone?: string | null
  email?: string | null
  diplome?: string | null
  specialite?: string | null
  statut?: string | null
  matieres?: { matiere?: string | null; classe?: string | null; coefficient?: number | null }[]
}

// ---------------------------------------------------------------------------
// Notes & évaluations
// ---------------------------------------------------------------------------

export interface EvaluationApi {
  id: number
  type: string
  libelle: string
  date_evaluation?: string | null
  note_sur: number
  publiee: boolean
  classe?: string | null
  matiere?: MatiereApi | null
  trimestre?: string | null
  notes_count?: number | null
}

export interface EleveSaisie {
  eleve_id: number
  nom: string
  matricule?: string | null
  note?: number | null
  appreciation?: string | null
}

export interface DetailEvaluationApi {
  evaluation: EvaluationApi
  eleves: EleveSaisie[]
}

// ---------------------------------------------------------------------------
// Trimestres / années / bulletins
// ---------------------------------------------------------------------------

export interface TrimestreApi {
  id: number
  annee_academique_id?: number
  numero: number
  libelle: string
  date_debut?: string | null
  date_fin?: string | null
  cloture: boolean
}

export interface AnneeAcademiqueApi {
  id: number
  libelle: string
  date_debut?: string | null
  date_fin?: string | null
  trimestre_en_cours?: number | null
  cloturee: boolean
  archivee: boolean
  trimestres?: TrimestreApi[]
}

export interface BulletinApi {
  id: number
  eleve?: { id: number; nom: string; matricule?: string } | null
  classe?: string | null
  trimestre?: string | null
  moyenne_generale?: number | null
  rang?: number | null
  mention?: string | null
  appreciation?: string | null
  statut?: string | null
}

// ---------------------------------------------------------------------------
// Finances
// ---------------------------------------------------------------------------

export interface EncaissementApi {
  id: number
  eleve?: { id: number; nom: string; matricule?: string } | null
  frais?: string | null
  montant: number
  mode: string
  reference?: string | null
  statut: string
  date_encaissement?: string | null
  numero_recu?: string | null
  notes?: string | null
}

export interface ResteApayerApi {
  eleve_id: number
  eleve: string
  matricule?: string
  impayes: { frais: string; reste: number }[]
  total_impaye: number
}

export interface JournalCaisseApi {
  recettes: number
  depenses: number
  solde: number
}

export interface SituationFinanciereApi {
  journal: JournalCaisseApi
  paie: { paye: number; en_attente: number }
  stock: { produits: number; valeur_stock: number }
}

export interface DepenseApi {
  id: number
  nature?: string | null
  libelle: string
  fournisseur?: string | null
  montant: number
  date_depense?: string | null
  notes?: string | null
}

// ---------------------------------------------------------------------------
// Répertoire global (EleveController::repertoire)
// ---------------------------------------------------------------------------

export interface RepertoireApi {
  effectifs: number
  classes: (Pick<ClasseApi, 'id' | 'libelle' | 'section' | 'niveau'> & { effectif?: number })[]
  enseignants: number
  frais: { id: number; libelle: string; montant: number }[]
}

// ---------------------------------------------------------------------------
// Divers
// ---------------------------------------------------------------------------

export interface MaterielApi {
  id: number
  categorie: string
  libelle: string
  reference?: string | null
  etat?: string | null
  valeur?: number | null
  emplacement?: string | null
  date_acquisition?: string | null
  duree_amortissement_mois?: number | null
  notes?: string | null
}

export interface UtilisateurApi {
  id: number
  name: string
  email: string
  school_id: number | null
  ecole?: EcoleApi | null
  roles: string[]
  permissions: string[]
}

export interface AbsenceApi {
  id: number
  eleve?: string | null
  enseignant?: string | null
  classe?: string | null
  date_absence?: string | null
  motif?: string | null
  justifiee?: boolean
  notes?: string | null
}

export interface CreneauEdtApi {
  id: number
  jour: string
  heure_debut: string
  heure_fin: string
  classe?: { id: number; libelle: string } | null
  matiere?: MatiereApi | null
  enseignant?: { id: number; nom: string; prenom: string } | null
  salle?: { id: number; libelle: string } | null
}

// ---------------------------------------------------------------------------
// Libellés de statuts (backend snake_case → affichage)
// ---------------------------------------------------------------------------

export const LIBELLES_STATUT: Record<string, string> = {
  inscrit: 'Inscrit',
  reinscrit: 'Réinscrit',
  transfere: 'Transféré',
  radie: 'Radié',
  diplome: 'Diplômé',
  paye: 'Payé',
  partiel: 'Partiel',
  en_attente: 'En attente',
  titulaire: 'Titulaire',
  vacataire: 'Vacataire',
  actif: 'Actif',
  inactif: 'Inactif',
  publie: 'Publié',
  brouillon: 'Brouillon',
  interrogation: 'Interrogation',
  devoir: 'Devoir',
  composition: 'Composition',
  examen: 'Examen',
  especes: 'Espèces',
  mobile_money: 'Mobile Money',
  virement: 'Virement',
  cheque: 'Chèque'
}

export function libelleStatut(statut: string | null | undefined): string {
  if (!statut) return '—'
  return LIBELLES_STATUT[statut] ?? statut
}

// ---------------------------------------------------------------------------
// Modèles & mappeurs d'affichage (camelCase)
// ---------------------------------------------------------------------------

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
  statut: string
  tuteur: string
  telephoneTuteur: string
}

export function eleveDepuisApi(e: EleveApi): Eleve {
  return {
    id: e.id,
    matricule: e.matricule ?? '',
    nom: e.nom,
    prenom: e.prenom,
    sexe: e.sexe,
    dateNaissance: e.date_naissance ?? '',
    communeNaissance: e.commune_naissance ?? '',
    nationalite: e.nationalite ?? '',
    classe: e.classe_actuelle?.libelle ?? '',
    statut: libelleStatut(e.statut),
    tuteur: e.parent ? `${e.parent.nom} ${e.parent.prenom}`.trim() : '',
    telephoneTuteur: e.parent?.telephone ?? ''
  }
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
  statut: string
}

export function encaissementDepuisApi(e: EncaissementApi): Encaissement {
  return {
    id: e.id,
    date: e.date_encaissement ?? '',
    eleve: e.eleve?.nom ?? '',
    matricule: e.eleve?.matricule ?? '',
    libelle: e.frais ?? '',
    mode: libelleStatut(e.mode),
    reference: e.reference ?? e.numero_recu ?? '',
    montant: e.montant,
    statut: libelleStatut(e.statut)
  }
}

export interface Depense {
  id: number
  date: string
  nature: string
  libelle: string
  fournisseur: string
  montant: number
}

export function depenseDepuisApi(d: DepenseApi): Depense {
  return {
    id: d.id,
    date: d.date_depense ?? '',
    nature: d.nature ? libelleStatut(d.nature) : '',
    libelle: d.libelle,
    fournisseur: d.fournisseur ?? '',
    montant: d.montant
  }
}

export interface AffectationEnseignant {
  matiere: string
  classe: string
}

export interface Enseignant {
  id: number
  nom: string
  prenom: string
  telephone: string
  email: string
  specialite: string
  diplome: string
  statut: string
  affectations: string[]
}

export function enseignantDepuisApi(e: EnseignantApi): Enseignant {
  return {
    id: e.id,
    nom: e.nom,
    prenom: e.prenom,
    telephone: e.telephone ?? '',
    email: e.email ?? '',
    specialite: e.specialite ?? '',
    diplome: e.diplome ?? '',
    statut: libelleStatut(e.statut),
    affectations: (e.matieres ?? [])
      .filter((m) => m.matiere)
      .map((m) => `${m.matiere}${m.classe ? ` — ${m.classe}` : ''}`)
  }
}

export interface Classe {
  id: number
  libelle: string
  section: string
  niveau: string
  effectif: number
}

export function classeDepuisApi(c: ClasseApi): Classe {
  return {
    id: c.id,
    libelle: c.libelle ?? '',
    section: c.section ?? '',
    niveau: typeof c.niveau === 'object' && c.niveau ? c.niveau.libelle : '',
    effectif: c.effectif ?? 0
  }
}

export interface Matiere {
  id: number
  nom: string
  abreviation: string
  coefficient: number
}

export function matiereDepuisApi(m: MatiereApi): Matiere {
  return {
    id: m.id,
    nom: m.libelle,
    abreviation: m.abreviation ?? '',
    coefficient: m.coefficient_par_defaut ?? 1
  }
}

export interface NoteEleve {
  id: number
  nom: string
  prenom: string
  notes: Record<string, number | null>
}
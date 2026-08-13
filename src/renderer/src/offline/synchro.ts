/**
 * Moteur de synchronisation « Mise en ligne ».
 *
 * Rejoue les opérations en attente (file SQLite) vers l'API en ligne, dans
 * l'ordre chronologique. Pour chaque opération réussie :
 *  - l'identifiant serveur renvoyé est mappé sur la ligne locale ;
 *  - la ligne locale passe _synchro=1 ;
 *  - la file devient vide.
 *
 * Conflits « dernière date gagne » : si le serveur répond avec un updated_at
 * plus récent que la modification locale, on aligne la ligne locale sur
 * l'état serveur (le serveur gagne). Sinon la modification locale est
 * conservée (_synchro=1).
 */

import type { OperationLocale } from '../global'
import { requeteHttpBrute, type Enveloppe, type OptionsRequete } from '../api/http'
import { client } from '../api/client'
import { listeDe } from '../api/hooks'
import {
  marquerSynchronise,
  supprimerOperation,
  incrementerTentative,
  setOperationIdServeur,
  alignerSurServeur,
  tirerDepuisServeur,
  operationsEnAttente,
  type TableLocale
} from './base'

export interface ResultatSynchronisation {
  synchronisees: number
  echouees: number
  reste: number
}

/** Type d'opération -> table locale + mode. */
const TYPES_TABLES: Record<string, TableLocale> = {
  eleves: 'eleves',
  encaissements: 'encaissements',
  depenses: 'depenses',
  evaluations: 'evaluations',
  evaluation_notes: 'evaluation_notes',
  classes: 'classes',
  enseignants: 'enseignants',
  frais: 'frais',
  absences: 'absences',
  materiel: 'materiel',
  emplois_du_temps: 'emplois_du_temps',
  utilisateurs: 'utilisateurs'
}

export function tablePourType(operation: { type: string; table?: string }): TableLocale {
  return TYPES_TABLES[operation.type] ?? (operation.table as TableLocale) ?? 'eleves'
}

function corpsDe(operation: OperationLocale): unknown {
  if (!operation.corps) return undefined
  try {
    return JSON.parse(operation.corps)
  } catch {
    return undefined
  }
}

/**
 * Extrait l'id serveur créé depuis une réponse API (« data.id » ou « id »).
 */
function idServeurDe(data: unknown): number | undefined {
  if (data && typeof data === 'object') {
    const d = data as { id?: unknown }
    return typeof d.id === 'number' ? d.id : undefined
  }
  return undefined
}

function dateMajDe(data: unknown): string | undefined {
  if (data && typeof data === 'object') {
    const d = data as { updated_at?: unknown; date_encaissement?: unknown }
    const v = d.updated_at ?? d.date_encaissement
    return typeof v === 'string' && v ? v : undefined
  }
  return undefined
}

/**
 * Rejoue une opération. `jouerEcriture` est injecter pour permettre aux tests
 * de fournir un faux client (retourne false si hors-ligne).
 */
export async function synchroniser(
  jouerEcriture: (operation: OperationLocale) => Promise<boolean> = jouerEcritureReelle
): Promise<ResultatSynchronisation> {
  const operations = await operationsEnAttente()
  let synchronisees = 0
  let echouees = 0

  for (const operation of operations) {
    const succes = await jouerEcriture(operation)
    if (succes) {
      await supprimerOperation(operation.id)
      synchronisees++
    } else {
      await incrementerTentative(operation.id)
      echouees++
    }
  }

  const reste = await operationsEnAttente()
  return { synchronisees, echouees, reste: reste.length }
}

/**
 * Rejoueur réel : envoie l'opération à l'API et réconcilie la ligne locale.
 */
async function jouerEcritureReelle(operation: OperationLocale): Promise<boolean> {
  const methodes = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const
  const methode = (operation.methode.toUpperCase() as (typeof methodes)[number]) || 'POST'
  const options: OptionsRequete = { methode, corps: corpsDe(operation) }

  const reponse = await requeteHttpBrute<Enveloppe<unknown>>(operation.chemin, options)
  if (!reponse.ok) return false

  // 1. Identifier l'id serveur créé/mis à jour.
  let idServeur = idServeurDe(reponse.donnees)
  if (idServeur === undefined && reponse.donnees && typeof reponse.donnees === 'object') {
    idServeur = idServeurDe((reponse.donnees as { data?: unknown }).data)
  }
  if (idServeur !== undefined) {
    await setOperationIdServeur(operation.id, idServeur)
  }

  const table = tablePourType(operation)

  // 2. Réconcilier la ligne locale.
  if (operation.type === 'eleves' || operation.type === 'encaissements' || operation.type === 'depenses' || operation.type === 'evaluations' || operation.type === 'frais' || operation.type === 'materiel' || operation.type === 'absences' || operation.type === 'emplois_du_temps' || operation.type === 'classes' || operation.type === 'enseignants' || operation.type === 'evaluation_notes' || operation.type === 'utilisateurs') {
    if (operation.id_local != null) {
      // Conflit « dernière date gagne » : si le serveur a été modifié après
      // nous, on aligne la ligne locale sur l'état serveur.
      const reponseDonnees =
        reponse.donnees && typeof reponse.donnees === 'object'
          ? ((reponse.donnees as { data?: Record<string, unknown> }).data ?? (reponse.donnees as Record<string, unknown>))
          : undefined
      const dateMajServeur = dateMajDe(reponse.donnees)
      const ligneLocale = await lireLigneLocale(table, operation.id_local)
      const dateMajLocale = ligneLocale?._modifie_le
      if (dateMajServeur && dateMajLocale && dateMajServeur > dateMajLocale) {
        await alignerSurServeur(table, operation.id_local, (reponseDonnees as Record<string, unknown>) ?? {})
      } else {
        await marquerSynchronise(table, operation.id_local, idServeur ?? null)
      }
    }
  } else if (operation.id_local != null) {
    await marquerSynchronise(table, operation.id_local, idServeur ?? null)
  }

  return true
}

async function lireLigneLocale(
  table: TableLocale,
  idLocal: number
): Promise<Record<string, unknown> & { _modifie_le?: string } | null> {
  const reponse = await window.api.base.lire(table, idLocal)
  if (!reponse.ok) return null
  const d = reponse.donnees as (Record<string, unknown> & { _modifie_le?: string }) | undefined
  return d ?? null
}

// ---------------------------------------------------------------------------
// Pull : rapatrie l'état du serveur vers la base locale (miroir MySQL ↔ SQLite)
// ---------------------------------------------------------------------------

export interface ResultatPull {
  tables: Record<string, number>
  total: number
}

function nulOuLigne<L extends { id?: unknown }>(brut: unknown, mapper: (l: L) => Record<string, unknown>): Record<string, unknown>[] {
  return listeDe<L>(brut).map(mapper)
}function mapperClasse(c: { id?: unknown; libelle?: unknown; section?: unknown; niveau?: { id?: unknown; libelle?: unknown } | null }): Record<string, unknown> {
  return {
    libelle: c.libelle ?? '',
    section: c.section ?? null,
    niveau_id: c.niveau?.id ?? null,
    niveau_libelle: c.niveau?.libelle ?? null,
    effectif: 0
  }
}

function mapperEleve(e: Record<string, unknown>): Record<string, unknown> {
  const classeActuelle = e.classe_actuelle as { id?: number; libelle?: string } | null | undefined
  const parent = e.parent as Record<string, unknown> | null | undefined
  return {
    matricule: e.matricule ?? null,
    nom: e.nom ?? '',
    prenom: e.prenom ?? '',
    sexe: e.sexe ?? null,
    date_naissance: e.date_naissance ?? null,
    commune_naissance: e.commune_naissance ?? null,
    nationalite: e.nationalite ?? null,
    adresse: e.adresse ?? null,
    statut: e.statut ?? null,
    classe_id: classeActuelle?.id ?? null,
    classe_libelle: classeActuelle?.libelle ?? null,
    parent_nom: parent?.nom ?? null,
    parent_prenom: parent?.prenom ?? null,
    parent_telephone: parent?.telephone ?? null,
    parent_email: parent?.email ?? null,
    parent_profession: parent?.profession ?? null,
    created_at: e.created_at ?? null,
    updated_at: e.updated_at ?? null
  }
}

function mapperEnseignant(e: Record<string, unknown>): Record<string, unknown> {
  return {
    nom: e.nom ?? '',
    prenom: e.prenom ?? '',
    telephone: e.telephone ?? null,
    email: e.email ?? null,
    diplome: e.diplome ?? null,
    specialite: e.specialite ?? null,
    statut: e.statut ?? null,
    created_at: e.created_at ?? null,
    updated_at: e.updated_at ?? null
  }
}

function mapperEncaissement(e: Record<string, unknown>): Record<string, unknown> {
  const eleve = e.eleve as { id?: number; nom?: string; matricule?: string } | null | undefined
  return {
    eleve_id: eleve?.id ?? null,
    eleve_nom: eleve?.nom ?? null,
    eleve_matricule: eleve?.matricule ?? null,
    frais: e.frais ?? null,
    montant: e.montant ?? 0,
    mode: e.mode ?? null,
    reference: e.reference ?? null,
    statut: e.statut ?? null,
    date_encaissement: e.date_encaissement ?? null,
    numero_recu: e.numero_recu ?? null,
    note: e.notes ?? null,
    created_at: e.created_at ?? null,
    updated_at: e.updated_at ?? null
  }
}

function mapperFrais(f: Record<string, unknown>): Record<string, unknown> {
  return {
    libelle: f.libelle ?? '',
    montant: f.montant ?? 0,
    periodicite: f.periodicite ?? null,
    cycle: f.cycle ?? null,
    classe: f.classe ?? null,
    actif: f.actif ? 1 : 0,
    created_at: f.created_at ?? null,
    updated_at: f.updated_at ?? null
  }
}

function mapperMateriel(m: Record<string, unknown>): Record<string, unknown> {
  return {
    categorie: m.categorie ?? null,
    libelle: m.libelle ?? '',
    reference: m.reference ?? null,
    etat: m.etat ?? null,
    valeur: m.valeur ?? null,
    emplacement: m.emplacement ?? null,
    date_acquisition: m.date_acquisition ?? null,
    duree_amortissement_mois: m.duree_amortissement_mois ?? null,
    note: m.notes ?? null,
    created_at: m.created_at ?? null,
    updated_at: m.updated_at ?? null
  }
}

function mapperAbsence(a: Record<string, unknown>): Record<string, unknown> {
  return {
    eleve_nom: a.eleve ?? null,
    enseignant_nom: a.enseignant ?? null,
    classe_libelle: a.classe ?? null,
    date_absence: a.date_absence ?? null,
    motif: a.motif ?? null,
    justifiee: a.justifiee ? 1 : 0,
    note: a.notes ?? null,
    created_at: a.created_at ?? null,
    updated_at: a.updated_at ?? null
  }
}

function mapperEmploiDuTemps(c: Record<string, unknown>): Record<string, unknown> {
  const classe = c.classe as { libelle?: string } | null | undefined
  const matiere = c.matiere as { libelle?: string } | null | undefined
  const enseignant = c.enseignant as { nom?: string; prenom?: string } | null | undefined
  const salle = c.salle as { libelle?: string } | null | undefined
  return {
    jour: c.jour ?? null,
    heure_debut: c.heure_debut ?? null,
    heure_fin: c.heure_fin ?? null,
    classe_libelle: classe?.libelle ?? null,
    matiere_libelle: matiere?.libelle ?? null,
    enseignant_nom: enseignant ? `${enseignant.prenom ?? ''} ${enseignant.nom ?? ''}`.trim() : null,
    salle_libelle: salle?.libelle ?? null,
    created_at: c.created_at ?? null,
    updated_at: c.updated_at ?? null
  }
}

function mapperEvaluation(ev: Record<string, unknown>): Record<string, unknown> {
  const matiere = ev.matiere as { id?: number; libelle?: string } | null | undefined
  return {
    type: ev.type ?? null,
    libelle: ev.libelle ?? '',
    note_sur: ev.note_sur ?? 0,
    publiee: ev.publiee ? 1 : 0,
    classe_libelle: ev.classe ?? null,
    matiere_libelle: matiere?.libelle ?? null,
    matiere_id: matiere?.id ?? null,
    trimestre: ev.trimestre ?? null,
    date_evaluation: ev.date_evaluation ?? null,
    created_at: ev.created_at ?? null,
    updated_at: ev.updated_at ?? null
  }
}

function mapperUtilisateur(u: Record<string, unknown>): Record<string, unknown> {
  return {
    name: u.name ?? '',
    email: u.email ?? '',
    roles: Array.isArray(u.roles) ? (u.roles as unknown[]).join(', ') : null,
    active: u.active ? 1 : 0,
    created_at: u.created_at ?? null,
    updated_at: u.updated_at ?? null
  }
}

/**
 * Rapatrie les données du serveur (GET) dans la base locale : chaque liste
 * est écrite dans sa table (miroir marqué `_synchro=1`) et le cache de
 * lecture est rafraîchi (via le client GET). Silencieux hors-ligne.
 */
export async function tirerDonneesServeur(): Promise<ResultatPull> {
  const total: ResultatPull = { tables: {}, total: 0 }
  if (typeof window === 'undefined' || !window.api?.base?.tirerDepuisServeur) return total

  async function tirer(
    table: TableLocale,
    chemin: string,
    mapper: (l: Record<string, unknown>) => Record<string, unknown>
  ): Promise<number> {
    const reponse = await client.get<unknown>(chemin)
    if (!reponse.ok || reponse.donnees === undefined) return 0
    const lignes = listeDe<Record<string, unknown>>(reponse.donnees).map(mapper)
    if (lignes.length === 0) return 0
    const ok = await tirerDepuisServeur(table, lignes)
    if (ok) {
      total.tables[table] = (total.tables[table] ?? 0) + lignes.length
      total.total += lignes.length
    }
    return lignes.length
  }

  // Classes : niveau/section depuis le répertoire, effectifs depuis /classes.
  const repertoire = await client.get<{ classes?: unknown }>('repertoire')
  let lignesClasses: Record<string, unknown>[] = []
  if (repertoire.ok && repertoire.donnees?.classes !== undefined) {
    lignesClasses = nulOuLigne<{ id?: unknown; libelle?: unknown; section?: unknown; niveau?: { id?: unknown; libelle?: unknown } | null }>(
      repertoire.donnees.classes,
      mapperClasse
    )
  }
  const effectifs = await client.get<unknown>('classes?avec_effectif=1')
  if (effectifs.ok && effectifs.donnees !== undefined) {
    const parId = new Map<string, number>()
    for (const c of listeDe<{ id?: unknown; effectif?: unknown }>(effectifs.donnees)) {
      if (c.id !== undefined) parId.set(String(c.id), Number(c.effectif ?? 0))
    }
    for (const ligne of lignesClasses) {
      const eff = parId.get(String(ligne.id))
      if (eff !== undefined) ligne.effectif = eff
    }
  }
  if (lignesClasses.length > 0) {
    const ok = await tirerDepuisServeur('classes', lignesClasses)
    if (ok) {
      total.tables['classes'] = (total.tables['classes'] ?? 0) + lignesClasses.length
      total.total += lignesClasses.length
    }
  }

  await tirer('eleves', 'eleves?per_page=500', mapperEleve)
  await tirer('enseignants', 'enseignants', mapperEnseignant)
  await tirer('frais', 'frais', mapperFrais)
  await tirer('encaissements', 'encaissements?per_page=500', mapperEncaissement)
  await tirer('evaluations', 'evaluations?per_page=500', mapperEvaluation)
  await tirer('absences', 'absences', mapperAbsence)
  await tirer('materiel', 'materiel', mapperMateriel)
  await tirer('emplois_du_temps', 'emplois-du-temps', mapperEmploiDuTemps)
  await tirer('utilisateurs', 'utilisateurs', mapperUtilisateur)

  return total
}

/**
 * Synchronisation complète : pousse les opérations en attente puis rapatrie
 * l'état serveur dans la base locale.
 */
export async function synchroniserComplet(
  jouerEcriture: (operation: OperationLocale) => Promise<boolean> = jouerEcritureReelle
): Promise<{ pousse: ResultatSynchronisation; tiré: ResultatPull }> {
  const pousse = await synchroniser(jouerEcriture)
  let tiré: ResultatPull = { tables: {}, total: 0 }
  try {
    tiré = await tirerDonneesServeur()
  } catch {
    /* le pull est un confort : on l'ignore en cas d'échec */
  }
  return { pousse, tiré }
}
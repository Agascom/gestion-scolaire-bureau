/**
 * Base de données locale SQLite (sql.js/WASM).
 *
 * Persiste un fichier .db dans le dossier utilisateur de l'app. Le schéma
 * reflète grossièrement les tables de la base MySQL en ligne, avec des
 * colonnes de suivi de synchronisation :
 *
 *   _modifie_le  : timestamp UTC ISO de la dernière modification locale.
 *   _synchro     : 0 = doit être envoyé en ligne, 1 = à jour.
 *   _supprime    : 1 = éliminé localement (doit être supprimé en ligne).
 *   _id_serveur  : identifiant côté API (nullable tant que pas envoyé).
 *
 * Toutes les opérations sont exécutées en mémoire (WASM) puis le fichier
 * .db est réécrit sur disque à chaque mutation.
 */

import { app } from 'electron'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js'

let SQL: SqlJsStatic | null = null
let db: Database | null = null
let cheminDb = ''
let cheminSqlWasm = ''
let initialisation: Promise<void> | null = null

export interface LigneLocale {
  id: number
  _id_serveur: number | null
  _modifie_le: string
  _synchro: number
  _supprime: number
  [champ: string]: unknown
}

const TENTATIVES_MAX = 8

/** Tables dont le bureau accepte le CRUD local / la synchronisation. */
const TABLES_VALIDES = [
  'eleves',
  'encaissements',
  'depenses',
  'evaluations',
  'evaluation_notes',
  'classes',
  'enseignants',
  'frais',
  'absences',
  'materiel',
  'emplois_du_temps',
  'utilisateurs'
]

function tableEstValide(table: unknown): table is string {
  return typeof table === 'string' && TABLES_VALIDES.includes(table)
}

/**
 * Chemins des éléments nécessaires à sql.js selon l'environnement.
 * En développement Node résout via require.resolve ; en package Electron,
 * le WASM est câblé depuis le dossier de l'app.
 */
function resoudreSqlWasm(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const initModule = require.resolve('sql.js/dist/sql-wasm.js')
    const dossier = initModule.replace(/\\[^\\/]*$/, '')
    const candidat = join(dossier, 'sql-wasm.wasm')
    if (existsSync(candidat)) return candidat
  } catch {
    /* ignore, on retombera sur le chemin package */
  }
  return join(app.getAppPath(), 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm')
}

export async function initialiserBase(): Promise<void> {
  if (initialisation) return initialisation
  initialisation = (async () => {
    cheminDb = join(app.getPath('userData'), 'gestion-scolaire.db')
    cheminSqlWasm = resoudreSqlWasm()

    SQL = await initSqlJs({ locateFile: (fichier) => (fichier === 'sql-wasm.wasm' ? cheminSqlWasm : join('node_modules', 'sql.js', 'dist', fichier)) })

    const bytes = existsSync(cheminDb) ? readFileSync(cheminDb) : null
    db = bytes ? new SQL.Database(bytes) : new SQL.Database()
    db.run('PRAGMA foreign_keys = ON;')

    creerSchema()
    migrer()
    persister()
  })()
  return initialisation
}

function creerSchema(): void {
  if (!db) return
  db.run(`
    CREATE TABLE IF NOT EXISTS meta (
      cle TEXT PRIMARY KEY,
      valeur TEXT
    );

    CREATE TABLE IF NOT EXISTS eleves (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      _id_serveur INTEGER UNIQUE,
      _modifie_le TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      _synchro INTEGER NOT NULL DEFAULT 0,
      _supprime INTEGER NOT NULL DEFAULT 0,
      matricule TEXT,
      nom TEXT,
      prenom TEXT,
      sexe TEXT,
      date_naissance TEXT,
      commune_naissance TEXT,
      nationalite TEXT,
      adresse TEXT,
      statut TEXT,
      classe_id INTEGER,
      classe_libelle TEXT,
      parent_nom TEXT,
      parent_prenom TEXT,
      parent_telephone TEXT,
      parent_email TEXT,
      parent_profession TEXT,
      user_id INTEGER,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS encaissements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      _id_serveur INTEGER UNIQUE,
      _modifie_le TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      _synchro INTEGER NOT NULL DEFAULT 0,
      _supprime INTEGER NOT NULL DEFAULT 0,
      eleve_id INTEGER,
      eleve_nom TEXT,
      eleve_matricule TEXT,
      frais TEXT,
      montant REAL,
      mode TEXT,
      reference TEXT,
      statut TEXT,
      date_encaissement TEXT,
      numero_recu TEXT,
      note TEXT,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS depenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      _id_serveur INTEGER UNIQUE,
      _modifie_le TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      _synchro INTEGER NOT NULL DEFAULT 0,
      _supprime INTEGER NOT NULL DEFAULT 0,
      nature TEXT,
      libelle TEXT,
      fournisseur TEXT,
      montant REAL,
      date_depense TEXT,
      note TEXT,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS evaluations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      _id_serveur INTEGER UNIQUE,
      _modifie_le TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      _synchro INTEGER NOT NULL DEFAULT 0,
      _supprime INTEGER NOT NULL DEFAULT 0,
      type TEXT,
      libelle TEXT,
      note_sur REAL,
      publiee INTEGER DEFAULT 0,
      classe_libelle TEXT,
      matiere_libelle TEXT,
      matiere_id INTEGER,
      trimestre TEXT,
      date_evaluation TEXT,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS evaluation_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      _id_serveur INTEGER UNIQUE,
      _modifie_le TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      _synchro INTEGER NOT NULL DEFAULT 0,
      _supprime INTEGER NOT NULL DEFAULT 0,
      evaluation_id INTEGER,
      evaluation_id_serveur INTEGER,
      eleve_id INTEGER,
      eleve_nom TEXT,
      note REAL,
      appreciation TEXT,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      _id_serveur INTEGER UNIQUE,
      _modifie_le TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      _synchro INTEGER NOT NULL DEFAULT 0,
      _supprime INTEGER NOT NULL DEFAULT 0,
      libelle TEXT,
      section TEXT,
      niveau_id INTEGER,
      niveau_libelle TEXT,
      effectif INTEGER DEFAULT 0,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS enseignants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      _id_serveur INTEGER UNIQUE,
      _modifie_le TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      _synchro INTEGER NOT NULL DEFAULT 0,
      _supprime INTEGER NOT NULL DEFAULT 0,
      nom TEXT,
      prenom TEXT,
      telephone TEXT,
      email TEXT,
      diplome TEXT,
      specialite TEXT,
      statut TEXT,
      user_id INTEGER,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS frais (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      _id_serveur INTEGER UNIQUE,
      _modifie_le TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      _synchro INTEGER NOT NULL DEFAULT 0,
      _supprime INTEGER NOT NULL DEFAULT 0,
      libelle TEXT,
      montant REAL,
      periodicite TEXT,
      cycle TEXT,
      classe TEXT,
      actif INTEGER DEFAULT 1,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS absences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      _id_serveur INTEGER UNIQUE,
      _modifie_le TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      _synchro INTEGER NOT NULL DEFAULT 0,
      _supprime INTEGER NOT NULL DEFAULT 0,
      eleve_nom TEXT,
      enseignant_nom TEXT,
      classe_libelle TEXT,
      date_absence TEXT,
      motif TEXT,
      justifiee INTEGER DEFAULT 0,
      note TEXT,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS materiel (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      _id_serveur INTEGER UNIQUE,
      _modifie_le TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      _synchro INTEGER NOT NULL DEFAULT 0,
      _supprime INTEGER NOT NULL DEFAULT 0,
      categorie TEXT,
      libelle TEXT,
      reference TEXT,
      etat TEXT,
      valeur REAL,
      emplacement TEXT,
      date_acquisition TEXT,
      duree_amortissement_mois INTEGER,
      note TEXT,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS emplois_du_temps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      _id_serveur INTEGER UNIQUE,
      _modifie_le TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      _synchro INTEGER NOT NULL DEFAULT 0,
      _supprime INTEGER NOT NULL DEFAULT 0,
      jour TEXT,
      heure_debut TEXT,
      heure_fin TEXT,
      classe_libelle TEXT,
      matiere_libelle TEXT,
      enseignant_nom TEXT,
      salle_libelle TEXT,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS utilisateurs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      _id_serveur INTEGER UNIQUE,
      _modifie_le TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      _synchro INTEGER NOT NULL DEFAULT 0,
      _supprime INTEGER NOT NULL DEFAULT 0,
      name TEXT,
      email TEXT,
      roles TEXT,
      active INTEGER DEFAULT 1,
      created_at TEXT,
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS operations_file (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      table_cible TEXT NOT NULL,
      id_local INTEGER,
      chemin TEXT NOT NULL,
      methode TEXT NOT NULL,
      corps TEXT,
      id_serveur INTEGER,
      created_at TEXT NOT NULL,
      tentatives INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS cache_lecture (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      chemin TEXT NOT NULL UNIQUE,
      json TEXT NOT NULL,
      cree_le TEXT NOT NULL
    );
  `)
}

/**
 * Migrations simples (ajout de colonnes à la volée si le schéma évolue).
 */
function migrer(): void {
  if (!db) return
  const colonnes = new Set<string>()
  try {
    const res = db.exec('SELECT name FROM pragma_table_info("operations_file")')
    for (const rangee of res[0]?.values ?? []) colonnes.add(String(rangee[0]))
  } catch {
    /* table absente (jamais créée) : inutile de migrer */
    return
  }
  if (!colonnes.has('id_serveur')) {
    db.run('ALTER TABLE operations_file ADD COLUMN id_serveur INTEGER;')
  }
}

export interface DbVal {
  ok: boolean
  donnees?: unknown
  erreur?: string
}

// ---------------------------------------------------------------------------
// Utilitaires internes
// ---------------------------------------------------------------------------

function persister(): void {
  if (!db || !cheminDb) return
  const data = db.export()
  writeFileSync(cheminDb, Buffer.from(data))
}

function maintenant(): string {
  return new Date().toISOString()
}

function requeteTous<T>(sql: string, params: unknown[] = []): T[] {
  if (!db) return []
  const stmt = db.prepare(sql)
  try {
    stmt.bind(params)
    const lignes: T[] = []
    while (stmt.step()) lignes.push(stmt.getAsObject() as T)
    return lignes
  } finally {
    stmt.free()
  }
}

function requeteUne<T>(sql: string, params: unknown[] = []): T | undefined {
  return requeteTous<T>(sql, params)[0]
}

function executer(sql: string, params: unknown[] = []): void {
  if (!db) return
  db.run(sql, params)
  persister()
}

/** Colonnes « métier » (sans nos préfixes internes) d'une ligne. */
function colonnesMetier(ligne: Record<string, unknown>): Record<string, unknown> {
  const sortie: Record<string, unknown> = {}
  for (const [cle, val] of Object.entries(ligne)) {
    if (!cle.startsWith('_')) sortie[cle] = val
  }
  return sortie
}

/**
 * Filtre un `corps` venu du renderer : seules les colonnes réellement
 * présentes dans la table sont conservées (jamais `id` ni nos préfixes
 * internes). Empêche l'injection SQL via les noms de colonnes et l'écriture
 * de champs réservés.
 */
function corpsColonnesValides(table: string, corps: Record<string, unknown>): Record<string, unknown> {
  const colonnes = new Set(renseignerColonnes(table))
  const propres: Record<string, unknown> = {}
  for (const [cle, val] of Object.entries(corps)) {
    if (cle && !cle.startsWith('_') && cle !== 'id' && colonnes.has(cle)) propres[cle] = val
  }
  return propres
}

/** Construit une clause INSERT / UPDATE à partir des colonnes métier. */
function insererDans(table: string, ligne: Record<string, unknown>): number {
  if (!db || !tableEstValide(table)) return 0
  const lignePropre = corpsColonnesValides(table, ligne)
  const colonnes = Object.keys(lignePropre)
  if (colonnes.length === 0) return 0
  const marqueurs = colonnes.map(() => '?').join(', ')
  const noms = colonnes.join(', ')
  db.run(
    `INSERT INTO ${table} (_modifie_le, _synchro, _supprime, ${noms})
     VALUES (?, 0, 0, ${marqueurs})`,
    [maintenant(), ...colonnes.map((c) => lignePropre[c])]
  )
  persister()
  return Number(db.exec('SELECT last_insert_rowid() AS id')[0]?.values[0]?.[0] ?? 0)
}

function renseignerColonnes(table: string): string[] {
  if (!db) return []
  try {
    const res = db.exec(`SELECT name FROM pragma_table_info("${table}")`)
    return (res[0]?.values ?? []).map((r) => String(r[0]))
  } catch {
    return []
  }
}

function majIdServeur(table: string, idLocal: number, idServeur: number): void {
  executer(`UPDATE ${table} SET _id_serveur = ? WHERE id = ?`, [idServeur, idLocal])
}

// ---------------------------------------------------------------------------
// API publique (invoked depuis le renderer via IPC)
// ---------------------------------------------------------------------------

export const baseLocale = {
  /**
   * Indique si la base locale est prête et où se trouve le fichier.
   */
  statut(): { pret: boolean; fichier: string } {
    return { pret: !!db, fichier: cheminDb }
  },

  /**
   * Liste générique : renvoie toutes les lignes d'une table, en excluant
   * les lignes marquées « supprimées ».
   */
  lister(table: string): DbVal {
    if (!tableEstValide(table)) return { ok: false, erreur: `Table inconnue : ${table}` }
    const dispose = requeteTous<Record<string, unknown>>(
      `SELECT * FROM ${table} WHERE _supprime = 0 ORDER BY id DESC`
    )
    return { ok: true, donnees: dispose.map((l) => ({ id: l.id, ...colonnesMetier(l) })) }
  },

  /**
   * Ligne unique par son identifiant local.
   */
  lire(table: string, idLocal: number): DbVal {
    if (!tableEstValide(table)) return { ok: false, erreur: `Table inconnue : ${table}` }
    const ligne = requeteUne<Record<string, unknown>>(
      `SELECT * FROM ${table} WHERE id = ? AND _supprime = 0`,
      [idLocal]
    )
    if (!ligne) return { ok: false, erreur: `Ligne ${idLocal} introuvable dans ${table}` }
    return { ok: true, donnees: { id: ligne.id, ...colonnesMetier(ligne) } }
  },

  /**
   * Création locale d'une ligne. Renvoie { id, _id_serveur }.
   */
  creer(table: string, corps: Record<string, unknown>): DbVal {
    if (!tableEstValide(table)) return { ok: false, erreur: `Table inconnue : ${table}` }
    const idLocal = insererDans(table, corps)
    return { ok: true, donnees: { id: idLocal, _id_serveur: null, _synchro: 0 } }
  },

  /**
   * Mise à jour locale : fusionne corps dans la ligne existante, repasse
   * _synchro à 0 (à renvoyer en ligne).
   */
  mettreAJour(table: string, idLocal: number, corps: Record<string, unknown>): DbVal {
    if (!tableEstValide(table)) return { ok: false, erreur: `Table inconnue : ${table}` }
    const existante = requeteUne<Record<string, unknown>>(`SELECT * FROM ${table} WHERE id = ?`, [idLocal])
    if (!existante) return { ok: false, erreur: `Ligne ${idLocal} introuvable dans ${table}` }
    const dispose = Object.keys(corpsColonnesValides(table, corps))
    if (dispose.length === 0) return { ok: true, donnees: { id: idLocal } }
    const affectations = dispose.map((c) => `${c} = ?`).join(', ')
    db!.run(
      `UPDATE ${table} SET ${affectations}, _modifie_le = ?, _synchro = 0, _supprime = 0 WHERE id = ?`,
      [...dispose.map((c) => corps[c]), maintenant(), idLocal]
    )
    persister()
    return { ok: true, donnees: { id: idLocal, _synchro: 0 } }
  },

  /**
   * Suppression logique locale (pour rejouetion en ligne).
   */
  supprimer(table: string, idLocal: number): DbVal {
    if (!tableEstValide(table)) return { ok: false, erreur: `Table inconnue : ${table}` }
    executer(`UPDATE ${table} SET _supprime = 1, _synchro = 0, _modifie_le = ? WHERE id = ?`, [maintenant(), idLocal])
    return { ok: true }
  },

  /**
   * Nombre de lignes locales en attente de mise en ligne.
   */
  compteEnAttente(): DbVal {
    const ops = this.operationEnAttente()
    const n = Array.isArray(ops.donnees) ? ops.donnees.length : 0
    return { ok: true, donnees: n }
  },

  /**
   * Appelée après push réussi : met _synchro=1 et renseigne l'id serveur.
   */
  marquerSynchronise(table: string, idLocal: number, idServeur: number | null): DbVal {
    if (!tableEstValide(table)) return { ok: false, erreur: `Table inconnue : ${table}` }
    executer(
      `UPDATE ${table} SET _synchro = 1, ${idServeur ? '_id_serveur = ?' : '_id_serveur = NULL'} WHERE id = ?`,
      idServeur ? [idServeur, idLocal] : [idLocal]
    )
    return { ok: true }
  },

  /**
   * Remplace une ligne locale par l'état serveur (après conflit où le
   * serveur gagne). Conserve les identifiants locaux/serveur existants.
   */
  alignerSurServeur(table: string, idLocal: number, corpsServeur: Record<string, unknown>): DbVal {
    if (!tableEstValide(table)) return { ok: false, erreur: `Table inconnue : ${table}` }
    const existante = requeteUne<Record<string, unknown>>(`SELECT * FROM ${table} WHERE id = ?`, [idLocal])
    const idServeur = (existante?._id_serveur as number | null) ?? null
    const corrige = corpsColonnesValides(table, colonnesMetier(corpsServeur))
    if (idServeur) corrige._id_serveur = idServeur
    delete corrige.id
    this.mettreAJour(table, idLocal, corrige)
    executer(`UPDATE ${table} SET _synchro = 1 WHERE id = ?`, [idLocal])
    return { ok: true }
  },

  /**
   * Rapatrie des lignes serveur dans une table locale (mirror « pull »).
   * Chaque ligne est identifiée par `_id_serveur` (= `id` de l'API) :
   *  - ligne inconnue : insérée avec _synchro=1 ;
   *  - ligne connue et à jour : colonnes métier remises à l'état serveur ;
   *  - ligne connue avec modification locale non envoyée (_synchro=0) :
   *    laissée intacte (le push la gère).
   * Seules les colonnes existantes de la table sont retenues.
   */
  tirerDepuisServeur(table: string, lignes: Record<string, unknown>[]): DbVal {
    if (!db) return { ok: false, erreur: 'Base non initialisée' }
    if (!tableEstValide(table)) return { ok: false, erreur: `Table inconnue : ${table}` }

    const colonnes = renseignerColonnes(table).filter((c) => !c.startsWith('_') && c !== 'id')
    let insertions = 0
    let misesAJour = 0
    let ignores = 0

    for (const ligne of lignes) {
      const idServeur = Number(ligne.id)
      if (!Number.isFinite(idServeur) || idServeur <= 0) continue

      const corps: Record<string, unknown> = {}
      for (const c of colonnes) {
        if (ligne[c] !== undefined && ligne[c] !== null) corps[c] = ligne[c]
      }
      if (Object.keys(corps).length === 0) continue

      const existante = requeteUne<Record<string, unknown>>(
        `SELECT * FROM ${table} WHERE _id_serveur = ? AND _supprime = 0`,
        [idServeur]
      )

      if (!existante) {
        const clefs = Object.keys(corps)
        db!.run(
          `INSERT INTO ${table} (_id_serveur, _modifie_le, _synchro, _supprime, ${clefs.join(', ')})
           VALUES (?, ?, 1, 0, ${clefs.map(() => '?').join(', ')})`,
          [idServeur, maintenant(), ...clefs.map((c) => corps[c])]
        )
        insertions++
        continue
      }

      // Ne pas écraser une modification locale encore à envoyer.
      if (Number(existante._synchro) === 0) {
        ignores++
        continue
      }

      const affectations = Object.keys(corps).map((c) => `${c} = ?`).join(', ')
      db!.run(
        `UPDATE ${table} SET ${affectations}, _modifie_le = ?, _synchro = 1, _supprime = 0 WHERE id = ?`,
        [...Object.keys(corps).map((c) => corps[c]), maintenant(), existante.id]
      )
      misesAJour++
    }

    if (insertions > 0 || misesAJour > 0) persister()
    return { ok: true, donnees: { insertions, misesAJour, ignores } }
  },

  // -------------------------------------------------------------------------
  // File d'opérations hors-ligne
  // -------------------------------------------------------------------------

  enregistrerOperation(op: {
    type: string
    table: string
    idLocal?: number
    chemin: string
    methode: string
    corps?: unknown
  }): DbVal {
    if (!db) return { ok: false, erreur: 'Base non initialisée' }
    const METHODES = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']
    const methode = METHODES.includes(String(op.methode).toUpperCase())
      ? String(op.methode).toUpperCase()
      : 'POST'
    const table = tableEstValide(op.table) ? op.table : 'eleves'
    const chemin = typeof op.chemin === 'string' ? op.chemin.slice(0, 500) : ''
    const type = typeof op.type === 'string' ? op.type.slice(0, 60) : 'eleves'
    db.run(
      `INSERT INTO operations_file (type, table_cible, id_local, chemin, methode, corps, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [type, table, op.idLocal ?? null, chemin, methode, op.corps !== undefined ? JSON.stringify(op.corps) : null, maintenant()]
    )
    persister()
    const id = Number(db.exec('SELECT last_insert_rowid() AS id')[0]?.values[0]?.[0] ?? 0)
    return { ok: true, donnees: { id } }
  },

  operationEnAttente(): DbVal {
    const ops = requeteTous<Record<string, unknown>>(
      'SELECT * FROM operations_file ORDER BY id ASC'
    )
    return { ok: true, donnees: ops }
  },

  operationSupprimer(idOp: number): DbVal {
    executer('DELETE FROM operations_file WHERE id = ?', [idOp])
    return { ok: true }
  },

  operationIncrementerTentative(idOp: number): DbVal {
    const op = requeteUne<Record<string, unknown>>('SELECT * FROM operations_file WHERE id = ?', [idOp])
    const tentatives = Number(op?.tentatives ?? 0)
    if (!op) return { ok: false }
    if (tentatives >= TENTATIVES_MAX) {
      executer('DELETE FROM operations_file WHERE id = ?', [idOp])
    } else {
      executer('UPDATE operations_file SET tentatives = ? WHERE id = ?', [tentatives + 1, idOp])
    }
    return { ok: true }
  },

  /**
   * Met à jour _id_serveur d'une opération (après push réussi) pour que les
   * écritures enfants puissent retrouver l'id serveur.
   */
  operationSetIdServeur(idOp: number, idServeur: number): DbVal {
    executer('UPDATE operations_file SET id_serveur = ? WHERE id = ?', [idServeur, idOp])
    return { ok: true }
  },

  opVider(): DbVal {
    executer('DELETE FROM operations_file', [])
    return { ok: true }
  },

  /**
   * Réinitialise la base entière (mode « repartir de zéro »).
   */
  reinitialiser(): DbVal {
    const tables = ['eleves', 'encaissements', 'depenses', 'evaluations', 'evaluation_notes', 'classes', 'enseignants', 'frais', 'absences', 'materiel', 'emplois_du_temps', 'utilisateurs', 'operations_file']
    for (const t of tables) db!.run(`DROP TABLE IF EXISTS ${t}`)
    executer('DELETE FROM meta', [])
    creerSchema()
    persister()
    return { ok: true }
  },

  // -------------------------------------------------------------------------
  // Cache de lecture (miroir des GET vers l'API)
  // -------------------------------------------------------------------------

  cacheEnregistrer(chemin: string, json: string): DbVal {
    executer(
      `INSERT INTO cache_lecture (chemin, json, cree_le) VALUES (?, ?, ?)
       ON CONFLICT(chemin) DO UPDATE SET json = excluded.json, cree_le = excluded.cree_le`,
      [chemin, json, maintenant()]
    )
    return { ok: true }
  },

  cacheLire(chemin: string): DbVal {
    const ligne = requeteUne<{ json: string }>('SELECT json FROM cache_lecture WHERE chemin = ?', [chemin])
    if (!ligne) return { ok: false }
    return { ok: true, donnees: ligne.json }
  },

  // -------------------------------------------------------------------------
  // Session authentifiée (jeton + utilisateur), conservée côté main
  // -------------------------------------------------------------------------

  /**
   * Lit la session stockée dans `meta` (cle 'session').
   * Renvoie null si aucune session ou si le JSON est corrompu.
   */
  sessionLire(): DbVal {
    if (!db) return { ok: false, erreur: 'Base non initialisée' }
    const ligne = requeteUne<{ valeur: string }>("SELECT valeur FROM meta WHERE cle = 'session'")
    if (!ligne) return { ok: true, donnees: null }
    try {
      return { ok: true, donnees: JSON.parse(ligne.valeur) as unknown }
    } catch {
      return { ok: true, donnees: null }
    }
  },

  /** Persiste la session (jeton + utilisateur) dans `meta`. */
  sessionEnregistrer(session: unknown): DbVal {
    executer(
      "INSERT INTO meta (cle, valeur) VALUES ('session', ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur",
      [JSON.stringify(session ?? null)]
    )
    return { ok: true }
  },

  /** Supprime la session stockée. */
  sessionEffacer(): DbVal {
    executer("DELETE FROM meta WHERE cle = 'session'", [])
    return { ok: true }
  }
}
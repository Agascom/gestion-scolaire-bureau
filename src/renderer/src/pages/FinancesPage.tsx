import { useState } from 'react'
import { Wallet, TrendingDown, ReceiptText } from 'lucide-react'
import { formaterMontant } from '../api/stockage'
import { listeEncaissements, listeEleves } from '../data/mock'
import { useRessources, useDonnee, BandeauRessource } from '../api/hooks'
import { client } from '../api/client'
import {
  encaissementDepuisApi,
  eleveDepuisApi,
  type EncaissementApi,
  type Encaissement,
  type ResteApayerApi,
  type SituationFinanciereApi,
  type FraisApi,
  type EleveApi,
  type Eleve
} from '../api/types'
import Modal from '../components/Modal'

type MessageAlerte = { type: 'succes' | 'erreur' | 'info'; texte: string }
type AlertMessage = MessageAlerte | null

const MODES = ['especes', 'mobile_money', 'virement', 'cheque']
const STATUTS = ['paye', 'partiel', 'en_attente']

export default function FinancesPage(): JSX.Element {
  const situation = useDonnee<SituationFinanciereApi>('situation-financiere')
  const encaissements = useRessources<EncaissementApi, Encaissement>(
    'encaissements',
    listeEncaissements,
    encaissementDepuisApi
  )
  const restes = useRessources<ResteApayerApi>('restes-a-payer', [])
  const repertoire = useDonnee<{ frais: FraisApi[] }>('repertoire')
  const eleves = useRessources<EleveApi, Eleve>('eleves', listeEleves, eleveDepuisApi)

  const [modal, setModal] = useState<'encaissement' | 'depense' | 'frais' | null>(null)
  const [envoi, setEnvoi] = useState(false)
  const [alerte, setAlerte] = useState<AlertMessage>(null)

  // Formulaire encaissement (paiement de scolarité).
  const [encaissement, setEncaissement] = useState({
    eleve: '',
    frais: '',
    montant: '',
    mode: 'especes',
    reference: '',
    statut: 'paye',
    date: new Date().toISOString().slice(0, 10)
  })

  // Formulaire dépense.
  const [depense, setDepense] = useState({
    nature: 'fourniture',
    libelle: '',
    fournisseur: '',
    montant: '',
    date: new Date().toISOString().slice(0, 10),
    notes: ''
  })

  // Formulaire frais.
  const [frais, setFrais] = useState({
    libelle: '',
    montant: '',
    periodicite: 'annee',
    actif: true
  })

  const journal = situation.donnee?.journal
  const paie = situation.donnee?.paie

  const totalEncaissements = journal?.recettes ?? 0
  const totalDepenses = journal?.depenses ?? 0
  const totalPaie = paie?.paye ?? 0
  const solde = journal?.solde ?? 0

  const totalRestes = restes.donnees.reduce((s, r) => s + r.total_impaye, 0)

  const fraisDisponibles = (repertoire.donnee as { frais?: FraisApi[] } | null)?.frais ?? []

  function afficher(texte: string, type: MessageAlerte['type'] = 'succes'): void {
    setAlerte({ type, texte })
    setTimeout(() => setAlerte(null), 4000)
  }

  async function encaisser(): Promise<void> {
    if (!encaissement.eleve || !encaissement.frais || !encaissement.montant) {
      afficher("L'élève, le frais et le montant sont obligatoires.", 'erreur')
      return
    }
    setEnvoi(true)
    try {
      const reponse = await client.post<EncaissementApi>('encaissements', {
        eleve_id: Number(encaissement.eleve),
        frais_id: Number(encaissement.frais),
        montant: Number(encaissement.montant),
        mode: encaissement.mode,
        reference: encaissement.reference || null,
        statut: encaissement.statut,
        date_encaissement: encaissement.date
      })
      if (reponse.ok) {
        afficher(
          reponse.statut === 0
            ? 'Paiement mis en file — sera synchronisé en ligne.'
            : `Paiement enregistré${reponse.donnees?.numero_recu ? ` (${reponse.donnees.numero_recu})` : ''}.`
        )
        setModal(null)
        setEncaissement({
          eleve: '',
          frais: '',
          montant: '',
          mode: 'especes',
          reference: '',
          statut: 'paye',
          date: new Date().toISOString().slice(0, 10)
        })
        encaissements.recharger()
      } else {
        afficher(reponse.erreur ?? 'Le paiement a échoué.', 'erreur')
      }
    } finally {
      setEnvoi(false)
    }
  }

  async function enregistrerDepense(): Promise<void> {
    if (!depense.libelle || !depense.montant) {
      afficher('Le libellé et le montant sont obligatoires.', 'erreur')
      return
    }
    setEnvoi(true)
    try {
      const reponse = await client.post('depenses', {
        nature: depense.nature,
        libelle: depense.libelle,
        fournisseur: depense.fournisseur || null,
        montant: Number(depense.montant),
        date_depense: depense.date,
        notes: depense.notes || null
      })
      if (reponse.ok) {
        afficher(reponse.statut === 0 ? 'Dépense mise en file — sera synchronisée en ligne.' : 'Dépense enregistrée.')
        setModal(null)
        setDepense({
          nature: 'fourniture',
          libelle: '',
          fournisseur: '',
          montant: '',
          date: new Date().toISOString().slice(0, 10),
          notes: ''
        })
      } else {
        afficher(reponse.erreur ?? "L'enregistrement de la dépense a échoué.", 'erreur')
      }
    } finally {
      setEnvoi(false)
    }
  }

  async function enregistrerFrais(): Promise<void> {
    if (!frais.libelle || !frais.montant) {
      afficher('Le libellé et le montant sont obligatoires.', 'erreur')
      return
    }
    setEnvoi(true)
    try {
      const reponse = await client.post('frais', {
        libelle: frais.libelle,
        montant: Number(frais.montant),
        periodicite: frais.periodicite,
        actif: frais.actif
      })
      if (reponse.ok) {
        afficher(reponse.statut === 0 ? 'Frais mis en file — sera synchronisé en ligne.' : 'Frais créé.')
        setModal(null)
        setFrais({ libelle: '', montant: '', periodicite: 'annee', actif: true })
        repertoire.recharger()
      } else {
        afficher(reponse.erreur ?? 'La création du frais a échoué.', 'erreur')
      }
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <div>
      <BandeauRessource etat={situation.etat} />

      <div className="barre-actions">
        <button className="btn vert" onClick={() => setModal('encaissement')}>
          <Wallet className="w-4 h-4" /> Encaisser une scolarité
        </button>
        <button className="btn secondaire" onClick={() => setModal('depense')}>
          <TrendingDown className="w-4 h-4" /> Nouvelle dépense
        </button>
        <button className="btn secondaire" onClick={() => setModal('frais')}>
          <ReceiptText className="w-4 h-4" /> Nouveau frais
        </button>
        <span className="texte-secondaire">{encaissements.donnees.length} encaissement(s)</span>
      </div>

      {alerte && <div className="alert" style={{ marginBottom: 16, background: 'transparent', border: 'none', boxShadow: 'none', padding: 0 }}><div className={`alert ${alerte.type}`}>{alerte.texte}</div></div>}

      {modal === 'encaissement' && (
        <Modal titre="Encaisser une scolarité" onFermer={() => setModal(null)}>
          <div className="formulaire">
            <div className="champ">
              <label>Élève</label>
              <select value={encaissement.eleve} onChange={(e) => setEncaissement({ ...encaissement, eleve: e.target.value })}>
                <option value="">Choisir un élève…</option>
                {eleves.donnees.map((el) => (
                  <option key={el.id} value={el.id}>
                    {el.prenom} {el.nom}
                  </option>
                ))}
              </select>
            </div>
            <div className="champ">
              <label>Frais</label>
              <select value={encaissement.frais} onChange={(e) => setEncaissement({ ...encaissement, frais: e.target.value })}>
                <option value="">Choisir un frais…</option>
                {fraisDisponibles.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.libelle} — {formaterMontant(f.montant)}
                  </option>
                ))}
              </select>
            </div>
            <div className="champ">
              <label>Montant (FCFA)</label>
              <input type="number" min={1} value={encaissement.montant} onChange={(e) => setEncaissement({ ...encaissement, montant: e.target.value })} />
            </div>
            <div className="champ">
              <label>Mode de paiement</label>
              <select value={encaissement.mode} onChange={(e) => setEncaissement({ ...encaissement, mode: e.target.value })}>
                {MODES.map((m) => (
                  <option key={m} value={m}>
                    {m === 'especes' ? 'Espèces' : m === 'mobile_money' ? 'Mobile Money' : m === 'virement' ? 'Virement' : 'Chèque'}
                  </option>
                ))}
              </select>
            </div>
            <div className="champ">
              <label>Référence (reçu, n° mobile…)</label>
              <input value={encaissement.reference} onChange={(e) => setEncaissement({ ...encaissement, reference: e.target.value })} placeholder="Ex : MM-88231" />
            </div>
            <div className="champ">
              <label>Statut</label>
              <select value={encaissement.statut} onChange={(e) => setEncaissement({ ...encaissement, statut: e.target.value })}>
                {STATUTS.map((s) => (
                  <option key={s} value={s}>
                    {s === 'paye' ? 'Payé' : s === 'partiel' ? 'Partiel' : 'En attente'}
                  </option>
                ))}
              </select>
            </div>
            <div className="champ">
              <label>Date de l'encaissement</label>
              <input type="date" value={encaissement.date} onChange={(e) => setEncaissement({ ...encaissement, date: e.target.value })} />
            </div>
          </div>
          <div className="actions-modale">
            <button className="btn secondaire" onClick={() => setModal(null)} disabled={envoi}>
              Annuler
            </button>
            <button className="btn vert" onClick={() => void encaisser()} disabled={envoi}>
              {envoi ? 'Enregistrement…' : 'Enregistrer le paiement'}
            </button>
          </div>
        </Modal>
      )}

      {modal === 'depense' && (
        <Modal titre="Nouvelle dépense" onFermer={() => setModal(null)}>
          <div className="formulaire">
            <div className="champ">
              <label>Nature</label>
              <select value={depense.nature} onChange={(e) => setDepense({ ...depense, nature: e.target.value })}>
                <option value="achat">Achat</option>
                <option value="maintenance">Maintenance</option>
                <option value="facture">Facture</option>
                <option value="fourniture">Fourniture</option>
              </select>
            </div>
            <div className="champ">
              <label>Libellé</label>
              <input value={depense.libelle} onChange={(e) => setDepense({ ...depense, libelle: e.target.value })} />
            </div>
            <div className="champ">
              <label>Fournisseur</label>
              <input value={depense.fournisseur} onChange={(e) => setDepense({ ...depense, fournisseur: e.target.value })} />
            </div>
            <div className="champ">
              <label>Montant (FCFA)</label>
              <input type="number" min={0} value={depense.montant} onChange={(e) => setDepense({ ...depense, montant: e.target.value })} />
            </div>
            <div className="champ">
              <label>Date</label>
              <input type="date" value={depense.date} onChange={(e) => setDepense({ ...depense, date: e.target.value })} />
            </div>
            <div className="champ" style={{ gridColumn: '1 / -1' }}>
              <label>Notes</label>
              <textarea rows={2} value={depense.notes} onChange={(e) => setDepense({ ...depense, notes: e.target.value })} />
            </div>
          </div>
          <div className="actions-modale">
            <button className="btn secondaire" onClick={() => setModal(null)} disabled={envoi}>
              Annuler
            </button>
            <button className="btn" onClick={() => void enregistrerDepense()} disabled={envoi}>
              {envoi ? 'Enregistrement…' : "Enregistrer la dépense"}
            </button>
          </div>
        </Modal>
      )}

      {modal === 'frais' && (
        <Modal titre="Nouveau frais" onFermer={() => setModal(null)}>
          <div className="formulaire">
            <div className="champ">
              <label>Libellé</label>
              <input value={frais.libelle} onChange={(e) => setFrais({ ...frais, libelle: e.target.value })} placeholder="Ex : Scolarité 6e T1" />
            </div>
            <div className="champ">
              <label>Montant (FCFA)</label>
              <input type="number" min={0} value={frais.montant} onChange={(e) => setFrais({ ...frais, montant: e.target.value })} />
            </div>
            <div className="champ">
              <label>Périodicité</label>
              <select value={frais.periodicite} onChange={(e) => setFrais({ ...frais, periodicite: e.target.value })}>
                <option value="annee">Année</option>
                <option value="trimestre">Trimestre</option>
                <option value="mensuel">Mensuel</option>
              </select>
            </div>
            <div className="champ">
              <label>
                <input type="checkbox" checked={frais.actif} onChange={(e) => setFrais({ ...frais, actif: e.target.checked })} /> Actif
              </label>
            </div>
          </div>
          <div className="actions-modale">
            <button className="btn secondaire" onClick={() => setModal(null)} disabled={envoi}>
              Annuler
            </button>
            <button className="btn vert" onClick={() => void enregistrerFrais()} disabled={envoi}>
              {envoi ? 'Création…' : 'Créer le frais'}
            </button>
          </div>
        </Modal>
      )}

      <div className="grille-indicateurs">
        <div className="indicateur">
          <div className="libelle">Recettes encaissées</div>
          <div className="valeur">{formaterMontant(totalEncaissements)}</div>
          <div className="sous-titre">Année en cours</div>
        </div>
        <div className="indicateur">
          <div className="libelle">Dépenses</div>
          <div className="valeur">{formaterMontant(totalDepenses)}</div>
          <div className="sous-titre">Année en cours</div>
        </div>
        <div className="indicateur">
          <div className="libelle">Paie versée</div>
          <div className="valeur">{formaterMontant(totalPaie)}</div>
          <div className="sous-titre">Salaires payés</div>
        </div>
        <div className={`indicateur${solde >= 0 ? ' vert' : ''}`}>
          <div className="libelle">Solde de caisse</div>
          <div className="valeur">{formaterMontant(solde)}</div>
          <div className="sous-titre">{totalRestes > 0 ? `${formaterMontant(totalRestes)} de restes à payer` : 'Aucun impayé'}</div>
        </div>
      </div>

      <div className="carte">
        <div className="carte-entete">
          <h2>Encaissements (FCFA)</h2>
          {encaissements.etat === 'chargement' && <span className="texte-secondaire">Chargement…</span>}
        </div>
        <BandeauRessource etat={encaissements.etat} />
        {encaissements.donnees.length === 0 ? (
          <p className="texte-secondaire">Aucun encaissement enregistré.</p>
        ) : (
          <div className="conteneur-table">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Élève</th>
                  <th>Libellé</th>
                  <th>Mode</th>
                  <th>Référence</th>
                  <th>Montant</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {encaissements.donnees.map((e) => (
                  <tr key={e.id}>
                    <td>{e.date}</td>
                    <td>{e.eleve}</td>
                    <td>{e.libelle}</td>
                    <td>{e.mode}</td>
                    <td className="montant">{e.reference}</td>
                    <td className="montant">{formaterMontant(e.montant)}</td>
                    <td>
                      <span className={`badge ${e.statut === 'Payé' ? 'vert' : e.statut === 'Partiel' ? 'orange' : 'rouge'}`}>
                        {e.statut}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="carte">
        <div className="carte-entete">
          <h2>Restes à payer</h2>
          {restes.etat === 'chargement' && <span className="texte-secondaire">Chargement…</span>}
        </div>
        <BandeauRessource etat={restes.etat} />
        {restes.donnees.length === 0 ? (
          <p className="texte-secondaire">Aucun impayé pour le moment.</p>
        ) : (
          <div className="conteneur-table">
            <table>
              <thead>
                <tr>
                  <th>Élève</th>
                  <th>Matricule</th>
                  <th>Détail</th>
                  <th>Total impayé</th>
                </tr>
              </thead>
              <tbody>
                {restes.donnees.map((r) => (
                  <tr key={r.eleve_id}>
                    <td>{r.eleve}</td>
                    <td className="montant">{r.matricule}</td>
                    <td style={{ maxWidth: 300 }}>
                      {r.impayes.map((i) => (
                        <div key={i.frais} className="texte-secondaire">
                          {i.frais} — {formaterMontant(i.reste)}
                        </div>
                      ))}
                    </td>
                    <td className="montant">
                      <strong>{formaterMontant(r.total_impaye)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
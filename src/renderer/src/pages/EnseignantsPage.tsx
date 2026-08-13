import { useState } from 'react'
import { Plus, Pencil } from 'lucide-react'
import { listeEnseignants } from '../data/mock'
import { useRessources, BandeauRessource } from '../api/hooks'
import { client } from '../api/client'
import { enseignantDepuisApi, type EnseignantApi, type Enseignant } from '../api/types'
import Modal from '../components/Modal'

const repliEnseignants: Enseignant[] = listeEnseignants.map((e) => ({
  id: e.id,
  nom: e.nom,
  prenom: e.prenom,
  telephone: e.telephone,
  email: e.email,
  specialite: e.specialite,
  diplome: '',
  statut: e.statut,
  affectations: e.affectations
}))

const STATUTS = ['titulaire', 'vacataire']

type AlertMessage = { type: 'succes' | 'erreur' | 'info'; texte: string } | null

export default function EnseignantsPage(): JSX.Element {
  const enseignants = useRessources<EnseignantApi, Enseignant>(
    'enseignants',
    repliEnseignants,
    enseignantDepuisApi
  )

  const [modalOuvert, setModalOuvert] = useState(false)
  const [edition, setEdition] = useState<Enseignant | null>(null)
  const [form, setForm] = useState({
    nom: '',
    prenom: '',
    telephone: '',
    email: '',
    diplome: '',
    specialite: '',
    statut: 'titulaire'
  })
  const [envoi, setEnvoi] = useState(false)
  const [alerte, setAlerte] = useState<AlertMessage>(null)

  function ouvrirCreation(): void {
    setEdition(null)
    setForm({ nom: '', prenom: '', telephone: '', email: '', diplome: '', specialite: '', statut: 'titulaire' })
    setModalOuvert(true)
  }

  function ouvrirEdition(e: Enseignant): void {
    setEdition(e)
    setForm({
      nom: e.nom,
      prenom: e.prenom,
      telephone: e.telephone,
      email: e.email,
      diplome: e.diplome,
      specialite: e.specialite,
      statut: e.statut === 'Titulaire' ? 'titulaire' : 'vacataire'
    })
    setModalOuvert(true)
  }

  async function soumettre(): Promise<void> {
    if (!form.nom || !form.prenom) {
      setAlerte({ type: 'erreur', texte: 'Le nom et le prénom sont obligatoires.' })
      return
    }
    setEnvoi(true)
    try {
      const corps: Record<string, unknown> = {
        nom: form.nom.trim(),
        prenom: form.prenom.trim(),
        telephone: form.telephone || null,
        email: form.email || null,
        diplome: form.diplome || null,
        specialite: form.specialite || null,
        statut: form.statut
      }
      const reponse = edition
        ? await client.put(`enseignants/${edition.id}`, corps)
        : await client.post('enseignants', corps)

      if (reponse.ok) {
        setAlerte({
          type: reponse.statut === 0 ? 'info' : 'succes',
          texte:
            reponse.statut === 0
              ? 'Opération mise en file — sera synchronisée en ligne.'
              : edition
                ? `Enseignant « ${form.prenom} ${form.nom} » mis à jour.`
                : `Enseignant « ${form.prenom} ${form.nom} » créé.`
        })
        setModalOuvert(false)
        enseignants.recharger()
      } else {
        setAlerte({ type: 'erreur', texte: reponse.erreur ?? "L'opération a échoué." })
      }
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <div>
      <div className="barre-actions">
        <button className="btn vert" onClick={ouvrirCreation}>
          <Plus className="w-4 h-4" /> Nouvel enseignant
        </button>
        <span className="texte-secondaire">{enseignants.donnees.length} enseignant(s)</span>
      </div>

      {alerte && (
        <div className="carte" style={{ background: 'transparent', border: 'none', boxShadow: 'none', padding: 0 }}>
          <div className={`alert ${alerte.type}`}>{alerte.texte}</div>
        </div>
      )}

      <div className="carte">
        <div className="carte-entete">
          <h2>Personnel enseignant</h2>
          {enseignants.etat === 'chargement' && <span className="texte-secondaire">Chargement…</span>}
        </div>
        <BandeauRessource etat={enseignants.etat} />
        <div className="conteneur-table">
          <table>
            <thead>
              <tr>
                <th>Nom & prénom</th>
                <th>Spécialité</th>
                <th>Diplôme</th>
                <th>Statut</th>
                <th>Contact</th>
                <th>Affectations</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {enseignants.donnees.map((e) => (
                <tr key={e.id}>
                  <td>
                    {e.prenom} {e.nom}
                  </td>
                  <td>{e.specialite}</td>
                  <td>{e.diplome}</td>
                  <td>
                    <span className={`badge ${e.statut === 'Titulaire' ? 'vert' : 'orange'}`}>
                      {e.statut || '—'}
                    </span>
                  </td>
                  <td>
                    {e.telephone}
                    <br />
                    <span className="texte-secondaire">{e.email}</span>
                  </td>
                  <td style={{ maxWidth: 260 }}>
                    {e.affectations.length === 0 ? (
                      <span className="texte-secondaire">Aucune affectation</span>
                    ) : (
                      e.affectations.map((a: string, idx: number) => (
                        <span key={`${a}-${idx}`} className="badge bleu" style={{ margin: '0 4px 4px 0' }}>
                          {a}
                        </span>
                      ))
                    )}
                  </td>
                  <td>
                    <div className="actions-ligne">
                      <button className="btn-icone" title="Modifier" onClick={() => ouvrirEdition(e)}>
                        <Pencil className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOuvert && (
        <Modal
          titre={edition ? `Modifier — ${edition.prenom} ${edition.nom}` : 'Nouvel enseignant'}
          onFermer={() => setModalOuvert(false)}
        >
          <div className="formulaire">
            <div className="champ">
              <label>Nom</label>
              <input value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
            </div>
            <div className="champ">
              <label>Prénom</label>
              <input value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} />
            </div>
            <div className="champ">
              <label>Téléphone</label>
              <input value={form.telephone} onChange={(e) => setForm({ ...form, telephone: e.target.value })} />
            </div>
            <div className="champ">
              <label>Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="champ">
              <label>Diplôme</label>
              <input value={form.diplome} onChange={(e) => setForm({ ...form, diplome: e.target.value })} placeholder="Ex : Licence Mathématiques" />
            </div>
            <div className="champ">
              <label>Spécialité</label>
              <input value={form.specialite} onChange={(e) => setForm({ ...form, specialite: e.target.value })} placeholder="Ex : Mathématiques" />
            </div>
            <div className="champ">
              <label>Statut</label>
              <select value={form.statut} onChange={(e) => setForm({ ...form, statut: e.target.value })}>
                {STATUTS.map((s) => (
                  <option key={s} value={s}>
                    {s === 'titulaire' ? 'Titulaire' : 'Vacataire'}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="actions-modale">
            <button className="btn secondaire" onClick={() => setModalOuvert(false)} disabled={envoi}>
              Annuler
            </button>
            <button className="btn vert" onClick={() => void soumettre()} disabled={envoi}>
              {envoi ? 'Enregistrement…' : edition ? 'Enregistrer les modifications' : 'Créer l\'enseignant'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
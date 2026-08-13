import { useState } from 'react'
import { Eye, Pencil, ArrowRightLeft } from 'lucide-react'
import { client } from '../api/client'
import { listeEleves, listeClasses } from '../data/mock'
import { useRessources, BandeauRessource } from '../api/hooks'
import {
  eleveDepuisApi,
  classeDepuisApi,
  type Eleve,
  type EleveApi,
  type ClasseApi,
  type Classe
} from '../api/types'
import Modal from '../components/Modal'

const VIDE: Omit<Eleve, 'id' | 'matricule'> = {
  nom: '',
  prenom: '',
  sexe: 'M',
  dateNaissance: '',
  communeNaissance: 'Libreville',
  nationalite: 'Gabonaise',
  classe: '',
  statut: 'Inscrit',
  tuteur: '',
  telephoneTuteur: ''
}

const repliClasses: Classe[] = listeClasses.map((c) => ({
  id: c.id,
  libelle: c.nom,
  section: c.cycle,
  niveau: c.niveau,
  effectif: c.effectif
}))

type AlertMessage = { type: 'succes' | 'erreur' | 'info'; texte: string } | null

export default function ElevesPage(): JSX.Element {
  const [formulaireOuvert, setFormulaireOuvert] = useState(false)
  const [nouvelEleve, setNouvelEleve] = useState(VIDE)
  const [statutForm, setStatutForm] = useState<'inscrit' | 'reinscrit'>('inscrit')
  const [alerte, setAlerte] = useState<AlertMessage>(null)
  const [fiche, setFiche] = useState<Eleve | null>(null)
  const [edition, setEdition] = useState<Eleve | null>(null)
  const [transfertPour, setTransfertPour] = useState<Eleve | null>(null)
  const [classeCible, setClasseCible] = useState('')
  const [envoi, setEnvoi] = useState(false)

  const eleves = useRessources<EleveApi, Eleve>('eleves', listeEleves, eleveDepuisApi)
  const classes = useRessources<ClasseApi, Classe>('classes', repliClasses, classeDepuisApi)

  async function soumettre(): Promise<void> {
    if (!nouvelEleve.nom || !nouvelEleve.prenom || !nouvelEleve.tuteur || !nouvelEleve.classe) {
      setAlerte({ type: 'erreur', texte: 'Nom, prénom, classe et tuteur sont obligatoires.' })
      return
    }

    const corps: Record<string, unknown> = {
      nom: nouvelEleve.nom,
      prenom: nouvelEleve.prenom,
      sexe: nouvelEleve.sexe,
      date_naissance: nouvelEleve.dateNaissance || new Date().toISOString().slice(0, 10),
      commune_naissance: nouvelEleve.communeNaissance || null,
      nationalite: nouvelEleve.nationalite || null,
      parent: {
        nom: nouvelEleve.tuteur,
        prenom: 'Tuteur',
        telephone: nouvelEleve.telephoneTuteur || ''
      }
    }

    const reponse = await client.post<EleveApi>('eleves', corps)

    if (!reponse.ok || !reponse.donnees) {
      setAlerte({ type: 'erreur', texte: reponse.erreur ?? "L'inscription n'a pas pu être enregistrée." })
      return
    }

    if (reponse.statut === 0) {
      // Hors ligne : l'écriture a été mise en file.
      setAlerte({ type: 'info', texte: 'Inscription mise en file — sera synchronisée en ligne.' })
      setFormulaireOuvert(false)
      setNouvelEleve(VIDE)
      return
    }

    // En ligne : on rattache l'élève à sa classe (inscription pour l'année courante).
    const classeChoisie = classes.donnees.find((c) => c.libelle === nouvelEleve.classe)
    let texte = `Élève inscrit (${reponse.donnees.matricule ?? ''}).`
    if (classeChoisie) {
      const inscription = await client.post(`eleves/${reponse.donnees.id}/inscription`, {
        classe_id: classeChoisie.id,
        statut: statutForm
      })
      texte = inscription.ok
        ? `Élève inscrit en ${classeChoisie.libelle} (${reponse.donnees.matricule ?? ''}).`
        : `Élève créé mais rattachement à la classe impossible : ${inscription.erreur ?? 'erreur inconnue'}`
    }

    setAlerte({ type: 'succes', texte })
    setFormulaireOuvert(false)
    setNouvelEleve(VIDE)
    eleves.recharger()
  }

  async function enregistrerModification(): Promise<void> {
    if (!edition) return
    if (!edition.nom || !edition.prenom) {
      setAlerte({ type: 'erreur', texte: 'Nom et prénom sont obligatoires.' })
      return
    }
    setEnvoi(true)
    try {
      const corps: Record<string, unknown> = {
        nom: edition.nom,
        prenom: edition.prenom,
        sexe: edition.sexe,
        date_naissance: edition.dateNaissance || null,
        commune_naissance: edition.communeNaissance || null,
        nationalite: edition.nationalite || null
      }
      const reponse = await client.put(`eleves/${edition.id}`, corps)
      if (reponse.ok) {
        setAlerte({
          type: reponse.statut === 0 ? 'info' : 'succes',
          texte: reponse.statut === 0 ? 'Modification mise en file — sera synchronisée en ligne.' : 'Fiche élève mise à jour.'
        })
        setEdition(null)
        setFiche(null)
        eleves.recharger()
      } else {
        setAlerte({ type: 'erreur', texte: reponse.erreur ?? "La modification a échoué." })
      }
    } finally {
      setEnvoi(false)
    }
  }

  async function transfererEleve(): Promise<void> {
    if (!transfertPour || !classeCible) {
      setAlerte({ type: 'erreur', texte: 'Choisissez la classe de destination.' })
      return
    }
    const classe = classes.donnees.find((c) => c.libelle === classeCible)
    if (!classe) {
      setAlerte({ type: 'erreur', texte: 'Classe de destination introuvable.' })
      return
    }
    setEnvoi(true)
    try {
      const reponse = await client.post(`eleves/${transfertPour.id}/transfert`, {
        classe_id: classe.id
      })
      if (reponse.ok) {
        setAlerte({
          type: reponse.statut === 0 ? 'info' : 'succes',
          texte:
            reponse.statut === 0
              ? 'Transfert mis en file — sera synchronisé en ligne.'
              : `${transfertPour.prenom} ${transfertPour.nom} transféré en ${classe.libelle}.`
        })
        setTransfertPour(null)
        setClasseCible('')
        eleves.recharger()
      } else {
        setAlerte({ type: 'erreur', texte: reponse.erreur ?? 'Le transfert a échoué.' })
      }
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <div>
      <div className="barre-actions">
        <button className="btn vert" onClick={() => setFormulaireOuvert((v) => !v)}>
          {formulaireOuvert ? 'Fermer le formulaire' : 'Nouvelle inscription'}
        </button>
        <span className="texte-secondaire">{eleves.donnees.length} élève(s) inscrit(s)</span>
      </div>

      {alerte && (
        <div className="carte" style={{ background: 'transparent', border: 'none', boxShadow: 'none', padding: 0 }}>
          <div className={`alert ${alerte.type}`}>{alerte.texte}</div>
        </div>
      )}

      {formulaireOuvert && (
        <div className="carte">
          <div className="carte-entete">
            <h2>Nouvelle inscription</h2>
          </div>
          <div className="formulaire">
            <div className="champ">
              <label>Nom</label>
              <input value={nouvelEleve.nom} onChange={(e) => setNouvelEleve({ ...nouvelEleve, nom: e.target.value })} />
            </div>
            <div className="champ">
              <label>Prénom</label>
              <input value={nouvelEleve.prenom} onChange={(e) => setNouvelEleve({ ...nouvelEleve, prenom: e.target.value })} />
            </div>
            <div className="champ">
              <label>Sexe</label>
              <select value={nouvelEleve.sexe} onChange={(e) => setNouvelEleve({ ...nouvelEleve, sexe: e.target.value as 'M' | 'F' })}>
                <option value="M">Masculin</option>
                <option value="F">Féminin</option>
              </select>
            </div>
            <div className="champ">
              <label>Date de naissance</label>
              <input type="date" value={nouvelEleve.dateNaissance} onChange={(e) => setNouvelEleve({ ...nouvelEleve, dateNaissance: e.target.value })} />
            </div>
            <div className="champ">
              <label>Commune de naissance</label>
              <input value={nouvelEleve.communeNaissance} onChange={(e) => setNouvelEleve({ ...nouvelEleve, communeNaissance: e.target.value })} />
            </div>
            <div className="champ">
              <label>Nationalité</label>
              <input value={nouvelEleve.nationalite} onChange={(e) => setNouvelEleve({ ...nouvelEleve, nationalite: e.target.value })} />
            </div>
            <div className="champ">
              <label>Nom du tuteur</label>
              <input value={nouvelEleve.tuteur} onChange={(e) => setNouvelEleve({ ...nouvelEleve, tuteur: e.target.value })} />
            </div>
            <div className="champ">
              <label>Téléphone du tuteur</label>
              <input value={nouvelEleve.telephoneTuteur} onChange={(e) => setNouvelEleve({ ...nouvelEleve, telephoneTuteur: e.target.value })} />
            </div>
            <div className="champ">
              <label>Classe</label>
              <select value={nouvelEleve.classe} onChange={(e) => setNouvelEleve({ ...nouvelEleve, classe: e.target.value })}>
                <option value="">Choisir…</option>
                {classes.donnees.map((c) => (
                  <option key={c.id} value={c.libelle}>
                    {c.libelle} {c.section && `(${c.section})`}
                  </option>
                ))}
              </select>
            </div>
            <div className="champ">
              <label>Statut</label>
              <select value={statutForm} onChange={(e) => setStatutForm(e.target.value as 'inscrit' | 'reinscrit')}>
                <option value="inscrit">Inscrit</option>
                <option value="reinscrit">Réinscrit</option>
              </select>
            </div>
          </div>
          <div style={{ marginTop: 14 }}>
            <button className="btn" onClick={() => void soumettre()}>
              Enregistrer l'inscription
            </button>
          </div>
        </div>
      )}

      <div className="carte">
        <div className="carte-entete">
          <h2>Liste des élèves</h2>
          {eleves.etat === 'chargement' && <span className="texte-secondaire">Chargement…</span>}
        </div>
        <BandeauRessource etat={eleves.etat} />
        <div className="conteneur-table">
          <table>
            <thead>
              <tr>
                <th>Matricule</th>
                <th>Nom & prénom</th>
                <th>Date de naissance</th>
                <th>Classe</th>
                <th>Tuteur</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {eleves.donnees.map((e) => (
                <tr key={e.id}>
                  <td className="montant">{e.matricule}</td>
                  <td>
                    {e.prenom} {e.nom}
                  </td>
                  <td>{e.dateNaissance}</td>
                  <td>
                    <span className="badge bleu">{e.classe || '—'}</span>
                  </td>
                  <td>{e.tuteur}</td>
                  <td>
                    <span className={`badge ${e.statut === 'Inscrit' || e.statut === 'Réinscrit' ? 'vert' : 'orange'}`}>{e.statut}</span>
                  </td>
                  <td>
                    <div className="actions-ligne">
                      <button className="btn-icone" title="Voir la fiche" onClick={() => setFiche(e)}>
                        <Eye className="w-4 h-4" />
                      </button>
                      <button className="btn-icone" title="Modifier" onClick={() => setEdition(e)}>
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button className="btn-icone" title="Transférer en classe" onClick={() => {
                        setTransfertPour(e)
                        setClasseCible('')
                      }}>
                        <ArrowRightLeft className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {fiche && (
        <Modal titre={`Fiche — ${fiche.prenom} ${fiche.nom}`} onFermer={() => setFiche(null)} large>
          <div className="grille-indicateurs">
            <div className="indicateur">
              <div className="libelle">Matricule</div>
              <div className="valeur" style={{ fontSize: 18 }}>{fiche.matricule}</div>
            </div>
            <div className="indicateur">
              <div className="libelle">Classe</div>
              <div className="valeur" style={{ fontSize: 18 }}>{fiche.classe || '—'}</div>
            </div>
            <div className="indicateur">
              <div className="libelle">Statut</div>
              <div className="valeur" style={{ fontSize: 18 }}>{fiche.statut}</div>
            </div>
          </div>
          <div className="formulaire">
            <div className="champ">
              <label>Nom</label>
              <div className="texte-secondaire">{fiche.nom}</div>
            </div>
            <div className="champ">
              <label>Prénom</label>
              <div className="texte-secondaire">{fiche.prenom}</div>
            </div>
            <div className="champ">
              <label>Sexe</label>
              <div className="texte-secondaire">{fiche.sexe === 'M' ? 'Masculin' : 'Féminin'}</div>
            </div>
            <div className="champ">
              <label>Date de naissance</label>
              <div className="texte-secondaire">{fiche.dateNaissance || '—'}</div>
            </div>
            <div className="champ">
              <label>Commune de naissance</label>
              <div className="texte-secondaire">{fiche.communeNaissance || '—'}</div>
            </div>
            <div className="champ">
              <label>Nationalité</label>
              <div className="texte-secondaire">{fiche.nationalite || '—'}</div>
            </div>
            <div className="champ">
              <label>Tuteur</label>
              <div className="texte-secondaire">{fiche.tuteur || '—'}</div>
            </div>
            <div className="champ">
              <label>Téléphone du tuteur</label>
              <div className="texte-secondaire">{fiche.telephoneTuteur || '—'}</div>
            </div>
          </div>
          <div className="actions-modale">
            <button className="btn secondaire" onClick={() => setFiche(null)}>Fermer</button>
            <button
              className="btn"
              onClick={() => {
                setEdition(fiche)
                setFiche(null)
              }}
            >
              Modifier la fiche
            </button>
            <button
              className="btn secondaire"
              onClick={() => {
                setTransfertPour(fiche)
                setFiche(null)
                setClasseCible('')
              }}
            >
              Transférer en classe
            </button>
          </div>
        </Modal>
      )}

      {edition && (
        <Modal titre={`Modifier — ${edition.prenom} ${edition.nom}`} onFermer={() => setEdition(null)}>
          <div className="formulaire">
            <div className="champ">
              <label>Nom</label>
              <input value={edition.nom} onChange={(e) => setEdition({ ...edition, nom: e.target.value })} />
            </div>
            <div className="champ">
              <label>Prénom</label>
              <input value={edition.prenom} onChange={(e) => setEdition({ ...edition, prenom: e.target.value })} />
            </div>
            <div className="champ">
              <label>Sexe</label>
              <select value={edition.sexe} onChange={(e) => setEdition({ ...edition, sexe: e.target.value as 'M' | 'F' })}>
                <option value="M">Masculin</option>
                <option value="F">Féminin</option>
              </select>
            </div>
            <div className="champ">
              <label>Date de naissance</label>
              <input type="date" value={edition.dateNaissance} onChange={(e) => setEdition({ ...edition, dateNaissance: e.target.value })} />
            </div>
            <div className="champ">
              <label>Commune de naissance</label>
              <input value={edition.communeNaissance} onChange={(e) => setEdition({ ...edition, communeNaissance: e.target.value })} />
            </div>
            <div className="champ">
              <label>Nationalité</label>
              <input value={edition.nationalite} onChange={(e) => setEdition({ ...edition, nationalite: e.target.value })} />
            </div>
          </div>
          <div className="actions-modale">
            <button className="btn secondaire" onClick={() => setEdition(null)} disabled={envoi}>Annuler</button>
            <button className="btn" onClick={() => void enregistrerModification()} disabled={envoi}>
              {envoi ? 'Enregistrement…' : "Enregistrer les modifications"}
            </button>
          </div>
        </Modal>
      )}

      {transfertPour && (
        <Modal titre={`Transférer — ${transfertPour.prenom} ${transfertPour.nom}`} onFermer={() => setTransfertPour(null)}>
          <div className="formulaire">
            <div className="champ" style={{ gridColumn: '1 / -1' }}>
              <label>Classe de destination</label>
              <select value={classeCible} onChange={(e) => setClasseCible(e.target.value)}>
                <option value="">Choisir…</option>
                {classes.donnees
                  .filter((c) => c.libelle !== transfertPour.classe)
                  .map((c) => (
                    <option key={c.id} value={c.libelle}>
                      {c.libelle} {c.section && `(${c.section})`}
                    </option>
                  ))}
              </select>
            </div>
          </div>
          <div className="actions-modale">
            <button className="btn secondaire" onClick={() => setTransfertPour(null)} disabled={envoi}>Annuler</button>
            <button className="btn" onClick={() => void transfererEleve()} disabled={envoi}>
              {envoi ? 'Transfert…' : 'Confirmer le transfert'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
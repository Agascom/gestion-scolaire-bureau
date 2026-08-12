import { useState } from 'react'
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
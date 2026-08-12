import { useState } from 'react'
import { client } from '../api/client'
import { listeEleves, listeClasses } from '../data/mock'
import type { Eleve } from '../data/mock'
import { enregistrerOperation } from '../offline/queue'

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

type AlertMessage = { type: 'succes' | 'erreur' | 'info'; texte: string } | null

export default function ElevesPage(): JSX.Element {
  const [eleves, setEleves] = useState<Eleve[]>(listeEleves)
  const [formulaireOuvert, setFormulaireOuvert] = useState(false)
  const [nouvelEleve, setNouvelEleve] = useState(VIDE)
  const [alerte, setAlerte] = useState<AlertMessage>(null)

  function prochainMatricule(): string {
    const annee = '2025'
    const seq = (eleves.length + 1).toString().padStart(4, '0')
    return `CSNDF-${annee}-${seq}`
  }

  function soumettre(): void {
    if (!nouvelEleve.nom || !nouvelEleve.prenom || !nouvelEleve.classe) {
      setAlerte({ type: 'erreur', texte: 'Nom, prénom et classe sont obligatoires.' })
      return
    }
    const matricule = prochainMatricule()
    const eleve: Eleve = { ...nouvelEleve, id: Date.now(), matricule }

    // On enregistre l'opération dans la file puis on tente la synchro via le client.
    // En ligne, le POST part directement ; hors ligne, il est mis en attente.
    void client.post<Eleve>('eleves', eleve).then((reponse) => {
      if (reponse.ok) {
        setEleves((prev) => [...prev, eleve])
        setFormulaireOuvert(false)
        setNouvelEleve(VIDE)
        setAlerte({
          type: reponse.statut === 0 ? 'info' : 'succes',
          texte:
            reponse.statut === 0
              ? `Inscription mise en file (${matricule}) — sera synchronisée en ligne.`
              : `Élève inscrit (${matricule}).`
        })
      } else {
        setAlerte({ type: 'info', texte: `Enregistré localement (${matricule}), en attente de sync.` })
        enregistrerOperation({ chemin: 'eleves', methode: 'POST', corps: eleve })
        setEleves((prev) => [...prev, eleve])
        setFormulaireOuvert(false)
        setNouvelEleve(VIDE)
      }
    })
  }

  return (
    <div>
      <div className="barre-actions">
        <button className="btn vert" onClick={() => setFormulaireOuvert((v) => !v)}>
          {formulaireOuvert ? 'Fermer le formulaire' : 'Nouvelle inscription'}
        </button>
        <span className="texte-secondaire">{eleves.length} élève(s) inscrit(s)</span>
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
              <label>Classe</label>
              <select value={nouvelEleve.classe} onChange={(e) => setNouvelEleve({ ...nouvelEleve, classe: e.target.value })}>
                <option value="">Choisir…</option>
                {listeClasses.map((c) => (
                  <option key={c.id} value={c.nom}>
                    {c.nom} ({c.cycle})
                  </option>
                ))}
              </select>
            </div>
            <div className="champ">
              <label>Nom du tuteur</label>
              <input value={nouvelEleve.tuteur} onChange={(e) => setNouvelEleve({ ...nouvelEleve, tuteur: e.target.value })} />
            </div>
            <div className="champ">
              <label>Téléphone du tuteur</label>
              <input value={nouvelEleve.telephoneTuteur} onChange={(e) => setNouvelEleve({ ...nouvelEleve, telephoneTuteur: e.target.value })} />
            </div>
          </div>
          <div style={{ marginTop: 14 }}>
            <button className="btn" onClick={soumettre}>
              Enregistrer l'inscription
            </button>
          </div>
          <p className="texte-secondaire" style={{ marginTop: 10, fontSize: 12 }}>
            Matricule généré : <strong>{prochainMatricule()}</strong>
          </p>
        </div>
      )}

      <div className="carte">
        <div className="carte-entete">
          <h2>Liste des élèves</h2>
        </div>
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
              {eleves.map((e) => (
                <tr key={e.id}>
                  <td className="montant">{e.matricule}</td>
                  <td>
                    {e.prenom} {e.nom}
                  </td>
                  <td>{e.dateNaissance}</td>
                  <td>
                    <span className="badge bleu">{e.classe}</span>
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
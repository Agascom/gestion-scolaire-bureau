import { listeEnseignants } from '../data/mock'
import { useRessources, BandeauRessource } from '../api/hooks'
import { enseignantDepuisApi, type EnseignantApi, type Enseignant } from '../api/types'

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

export default function EnseignantsPage(): JSX.Element {
  const enseignants = useRessources<EnseignantApi, Enseignant>(
    'enseignants',
    repliEnseignants,
    enseignantDepuisApi
  )

  return (
    <div>
      <div className="barre-actions">
        <span className="texte-secondaire">{enseignants.donnees.length} enseignant(s)</span>
      </div>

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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
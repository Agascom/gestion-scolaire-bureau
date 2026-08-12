import { listeEnseignants } from '../data/mock'
import { formaterMontant } from '../api/stockage'

export default function EnseignantsPage(): JSX.Element {
  return (
    <div>
      <div className="barre-actions">
        <button className="btn vert">Nouvel enseignant</button>
        <span className="texte-secondaire">{listeEnseignants.length} enseignant(s)</span>
      </div>

      <div className="carte">
        <div className="carte-entete">
          <h2>Personnel enseignant</h2>
        </div>
        <div className="conteneur-table">
          <table>
            <thead>
              <tr>
                <th>Matricule</th>
                <th>Nom & prénom</th>
                <th>Spécialité</th>
                <th>Statut</th>
                <th>Contact</th>
                <th>Salaire de base</th>
                <th>Affectations</th>
              </tr>
            </thead>
            <tbody>
              {listeEnseignants.map((e) => (
                <tr key={e.id}>
                  <td className="montant">{e.matricule}</td>
                  <td>
                    {e.prenom} {e.nom}
                  </td>
                  <td>{e.specialite}</td>
                  <td>
                    <span className={`badge ${e.statut === 'Titulaire' ? 'vert' : 'orange'}`}>{e.statut}</span>
                  </td>
                  <td>
                    {e.telephone}
                    <br />
                    <span className="texte-secondaire">{e.email}</span>
                  </td>
                  <td className="montant">{formaterMontant(e.salaireBase)}</td>
                  <td style={{ maxWidth: 260 }}>
                    {e.affectations.map((a) => (
                      <span key={a} className="badge bleu" style={{ margin: '0 4px 4px 0' }}>
                        {a}
                      </span>
                    ))}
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
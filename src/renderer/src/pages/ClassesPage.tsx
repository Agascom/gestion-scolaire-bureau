import { listeClasses } from '../data/mock'

export default function ClassesPage(): JSX.Element {
  const effectifTotal = listeClasses.reduce((s, c) => s + c.effectif, 0)

  return (
    <div>
      <div className="carte">
        <div className="carte-entete">
          <h2>Classes de l'année 2025-2026</h2>
          <span className="texte-secondaire">{effectifTotal} élève(s) réparti(s)</span>
        </div>
        <div className="conteneur-table">
          <table>
            <thead>
              <tr>
                <th>Classe</th>
                <th>Niveau</th>
                <th>Cycle</th>
                <th>Salle</th>
                <th>Professeur principal</th>
                <th>Effectif</th>
              </tr>
            </thead>
            <tbody>
              {listeClasses.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.nom}</strong>
                  </td>
                  <td>{c.niveau}</td>
                  <td>
                    <span className="badge bleu">{c.cycle}</span>
                  </td>
                  <td>{c.salle}</td>
                  <td>{c.professeurPrincipal}</td>
                  <td>{c.effectif}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
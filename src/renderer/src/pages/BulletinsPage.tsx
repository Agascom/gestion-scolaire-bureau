import { dossierBulletin } from '../data/mock'

export default function BulletinsPage(): JSX.Element {
  const b = dossierBulletin

  return (
    <div className="bloc-bulletin">
      <div className="en-tete-bulletin">
        <h1>Complexe Scolaire Notre-Dame de France — Libreville</h1>
        <p>Bulletin trimestriel — Rép. Gabonaise</p>
        <p>
          Élève : <strong>{b.eleve}</strong> · Matricule : {b.matricule} · Classe : {b.classe} · Année {b.annee}
        </p>
        <p>
          {b.trimestre} · Moyenne : <strong>{b.moyenneGenerale}</strong> · Rang : {b.rang} / {b.effectif} · Décision :
          {` ${b.conseil}`} · Mention : {b.mention}
        </p>
      </div>

      <div className="conteneur-table">
        <table>
          <thead>
            <tr>
              <th>Matière</th>
              <th>Coeff.</th>
              <th>Note 1</th>
              <th>Note 2</th>
              <th>Moyenne</th>
              <th>Appréciation</th>
            </tr>
          </thead>
          <tbody>
            {b.matieres.map((m) => (
              <tr key={m.matiere}>
                <td>{m.matiere}</td>
                <td>{m.coefficient}</td>
                <td className="montant">{m.note1}</td>
                <td className="montant">{m.note2}</td>
                <td className="montant">
                  <strong>{m.moyenne}</strong>
                </td>
                <td className="texte-secondaire">{m.appreciation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pied-bulletin">
        <div>
          <p className="texte-secondaire">Moyenne générale : <strong>{b.moyenneGenerale}</strong></p>
          <p className="texte-secondaire">Rang : <strong>{b.rang}</strong> sur {b.effectif}</p>
        </div>
        <div>
          <p className="texte-secondaire">Professeur principal : {b.professeurPrincipal}</p>
          <p className="texte-secondaire">Le Directeur, {b.directeur}</p>
        </div>
      </div>
    </div>
  )
}
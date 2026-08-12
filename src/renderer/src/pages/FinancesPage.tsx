import { listeEncaissements, listeDepenses, listePaie } from '../data/mock'
import { formaterMontant } from '../api/stockage'

export default function FinancesPage(): JSX.Element {
  const totalEncaissements = listeEncaissements.filter((e) => e.statut !== 'En attente').reduce((s, e) => s + e.montant, 0)
  const totalDepenses = listeDepenses.reduce((s, d) => s + d.montant, 0)
  const totalPaie = listePaie.reduce((s, p) => s + p.net, 0)
  const solde = totalEncaissements - totalDepenses - totalPaie

  return (
    <div>
      <div className="grille-indicateurs">
        <div className="indicateur">
          <div className="libelle">Encaissements (sept.)</div>
          <div className="valeur">{formaterMontant(totalEncaissements)}</div>
          <div className="sous-titre">toutes confusions incluses</div>
        </div>
        <div className="indicateur">
          <div className="libelle">Dépenses (sept.)</div>
          <div className="valeur">{formaterMontant(totalDepenses)}</div>
          <div className="sous-titre">4 écritures</div>
        </div>
        <div className="indicateur">
          <div className="libelle">Paie du mois</div>
          <div className="valeur">{formaterMontant(totalPaie)}</div>
          <div className="sous-titre">6 enseignants</div>
        </div>
        <div className="indicateur vert">
          <div className="libelle">Solde de caisse</div>
          <div className="valeur">{formaterMontant(solde)}</div>
          <div className="sous-titre">après paie</div>
        </div>
      </div>

      <div className="carte">
        <div className="carte-entete">
          <h2>Encaissements (FCFA)</h2>
        </div>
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
              {listeEncaissements.map((e) => (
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
      </div>

      <div className="carte">
        <div className="carte-entete">
          <h2>Dépenses (FCFA)</h2>
        </div>
        <div className="conteneur-table">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Nature</th>
                <th>Libellé</th>
                <th>Fournisseur</th>
                <th>Montant</th>
              </tr>
            </thead>
            <tbody>
              {listeDepenses.map((d) => (
                <tr key={d.id}>
                  <td>{d.date}</td>
                  <td>{d.nature}</td>
                  <td>{d.libelle}</td>
                  <td>{d.fournisseur}</td>
                  <td className="montant">{formaterMontant(d.montant)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="carte">
        <div className="carte-entete">
          <h2>Aperçu paie — Septembre 2025 (FCFA)</h2>
        </div>
        <div className="conteneur-table">
          <table>
            <thead>
              <tr>
                <th>Enseignant</th>
                <th>Base</th>
                <th>Primes</th>
                <th>Avances</th>
                <th>Retenues</th>
                <th>Net à payer</th>
              </tr>
            </thead>
            <tbody>
              {listePaie.map((p) => (
                <tr key={p.id}>
                  <td>{p.enseignant}</td>
                  <td className="montant">{formaterMontant(p.base)}</td>
                  <td className="montant">{formaterMontant(p.primes)}</td>
                  <td className="montant">{formaterMontant(p.avances)}</td>
                  <td className="montant">{formaterMontant(p.retenues)}</td>
                  <td className="montant">
                    <strong>{formaterMontant(p.net)}</strong>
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
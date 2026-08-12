import { formaterMontant } from '../api/stockage'
import { listeEncaissements } from '../data/mock'
import { useRessources, useDonnee, BandeauRessource } from '../api/hooks'
import {
  encaissementDepuisApi,
  type EncaissementApi,
  type Encaissement,
  type ResteApayerApi,
  type SituationFinanciereApi
} from '../api/types'

export default function FinancesPage(): JSX.Element {
  const situation = useDonnee<SituationFinanciereApi>('situation-financiere')
  const encaissements = useRessources<EncaissementApi, Encaissement>(
    'encaissements',
    listeEncaissements,
    encaissementDepuisApi
  )
  const restes = useRessources<ResteApayerApi>('restes-a-payer', [])

  const journal = situation.donnee?.journal
  const paie = situation.donnee?.paie

  const totalEncaissements = journal?.recettes ?? 0
  const totalDepenses = journal?.depenses ?? 0
  const totalPaie = paie?.paye ?? 0
  const solde = journal?.solde ?? 0

  const totalRestes = restes.donnees.reduce((s, r) => s + r.total_impaye, 0)

  return (
    <div>
      <BandeauRessource etat={situation.etat} />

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
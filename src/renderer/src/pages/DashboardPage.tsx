import { formaterMontant } from '../api/stockage'
import { listeEncaissements } from '../data/mock'
import { useRessources, useDonnee, BandeauRessource } from '../api/hooks'
import { encaissementDepuisApi, type EncaissementApi, type Encaissement, type RepertoireApi } from '../api/types'

interface Indicateur {
  libelle: string
  valeur: string
  sousTitre: string
  vert?: boolean
}

export default function DashboardPage(): JSX.Element {
  const encaissements = useRessources<EncaissementApi, Encaissement>(
    'encaissements?per_page=5',
    listeEncaissements,
    encaissementDepuisApi
  )
  const repertoire = useDonnee<RepertoireApi>('repertoire')

  const recettes = encaissements.donnees.reduce((s, e) => (e.statut !== 'En attente' ? s + e.montant : s), 0)
  const presence = 94 // taux simulé : 94% des inscrits présents ce jour

  const indicateurs: Indicateur[] = [
    {
      libelle: 'Effectif total',
      valeur: (repertoire.donnee?.effectifs ?? 0).toString(),
      sousTitre: 'Élèves inscrits'
    },
    {
      libelle: 'Enseignants',
      valeur: (repertoire.donnee?.enseignants ?? 0).toString(),
      sousTitre: 'Personnel enseignant'
    },
    {
      libelle: 'Derniers encaissements',
      valeur: formaterMontant(recettes),
      sousTitre: 'Sur les dernières lignes'
    },
    { libelle: 'Taux de présence', valeur: `${presence}%`, sousTitre: "Aujourd'hui", vert: true }
  ]

  return (
    <div>
      <BandeauRessource etat={repertoire.etat} />

      <div className="grille-indicateurs">
        {indicateurs.map((i) => (
          <div key={i.libelle} className={`indicateur${i.vert ? ' vert' : ''}`}>
            <div className="libelle">{i.libelle}</div>
            <div className="valeur">{i.valeur}</div>
            <div className="sous-titre">{i.sousTitre}</div>
          </div>
        ))}
      </div>

      <div className="carte">
        <div className="carte-entete">
          <h2>Derniers encaissements</h2>
          {encaissements.etat === 'chargement' && <span className="texte-secondaire">Chargement…</span>}
        </div>
        {encaissements.etat === 'hors-ligne' && <BandeauRessource etat="hors-ligne" />}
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
                  <th>Montant</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {encaissements.donnees.slice(0, 5).map((e) => (
                  <tr key={e.id}>
                    <td>{e.date}</td>
                    <td>{e.eleve}</td>
                    <td>{e.libelle}</td>
                    <td>{e.mode}</td>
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
    </div>
  )
}
import { listeEleves, listeEncaissements, listeEnseignants } from '../data/mock'
import { formaterMontant } from '../api/stockage'
import { client } from '../api/client'
import { useEffect, useState } from 'react'

interface Indicateur {
  libelle: string
  valeur: string
  sousTitre: string
  vert?: boolean
}

export default function DashboardPage(): JSX.Element {
  const [recent, setRecent] = useState<{ synchro: string } | null>(null)

  useEffect(() => {
    // En ligne, on peut interroger les états du serveur pour actualiser.
    void client
      .get<unknown>('etats/indicateurs')
      .then((r) => setRecent({ synchro: r.ok ? 'Synchronisé avec le serveur' : 'Données locales (hors connexion)' }))
  }, [])

  const effectifTotal = listeEleves.length
  const encaissementsMois = listeEncaissements.reduce((s, e) => (e.statut !== 'En attente' ? s + e.montant : s), 0)
  const presence = 94 // taux simulé : 94% des inscrits présents ce jour

  const indicateurs: Indicateur[] = [
    { libelle: 'Effectif total', valeur: effectifTotal.toString(), sousTitre: '2025-2026' },
    { libelle: 'Enseignants', valeur: listeEnseignants.length.toString(), sousTitre: 'dont 2 vacataires' },
    { libelle: 'Encaissements du mois', valeur: formaterMontant(encaissementsMois), sousTitre: 'Septembre 2025' },
    { libelle: 'Taux de présence', valeur: `${presence}%`, sousTitre: 'Aujourd\'hui', vert: true }
  ]

  return (
    <div>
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
          <span className="texte-secondaire">{recent?.synchro ?? 'Chargement…'}</span>
        </div>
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
              {listeEncaissements.slice(0, 5).map((e) => (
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
      </div>
    </div>
  )
}
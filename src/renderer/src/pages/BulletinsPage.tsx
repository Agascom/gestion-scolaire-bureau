import { useState } from 'react'
import { listeClasses } from '../data/mock'
import { client } from '../api/client'
import { useRessources, BandeauRessource, listeDe } from '../api/hooks'
import {
  classeDepuisApi,
  libelleStatut,
  type Classe,
  type ClasseApi,
  type AnneeAcademiqueApi,
  type TrimestreApi,
  type BulletinApi
} from '../api/types'

const repliClasses: Classe[] = listeClasses.map((c) => ({
  id: c.id,
  libelle: c.nom,
  section: c.cycle,
  niveau: c.niveau,
  effectif: c.effectif
}))

type AlertMessage = { type: 'succes' | 'erreur' | 'info'; texte: string } | null

export default function BulletinsPage(): JSX.Element {
  const [classeId, setClasseId] = useState('')
  const [trimestreId, setTrimestreId] = useState('')
  const [bulletins, setBulletins] = useState<BulletinApi[]>([])
  const [generant, setGenerant] = useState(false)
  const [message, setMessage] = useState<AlertMessage>(null)

  const classes = useRessources<ClasseApi, Classe>('classes', repliClasses, classeDepuisApi)
  const annees = useRessources<AnneeAcademiqueApi>('annees-academiques', [])

  const trimestres: TrimestreApi[] = annees.donnees.flatMap((a) => a.trimestres ?? [])

  async function generer(): Promise<void> {
    if (!classeId || !trimestreId) {
      setMessage({ type: 'erreur', texte: 'Choisissez une classe et un trimestre.' })
      return
    }
    setGenerant(true)
    setMessage(null)

    const reponse = await client.post<unknown>('bulletins/generer-classe', {
      classe_id: Number(classeId),
      trimestre_id: Number(trimestreId)
    })

    setGenerant(false)
    if (reponse.ok) {
      const lignes = listeDe<BulletinApi>(reponse.donnees)
      setBulletins(lignes)
      setMessage({ type: 'succes', texte: `${lignes.length} bulletin(s) généré(s).` })
    } else {
      setMessage({ type: 'erreur', texte: reponse.erreur ?? 'Génération impossible.' })
    }
  }

  async function publier(id: number): Promise<void> {
    const reponse = await client.post(`bulletins/${id}/publier`, {})
    if (reponse.ok) {
      setBulletins((prev) => prev.map((b) => (b.id === id ? { ...b, statut: 'publie' } : b)))
      setMessage({ type: 'succes', texte: 'Bulletin publié.' })
    } else {
      setMessage({ type: 'erreur', texte: reponse.erreur ?? 'Publication impossible.' })
    }
  }

  return (
    <div>
      <div className="carte">
        <div className="carte-entete">
          <h2>Génération des bulletins</h2>
        </div>
        <BandeauRessource etat={classes.etat} />
        <div className="formulaire">
          <div className="champ">
            <label>Classe</label>
            <select value={classeId} onChange={(e) => setClasseId(e.target.value)}>
              <option value="">Choisir…</option>
              {classes.donnees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.libelle}
                </option>
              ))}
            </select>
          </div>
          <div className="champ">
            <label>Trimestre</label>
            <select value={trimestreId} onChange={(e) => setTrimestreId(e.target.value)}>
              <option value="">Choisir…</option>
              {trimestres.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.libelle}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="barre-actions" style={{ marginTop: 12, marginBottom: 0 }}>
          <button className="btn vert" disabled={generant} onClick={() => void generer()}>
            {generant ? 'Génération…' : 'Générer les bulletins'}
          </button>
        </div>
      </div>

      {message && <div className={`alert ${message.type}`} style={{ marginBottom: 12 }}>{message.texte}</div>}

      <div className="carte">
        <div className="carte-entete">
          <h2>Bulletins générés</h2>
        </div>
        {bulletins.length === 0 ? (
          <p className="texte-secondaire">
            Aucun bulletin généré pour le moment. Sélectionnez une classe et un trimestre puis cliquez sur « Générer ».
          </p>
        ) : (
          <div className="conteneur-table">
            <table>
              <thead>
                <tr>
                  <th>Élève</th>
                  <th>Matricule</th>
                  <th>Classe</th>
                  <th>Moyenne</th>
                  <th>Rang</th>
                  <th>Mention</th>
                  <th>Statut</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {bulletins.map((b) => (
                  <tr key={b.id}>
                    <td>{b.eleve?.nom ?? '—'}</td>
                    <td className="montant">{b.eleve?.matricule ?? ''}</td>
                    <td>{b.classe ?? ''}</td>
                    <td className="montant">
                      <strong>{b.moyenne_generale ?? '—'}</strong>
                    </td>
                    <td className="montant">{b.rang ?? '—'}</td>
                    <td>{b.mention ?? '—'}</td>
                    <td>
                      <span className={`badge ${b.statut === 'publie' ? 'vert' : 'orange'}`}>
                        {libelleStatut(b.statut)}
                      </span>
                    </td>
                    <td>
                      <button className="btn secondaire" disabled={b.statut === 'publie'} onClick={() => void publier(b.id)}>
                        Publier
                      </button>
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
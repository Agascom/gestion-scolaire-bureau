import { useState, useEffect } from 'react'
import { listeClasses, listeMatiere } from '../data/mock'
import { client } from '../api/client'
import { useRessources, useDonnee, BandeauRessource } from '../api/hooks'
import {
  classeDepuisApi,
  matiereDepuisApi,
  libelleStatut,
  type Classe,
  type Matiere,
  type ClasseApi,
  type MatiereApi,
  type EvaluationApi,
  type AnneeAcademiqueApi,
  type TrimestreApi,
  type DetailEvaluationApi
} from '../api/types'

const repliClasses: Classe[] = listeClasses.map((c) => ({
  id: c.id,
  libelle: c.nom,
  section: c.cycle,
  niveau: c.niveau,
  effectif: c.effectif
}))

const repliMatieres: Matiere[] = listeMatiere.map((m, i) => ({
  id: i + 1,
  nom: m.nom,
  abreviation: '',
  coefficient: m.coefficient
}))

const TYPES = ['interrogation', 'devoir', 'composition', 'examen']

type AlertMessage = { type: 'succes' | 'info' | 'erreur'; texte: string } | null

export default function NotesSaisiePage(): JSX.Element {
  const [classeId, setClasseId] = useState<string>('')
  const [matiereId, setMatiereId] = useState<string>('')
  const [trimestreId, setTrimestreId] = useState<string>('')
  const [typeEval, setTypeEval] = useState('devoir')
  const [noteSur, setNoteSur] = useState('20')
  const [evaluationId, setEvaluationId] = useState<string>('')
  const [notes, setNotes] = useState<Record<string, { note: string; appreciation: string }>>({})
  const [message, setMessage] = useState<AlertMessage>(null)
  const [creation, setCreation] = useState(false)
  const [sauvegarde, setSauvegarde] = useState(false)

  const classes = useRessources<ClasseApi, Classe>('classes', repliClasses, classeDepuisApi)
  const matieres = useRessources<MatiereApi, Matiere>('matieres', repliMatieres, matiereDepuisApi)
  const annees = useRessources<AnneeAcademiqueApi>('annees-academiques', [])

  const evalParams = new URLSearchParams()
  if (classeId) evalParams.set('classe_id', classeId)
  if (matiereId) evalParams.set('matiere_id', matiereId)
  if (typeEval) evalParams.set('type', typeEval)
  const cheminEvaluations = `evaluations?${evalParams.toString()}`
  const evaluations = useRessources<EvaluationApi>(cheminEvaluations, [], (brut) => brut)

  const detail = useDonnee<DetailEvaluationApi>(evaluationId ? `evaluations/${evaluationId}` : '')

  const trimestres: TrimestreApi[] = annees.donnees.flatMap((a) => a.trimestres ?? [])
  const trimestreParDefaut = trimestres[0]?.id

  useEffect(() => {
    if (trimestreParDefaut && !trimestreId) {
      setTrimestreId(String(trimestreParDefaut))
    }
  }, [trimestreParDefaut, trimestreId])

  useEffect(() => {
    if (detail.donnee) {
      const base: Record<string, { note: string; appreciation: string }> = {}
      for (const el of detail.donnee.eleves) {
        base[String(el.eleve_id)] = {
          note: el.note != null ? String(el.note) : '',
          appreciation: el.appreciation ?? ''
        }
      }
      setNotes(base)
    }
  }, [detail.donnee])

  const evaluationSelectionnee = detail.donnee ? detail.donnee.evaluation : null

  async function creerEvaluation(): Promise<void> {
    setCreation(true)
    setMessage(null)
    const classe = classes.donnees.find((c) => String(c.id) === classeId)
    const matiere = matieres.donnees.find((m) => String(m.id) === matiereId)

    const reponse = await client.post<EvaluationApi>('evaluations', {
      classe_id: Number(classeId),
      matiere_id: Number(matiereId),
      trimestre_id: Number(trimestreId),
      type: typeEval,
      libelle: `${libelleStatut(typeEval)} — ${matiere?.nom ?? ''} (${classe?.libelle ?? ''})`,
      date_evaluation: new Date().toISOString().slice(0, 10),
      note_sur: Number(noteSur) || 20
    })

    setCreation(false)
    if (reponse.ok && reponse.donnees) {
      setEvaluationId(String(reponse.donnees.id))
      evaluations.recharger()
      setMessage({ type: 'succes', texte: `Évaluation « ${reponse.donnees.libelle} » créée.` })
    } else {
      setMessage({ type: 'erreur', texte: reponse.erreur ?? "L'évaluation n'a pas pu être créée." })
    }
  }

  async function enregistrerNotes(): Promise<void> {
    if (!evaluationId) return
    setSauvegarde(true)
    const lignes = Object.entries(notes)
      .filter(([, v]) => v.note !== '')
      .map(([id, v]) => ({
        eleve_id: Number(id),
        note: Math.max(0, Math.min(Number(noteSur) || 20, Number(v.note) || 0)),
        appreciation: v.appreciation || null
      }))

    const reponse = await client.post(`evaluations/${evaluationId}/notes`, { notes: lignes })
    setSauvegarde(false)
    setMessage({
      type: reponse.ok ? 'succes' : 'erreur',
      texte: reponse.ok ? `${lignes.length} note(s) enregistrée(s).` : (reponse.erreur ?? "Saisie refusée (évaluation publiée ?).")
    })
    detail.recharger()
  }

  async function basculerPublication(): Promise<void> {
    if (!evaluationId || !evaluationSelectionnee) return
    const action = evaluationSelectionnee.publiee ? 'deverrouiller' : 'publier'
    const reponse = await client.post(`evaluations/${evaluationId}/${action}`, {})
    setMessage({
      type: reponse.ok ? 'succes' : 'erreur',
      texte: reponse.ok
        ? evaluationSelectionnee.publiee
          ? 'Évaluation rouverte (saisie possible).'
          : 'Évaluation publiée.'
        : (reponse.erreur ?? 'Action impossible.')
    })
    detail.recharger()
  }

  return (
    <div>
      <div className="carte">
        <div className="carte-entete">
          <h2>Saisie des notes par évaluation</h2>
        </div>
        <BandeauRessource etat={classes.etat} />
        <div className="formulaire">
          <div className="champ">
            <label>Classe</label>
            <select value={classeId} onChange={(e) => { setClasseId(e.target.value); setEvaluationId('') }}>
              <option value="">Choisir…</option>
              {classes.donnees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.libelle}
                </option>
              ))}
            </select>
          </div>
          <div className="champ">
            <label>Matière</label>
            <select value={matiereId} onChange={(e) => { setMatiereId(e.target.value); setEvaluationId('') }}>
              <option value="">Choisir…</option>
              {matieres.donnees.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nom} {m.coefficient > 0 ? `(coef ${m.coefficient})` : ''}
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
          <div className="champ">
            <label>Type d'évaluation</label>
            <select value={typeEval} onChange={(e) => { setTypeEval(e.target.value); setEvaluationId('') }}>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {libelleStatut(t)}
                </option>
              ))}
            </select>
          </div>
          <div className="champ">
            <label>Note sur</label>
            <input
              type="number"
              min={1}
              max={100}
              value={noteSur}
              onChange={(e) => setNoteSur(e.target.value)}
            />
          </div>
        </div>
        <div className="barre-actions" style={{ marginTop: 12, marginBottom: 0 }}>
          <button className="btn vert" disabled={!classeId || !matiereId || !trimestreId || creation} onClick={() => void creerEvaluation()}>
            {creation ? 'Création…' : 'Créer l\'évaluation'}
          </button>
        </div>
      </div>

      <div className="carte">
        <div className="carte-entete">
          <h2>Évaluations ({typeEval ? libelleStatut(typeEval) : ''})</h2>
          {evaluations.etat === 'chargement' && <span className="texte-secondaire">Chargement…</span>}
        </div>
        {evaluations.donnees.length === 0 ? (
          <p className="texte-secondaire">Aucune évaluation pour les filtres choisis.</p>
        ) : (
          <div className="conteneur-table">
            <table>
              <thead>
                <tr>
                  <th>Libellé</th>
                  <th>Matière</th>
                  <th>Date</th>
                  <th>Note sur</th>
                  <th>Statut</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {evaluations.donnees.map((ev: EvaluationApi) => (
                  <tr key={ev.id}>
                    <td>{ev.libelle}</td>
                    <td>{ev.matiere?.libelle ?? ''}</td>
                    <td>{ev.date_evaluation}</td>
                    <td className="montant">{ev.note_sur}</td>
                    <td>
                      <span className={`badge ${ev.publiee ? 'vert' : 'orange'}`}>
                        {ev.publiee ? 'Publiée' : 'Brouillon'}
                      </span>
                    </td>
                    <td>
                      <button className="btn secondaire" onClick={() => setEvaluationId(String(ev.id))}>
                        Saisir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {message && <div className={`alert ${message.type}`} style={{ marginBottom: 12 }}>{message.texte}</div>}

      {detail.donnee && (
        <div className="carte">
          <div className="carte-entete">
            <h2>
              Saisie — {evaluationSelectionnee?.libelle} · {detail.donnee.eleves.length} élève(s)
            </h2>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn vert" disabled={sauvegarde} onClick={() => void enregistrerNotes()}>
                {sauvegarde ? 'Enregistrement…' : 'Enregistrer les notes'}
              </button>
              <button className="btn secondaire" onClick={() => void basculerPublication()}>
                {evaluationSelectionnee?.publiee ? 'Déverrouiller' : 'Publier'}
              </button>
            </div>
          </div>
          <div className="conteneur-table">
            <table>
              <thead>
                <tr>
                  <th>Élève</th>
                  <th>Matricule</th>
                  <th>Note (/{evaluationSelectionnee?.note_sur ?? 20})</th>
                  <th>Appréciation</th>
                </tr>
              </thead>
              <tbody>
                {detail.donnee.eleves.map((el) => (
                  <tr key={el.eleve_id}>
                    <td>{el.nom}</td>
                    <td className="montant">{el.matricule}</td>
                    <td>
                      <input
                        className="saisie-note"
                        type="number"
                        min={0}
                        max={evaluationSelectionnee?.note_sur ?? 20}
                        step={0.25}
                        value={notes[String(el.eleve_id)]?.note ?? ''}
                        onChange={(e) =>
                          setNotes((prev) => ({
                            ...prev,
                            [String(el.eleve_id)]: {
                              note: e.target.value,
                              appreciation: prev[String(el.eleve_id)]?.appreciation ?? ''
                            }
                          }))
                        }
                        placeholder="/20"
                      />
                    </td>
                    <td>
                      <input
                        style={{ width: '100%', padding: '6px 8px', border: '1px solid var(--couleur-bordure)', borderRadius: 6, fontSize: 13 }}
                        value={notes[String(el.eleve_id)]?.appreciation ?? ''}
                        onChange={(e) =>
                          setNotes((prev) => ({
                            ...prev,
                            [String(el.eleve_id)]: {
                              note: prev[String(el.eleve_id)]?.note ?? '',
                              appreciation: e.target.value
                            }
                          }))
                        }
                        placeholder="Appréciation…"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
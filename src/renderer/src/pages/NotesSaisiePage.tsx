import { useState } from 'react'
import { notesSaisieMock, listeMatiere, listeClasses } from '../data/mock'
import type { NoteEleve } from '../data/mock'
import { enregistrerOperation } from '../offline/queue'

export default function NotesSaisiePage(): JSX.Element {
  const [classe, setClasse] = useState('6e A')
  const [matiere, setMatiere] = useState('Maths')
  const [evaluation, setEvaluation] = useState('Devoir')
  const [eleves, setEleves] = useState<NoteEleve[]>(() =>
    notesSaisieMock.map((e) => ({
      ...e,
      notes: Object.fromEntries(listeMatiere.map((m) => [m.nom, null])) as Record<string, number | null>
    }))
  )
  const [message, setMessage] = useState<{ type: 'succes' | 'info' | 'erreur'; texte: string } | null>(null)

  function changerNote(nom: string, prenom: string, valeur: string): void {
    const note = valeur === '' ? null : Math.max(0, Math.min(20, Number(valeur)))
    setEleves((prev) =>
      prev.map((e) =>
        e.nom === nom && e.prenom === prenom ? { ...e, notes: { ...e.notes, [matiere]: note } } : e
      )
    )
  }

  function enregistrer(): void {
    const avecNote = eleves.map((e) => ({ ...e, note: e.notes[matiere] }))
    const operation = enregistrerOperation({
      chemin: 'notes/saisie',
      methode: 'POST',
      corps: {
        classe,
        matiere,
        evaluation,
        annee: '2025-2026',
        periode: 'T1',
        notes: avecNote.map((n) => ({ eleve: `${n.nom} ${n.prenom}`, note: n.note }))
      }
    })
    setMessage({
      type: navigator.onLine ? 'succes' : 'info',
      texte:
        navigator.onLine
          ? `Notes enregistrées (opération ${operation.id}).`
          : `Notes mises en file hors-ligne (${operation.id}). Synchronisation à la reconnexion.`
    })
  }

  return (
    <div>
      <div className="carte">
        <div className="carte-entete">
          <h2>Saisie en masse — {classe} / {matiere}</h2>
        </div>
        <div className="formulaire">
          <div className="champ">
            <label>Classe</label>
            <select value={classe} onChange={(e) => setClasse(e.target.value)}>
              {listeClasses.filter((c) => c.cycle === 'Collège').map((c) => (
                <option key={c.id} value={c.nom}>
                  {c.nom}
                </option>
              ))}
            </select>
          </div>
          <div className="champ">
            <label>Matière</label>
            <select value={matiere} onChange={(e) => setMatiere(e.target.value)}>
              {listeMatiere.map((m) => (
                <option key={m.nom} value={m.nom}>
                  {m.nom} (coef {m.coefficient})
                </option>
              ))}
            </select>
          </div>
          <div className="champ">
            <label>Type d'évaluation</label>
            <select value={evaluation} onChange={(e) => setEvaluation(e.target.value)}>
              <option>Interrogation</option>
              <option>Devoir</option>
              <option>Composition</option>
              <option>Examen</option>
            </select>
          </div>
        </div>
      </div>

      <div className="carte">
        <div className="carte-entete">
          <h2>Notes (sur /20)</h2>
          <button className="btn vert" onClick={enregistrer}>
            Enregistrer dans la file
          </button>
        </div>
        {message && <div className={`alert ${message.type}`} style={{ marginBottom: 12 }}>{message.texte}</div>}
        <div className="conteneur-table">
          <table>
            <thead>
              <tr>
                <th>Élève</th>
                {listeMatiere.map((m) => (
                  <th key={m.nom}>{m.nom}</th>
                ))}
                <th>{matiere} (édition)</th>
              </tr>
            </thead>
            <tbody>
              {eleves.map((e) => (
                <tr key={`${e.nom}${e.prenom}`}>
                  <td>
                    {e.prenom} {e.nom}
                  </td>
                  {listeMatiere.map((m) => (
                    <td key={m.nom} className="montant">
                      {e.notes[m.nom] ?? '—'}
                    </td>
                  ))}
                  <td>
                    <input
                      className="saisie-note"
                      type="number"
                      min={0}
                      max={20}
                      step={0.25}
                      value={e.notes[matiere] ?? ''}
                      onChange={(ev) => changerNote(e.nom, e.prenom, ev.target.value)}
                      placeholder="/20"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="texte-secondaire" style={{ marginTop: 12, fontSize: 12 }}>
          La saisie est stockée localement. La ligne « {matiere} (édition) » est celle où l'on tape la note courante.
        </p>
      </div>
    </div>
  )
}
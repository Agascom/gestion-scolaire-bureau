import { useState } from 'react'
import { Plus, Pencil } from 'lucide-react'
import { listeClasses } from '../data/mock'
import { useRessources, useDonnee, BandeauRessource } from '../api/hooks'
import { client } from '../api/client'
import {
  classeDepuisApi,
  type ClasseApi,
  type Classe,
  type RepertoireApi
} from '../api/types'
import Modal from '../components/Modal'

const repliClasses: Classe[] = listeClasses.map((c) => ({
  id: c.id,
  libelle: c.nom,
  section: c.cycle,
  niveau: c.niveau,
  effectif: c.effectif
}))

type AlertMessage = { type: 'succes' | 'erreur' | 'info'; texte: string } | null

export default function ClassesPage(): JSX.Element {
  const classes = useRessources<ClasseApi, Classe>('classes', repliClasses, classeDepuisApi)
  const repertoire = useDonnee<RepertoireApi>('repertoire')

  const [modalOuvert, setModalOuvert] = useState(false)
  const [edition, setEdition] = useState<Classe | null>(null)
  const [libelle, setLibelle] = useState('')
  const [niveau, setNiveau] = useState('')
  const [section, setSection] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [alerte, setAlerte] = useState<AlertMessage>(null)

  const niveauxParLibelle = new Map<string, string>()
  for (const c of repertoire.donnee?.classes ?? []) {
    if (c.libelle && typeof c.niveau === 'object' && c.niveau) {
      niveauxParLibelle.set(c.libelle, c.niveau.libelle)
    }
  }

  const niveaux: { id: number; libelle: string }[] = []
  const vus = new Set<number>()
  for (const c of repertoire.donnee?.classes ?? []) {
    if (typeof c.niveau === 'object' && c.niveau && c.niveau.id && !vus.has(c.niveau.id)) {
      vus.add(c.niveau.id)
      niveaux.push({ id: c.niveau.id, libelle: c.niveau.libelle })
    }
  }

  const lignes = classes.donnees.map((c) => ({
    ...c,
    niveau: niveauxParLibelle.get(c.libelle) ?? c.niveau
  }))

  const effectifTotal = lignes.reduce((s, c) => s + c.effectif, 0)

  function ouvrirCreation(): void {
    setEdition(null)
    setLibelle('')
    setNiveau(niveaux[0]?.id.toString() ?? '')
    setSection('')
    setModalOuvert(true)
  }

  function ouvrirEdition(c: Classe): void {
    setEdition(c)
    setLibelle(c.libelle)
    const correspondant = niveaux.find((n) => n.libelle === c.niveau)
    setNiveau(correspondant?.id.toString() ?? '')
    setSection(c.section)
    setModalOuvert(true)
  }

  async function soumettre(): Promise<void> {
    if (!libelle.trim() || !niveau) {
      setAlerte({ type: 'erreur', texte: 'Le libellé et le niveau sont obligatoires.' })
      return
    }
    setEnvoi(true)
    try {
      const corps: Record<string, unknown> = {
        libelle: libelle.trim(),
        niveau_id: Number(niveau),
        section: section || null
      }
      const reponse = edition
        ? await client.put(`classes/${edition.id}`, corps)
        : await client.post('classes', corps)

      if (reponse.ok) {
        setAlerte({
          type: reponse.statut === 0 ? 'info' : 'succes',
          texte:
            reponse.statut === 0
              ? 'Opération mise en file — sera synchronisée en ligne.'
              : edition
                ? `Classe « ${libelle} » mise à jour.`
                : `Classe « ${libelle} » créée.`
        })
        setModalOuvert(false)
        classes.recharger()
        repertoire.recharger()
      } else {
        setAlerte({ type: 'erreur', texte: reponse.erreur ?? "L'opération a échoué." })
      }
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <div>
      <div className="barre-actions">
        <button className="btn vert" onClick={ouvrirCreation}>
          <Plus className="w-4 h-4" /> Nouvelle classe
        </button>
        <span className="texte-secondaire">{effectifTotal} élève(s) réparti(s) · {lignes.length} classe(s)</span>
      </div>

      {alerte && (
        <div className="carte" style={{ background: 'transparent', border: 'none', boxShadow: 'none', padding: 0 }}>
          <div className={`alert ${alerte.type}`}>{alerte.texte}</div>
        </div>
      )}

      <div className="carte">
        <div className="carte-entete">
          <h2>Classes de l'année en cours</h2>
          <span className="texte-secondaire">{effectifTotal} élève(s) réparti(s)</span>
        </div>
        <BandeauRessource etat={classes.etat} />
        <div className="conteneur-table">
          <table>
            <thead>
              <tr>
                <th>Classe</th>
                <th>Niveau</th>
                <th>Section</th>
                <th>Effectif</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {lignes.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.libelle}</strong>
                  </td>
                  <td>{c.niveau}</td>
                  <td>
                    {c.section ? <span className="badge bleu">{c.section}</span> : '—'}
                  </td>
                  <td>{c.effectif}</td>
                  <td>
                    <div className="actions-ligne">
                      <button className="btn-icone" title="Modifier la classe" onClick={() => ouvrirEdition(c)}>
                        <Pencil className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOuvert && (
        <Modal
          titre={edition ? `Modifier — ${edition.libelle}` : 'Nouvelle classe'}
          onFermer={() => setModalOuvert(false)}
        >
          <div className="formulaire">
            <div className="champ" style={{ gridColumn: '1 / -1' }}>
              <label>Libellé de la classe</label>
              <input value={libelle} onChange={(e) => setLibelle(e.target.value)} placeholder="Ex : 6e B, CP2…" />
            </div>
            <div className="champ" style={{ gridColumn: '1 / -1' }}>
              <label>Niveau</label>
              <select value={niveau} onChange={(e) => setNiveau(e.target.value)}>
                {niveaux.map((n) => (
                  <option key={n.id} value={n.id.toString()}>
                    {n.libelle}
                  </option>
                ))}
              </select>
            </div>
            <div className="champ" style={{ gridColumn: '1 / -1' }}>
              <label>Section (optionnel)</label>
              <input value={section} onChange={(e) => setSection(e.target.value)} placeholder="Ex : Collège, Lycée général…" />
            </div>
          </div>
          <div className="actions-modale">
            <button className="btn secondaire" onClick={() => setModalOuvert(false)} disabled={envoi}>
              Annuler
            </button>
            <button className="btn vert" onClick={() => void soumettre()} disabled={envoi}>
              {envoi ? 'Enregistrement…' : edition ? 'Enregistrer les modifications' : 'Créer la classe'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
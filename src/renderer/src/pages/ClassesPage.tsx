import { listeClasses } from '../data/mock'
import { useRessources, useDonnee, BandeauRessource } from '../api/hooks'
import {
  classeDepuisApi,
  type ClasseApi,
  type Classe,
  type RepertoireApi
} from '../api/types'

const repliClasses: Classe[] = listeClasses.map((c) => ({
  id: c.id,
  libelle: c.nom,
  section: c.cycle,
  niveau: c.niveau,
  effectif: c.effectif
}))

export default function ClassesPage(): JSX.Element {
  const classes = useRessources<ClasseApi, Classe>('classes', repliClasses, classeDepuisApi)
  const repertoire = useDonnee<RepertoireApi>('repertoire')

  const niveauxParLibelle = new Map<string, string>()
  for (const c of repertoire.donnee?.classes ?? []) {
    if (c.libelle && typeof c.niveau === 'object' && c.niveau) {
      niveauxParLibelle.set(c.libelle, c.niveau.libelle)
    }
  }

  const lignes = classes.donnees.map((c) => ({
    ...c,
    niveau: niveauxParLibelle.get(c.libelle) ?? c.niveau
  }))

  const effectifTotal = lignes.reduce((s, c) => s + c.effectif, 0)

  return (
    <div>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
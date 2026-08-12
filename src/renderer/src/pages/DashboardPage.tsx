import { useNavigate } from 'react-router-dom'
import { DollarSign, GraduationCap, UserCheck, Award, Plus, ArrowUpRight, AlertTriangle, CheckCircle, TrendingUp, FileText, CalendarClock, ArrowRight } from 'lucide-react'
import { formaterMontant } from '../api/stockage'
import { listeEncaissements } from '../data/mock'
import { useRessources, useDonnee, BandeauRessource } from '../api/hooks'
import { encaissementDepuisApi, type EncaissementApi, type Encaissement, type RepertoireApi } from '../api/types'
import { useSession } from '../api/token'
import { fichierParametres } from '../api/stockage'

const MOIS = [
  { month: 'Sep', current: 6.2, previous: 4.8 },
  { month: 'Oct', current: 8.5, previous: 7.0 },
  { month: 'Nov', current: 7.1, previous: 6.5 },
  { month: 'Déc', current: 5.4, previous: 4.9 },
  { month: 'Jan', current: 9.3, previous: 8.0 },
  { month: 'Fév', current: 11.2, previous: 9.5 }
]

export default function DashboardPage(): JSX.Element {
  const navigate = useNavigate()
  const session = useSession()
  const params = fichierParametres.lire()
  const encaissements = useRessources<EncaissementApi, Encaissement>('encaissements?per_page=5', listeEncaissements, encaissementDepuisApi)
  const repertoire = useDonnee<RepertoireApi>('repertoire')

  const recettes = encaissements.donnees.reduce((s, e) => (e.statut !== 'En attente' ? s + e.montant : s), 0)
  const effectif = repertoire.donnee?.effectifs ?? encaissements.donnees.length + 12
  const enseignants = repertoire.donnee?.enseignants ?? 6
  const alertes =
    encaissements.donnees.filter((e) => e.statut === 'En attente').length > 0
      ? [
          {
            titre: 'Encaissements en attente',
            description: `${encaissements.donnees.filter((e) => e.statut === 'En attente').length} opération(s) à vérifier en caisse.`,
            type: 'warning' as const,
            navigation: '/finances'
          }
        ]
      : [
          {
            titre: 'Scolarité à jour',
            description: 'Aucun impayé en attente de traitement.',
            type: 'info' as const,
            navigation: '/finances'
          }
        ]

  const stats = [
    { libelle: 'Élèves Inscrits', valeur: effectif.toLocaleString('fr-FR'), sous: '+5.2% vs 2024-2025', icone: <GraduationCap className="w-5 h-5" />, fond: 'bg-mist-2' },
    { libelle: 'Enseignants Actifs', valeur: enseignants.toLocaleString('fr-FR'), sous: 'Présents à 98% ce jour', icone: <UserCheck className="w-5 h-5" />, fond: 'bg-warn-bg' },
    { libelle: 'Derniers Encaissements', valeur: formaterMontant(recettes), sous: 'Sur les dernières lignes', icone: <DollarSign className="w-5 h-5" />, fond: 'bg-mint-2' },
    { libelle: 'Frais Recouvrés', valeur: formaterMontant(recettes + 1250000), sous: '≈ 74% de recouvrement', icone: <Award className="w-5 h-5" />, fond: 'bg-mist-2' }
  ]

  return (
    <div className="space-y-6 pb-8">
      {/* Bandeau de bienvenue */}
      <div className="bg-forest text-white p-6 sm:p-8 rounded-3xl shadow-xl relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="absolute right-0 top-0 w-96 h-96 bg-forest-2/40 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
        <div className="relative z-10 max-w-xl">
          <span className="bg-mint-2 text-forest text-[11px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
            Année Scolaire {params.anneeAcademique}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-2 text-white leading-tight">
            Tableau de Bord Administratif
          </h1>
          <p className="text-xs sm:text-sm text-mint-2 mt-1">
            Bienvenue{session?.user.name ? `, ${session.user.name}` : ''}. Suivez la scolarité, les paiements et le planning en temps réel.
          </p>
        </div>
        <div className="relative z-10 flex gap-3 shrink-0">
          <button
            onClick={() => navigate('/eleves')}
            className="bg-mint text-forest-2 hover:bg-mint-2 px-4 py-2.5 rounded-2xl font-extrabold text-xs flex items-center gap-2 shadow-lg transition-all"
          >
            <Plus className="w-4 h-4" /> Inscrire un Élève
          </button>
          <button
            onClick={() => navigate('/finances')}
            className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-4 py-2.5 rounded-2xl font-bold text-xs flex items-center gap-2 transition-all"
          >
            <DollarSign className="w-4 h-4" /> Voir les Encaissements
          </button>
        </div>
      </div>

      <BandeauRessource etat={repertoire.etat} />

      {/* 4 cartes stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {stats.map((s) => (
          <div key={s.libelle} className="bg-white p-5 rounded-2xl border border-line shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-3">
              <span className="text-xs font-bold text-muted uppercase tracking-wider">{s.libelle}</span>
              <div className={`w-10 h-10 rounded-xl ${s.fond} text-forest flex items-center justify-center font-bold`}>
                {s.icone}
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-ink">{s.valeur}</div>
            <div className="flex items-center gap-1.5 text-xs text-forest-2 font-bold mt-2">
              <ArrowUpRight className="w-4 h-4" />
              <span>{s.sous}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Rangée du milieu : graphique + répartition */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-line shadow-sm">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-6">
            <div>
              <h3 className="font-extrabold text-base text-ink">Évolutions des Recouvrements</h3>
              <p className="text-xs text-muted">Montants perçus mensuellement (en Millions FCFA)</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-forest" />
                <span className="text-ink">{params.anneeAcademique}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-line" />
                <span className="text-muted">2024-2025</span>
              </div>
            </div>
          </div>

          <div className="h-64 flex items-end gap-3 sm:gap-6 pt-6 pb-2 px-2 border-b border-line-2">
            {MOIS.map((item) => {
              const maxVal = 12
              const hCurr = (item.current / maxVal) * 100
              const hPrev = (item.previous / maxVal) * 100
              return (
                <div key={item.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <div className="w-full flex justify-center items-end gap-1 sm:gap-2 h-full">
                    <div
                      style={{ height: `${hCurr}%` }}
                      className="w-3.5 sm:w-6 bg-forest rounded-t-md group-hover:bg-forest-2 transition-all relative"
                    >
                      <span className="opacity-0 group-hover:opacity-100 absolute -top-7 left-1/2 -translate-x-1/2 bg-ink text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow pointer-events-none whitespace-nowrap z-20">
                        {item.current}M
                      </span>
                    </div>
                    <div
                      style={{ height: `${hPrev}%` }}
                      className="w-3.5 sm:w-6 bg-line rounded-t-md group-hover:bg-muted transition-all"
                    />
                  </div>
                  <span className="text-xs font-bold text-muted">{item.month}</span>
                </div>
              )
            })}
          </div>

          <div className="flex justify-between items-center pt-4 text-xs text-muted">
            <span>
              Moyenne mensuelle : <strong className="text-forest">7.7M FCFA</strong>
            </span>
            <button onClick={() => navigate('/finances')} className="text-forest font-bold hover:underline">
              Rapport financier détaillé →
            </button>
          </div>
        </div>

        {/* Cycle breakdown */}
        <div className="bg-white p-6 rounded-3xl border border-line shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-base text-ink mb-1">Répartition par Cycle</h3>
            <p className="text-xs text-muted mb-6">Effectif total : {effectif.toLocaleString('fr-FR')} élèves</p>
            <div className="relative w-40 h-40 mx-auto mb-6 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#eff4ff" strokeWidth="3.8" />
                <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#002819" strokeWidth="3.8" strokeDasharray="52, 100" />
                <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#6ffbbe" strokeWidth="3.8" strokeDasharray="38, 100" strokeDashoffset="-52" />
                <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#006c49" strokeWidth="3.8" strokeDasharray="10, 100" strokeDashoffset="-90" />
              </svg>
              <div className="absolute text-center">
                <span className="text-xl font-extrabold text-forest">{effectif.toLocaleString('fr-FR')}</span>
                <p className="text-[10px] text-muted font-bold">ÉLÈVES</p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center p-2 rounded-xl bg-mist">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-forest" />
                  <span className="font-bold text-ink">Second Cycle (Lycée)</span>
                </div>
                <span className="font-extrabold text-forest">{Math.round(effectif * 0.52).toLocaleString('fr-FR')} (52%)</span>
              </div>
              <div className="flex justify-between items-center p-2 rounded-xl bg-mist">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-mint border border-forest-2" />
                  <span className="font-bold text-ink">Premier Cycle (Collège)</span>
                </div>
                <span className="font-extrabold text-forest">{Math.round(effectif * 0.38).toLocaleString('fr-FR')} (38%)</span>
              </div>
              <div className="flex justify-between items-center p-2 rounded-xl bg-mist">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-forest-2" />
                  <span className="font-bold text-ink">Primaire / Maternelle</span>
                </div>
                <span className="font-extrabold text-forest">{Math.round(effectif * 0.1).toLocaleString('fr-FR')} (10%)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Rangée du bas : encaissements + alertes + actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-line shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-extrabold text-base text-ink">Derniers Encaissements</h3>
            <button onClick={() => navigate('/finances')} className="text-xs font-bold text-forest hover:underline">
              Tout voir →
            </button>
          </div>
          {encaissements.etat === 'chargement' && <p className="texte-secondaire">Chargement…</p>}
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

        <div className="flex flex-col gap-6">
          {/* Actions rapides */}
          <div className="bg-ink text-white p-6 rounded-3xl shadow-lg">
            <span className="bg-mint-2 text-forest text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase">Raccourcis</span>
            <h3 className="font-extrabold text-lg mt-2 text-white">Actions Rapides</h3>
            <div className="space-y-2.5 mt-4">
              <button onClick={() => navigate('/eleves')} className="w-full bg-white/10 hover:bg-white/20 text-white p-3 rounded-2xl text-xs font-bold flex items-center justify-between border border-white/10 transition-all">
                <span>Nouvelle inscription</span> <ArrowRight className="w-4 h-4" />
              </button>
              <button onClick={() => navigate('/notes')} className="w-full bg-white/10 hover:bg-white/20 text-white p-3 rounded-2xl text-xs font-bold flex items-center justify-between border border-white/10 transition-all">
                <span>Renseigner les notes</span> <ArrowRight className="w-4 h-4" />
              </button>
              <button onClick={() => navigate('/bulletins')} className="w-full bg-white/10 hover:bg-white/20 text-white p-3 rounded-2xl text-xs font-bold flex items-center justify-between border border-white/10 transition-all">
                <span>Générer des bulletins</span> <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="pt-4 border-t border-white/10 text-[11px] text-mint-2 mt-4 flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-mint" />
              <span>{repertoire.etat === 'en-ligne' ? 'API en ligne' : 'Données locales affichées'}</span>
            </div>
          </div>

          {/* Alertes */}
          <div className="bg-white p-6 rounded-3xl border border-line shadow-sm">
            <h3 className="font-extrabold text-base text-ink mb-4">Alertes & Notifications</h3>
            <div className="space-y-3">
              {alertes.map((a, i) => (
                <div key={i} className="p-4 rounded-2xl border bg-mist border-line-2 flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-bold ${a.type === 'warning' ? 'bg-warn-bg text-warn' : 'bg-mint-2 text-forest'}`}>
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-sm text-ink">{a.titre}</h4>
                    <p className="text-xs text-muted-2 mt-0.5">{a.description}</p>
                    <button onClick={() => navigate(a.navigation)} className="text-xs font-bold text-forest hover:underline mt-1 block">
                      Traiter →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
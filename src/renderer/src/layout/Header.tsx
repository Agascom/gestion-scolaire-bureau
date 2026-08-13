import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Bell, Grid, Menu, AlertTriangle, Info, School, LogOut, User, CloudUpload, CheckCircle2, Loader2 } from 'lucide-react'
import { useSession } from '../api/token'
import { synchroniserComplet } from '../offline/synchro'
import { nombreOperationsEnAttente } from '../offline/queue'

interface HeaderProps {
  enLigne: boolean
  enAttente: number
  nomEcole: string
  sigleEcole: string
  anneeAcademique: string
  onToggleMobileMenu: () => void
  onSeDeconnecter: () => void
}

export default function Header({
  enLigne,
  enAttente,
  nomEcole,
  sigleEcole,
  anneeAcademique,
  onToggleMobileMenu,
  onSeDeconnecter
}: HeaderProps): JSX.Element {
  const navigate = useNavigate()
  const session = useSession()
  const [showNotifications, setShowNotifications] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [synchronisation, setSynchronisation] = useState<{ active: boolean; texte: string; ok: boolean | null }>({
    active: false,
    texte: '',
    ok: null
  })

  async function lancerSynchronisation(): Promise<void> {
    if (synchronisation.active) return
    setSynchronisation({ active: true, texte: 'Envoi des données…', ok: null })
    try {
      const { pousse, tiré } = await synchroniserComplet()
      const resteEnAttente = await nombreOperationsEnAttente()
      const recu = tiré?.total ?? 0
      setSynchronisation({
        active: false,
        texte:
          pousse.echouees > 0
            ? `${pousse.synchronisees} envoyé(s), ${pousse.echouees} en attente`
            : pousse.synchronisees > 0 && recu > 0
              ? `${pousse.synchronisees} envoyée(s), ${recu} ligne(s) rapatriée(s)`
              : pousse.synchronisees > 0
                ? `${pousse.synchronisees} opération(s) envoyée(s) en ligne`
                : recu > 0
                  ? `${recu} ligne(s) rapatriée(s) du serveur`
                  : resteEnAttente > 0
                    ? `${resteEnAttente} opération(s) restante(s)`
                    : 'Tout est à jour',
        ok: pousse.echouees === 0
      })
    } catch {
      setSynchronisation({ active: false, texte: 'Synchronisation impossible (hors ligne ?)', ok: false })
    }
    window.setTimeout(() => setSynchronisation({ active: false, texte: '', ok: null }), 4000)
  }

  const enFile = enAttente > 0

  const notifications = [
    enLigne
      ? { type: 'info' as const, titre: 'Connexion API établie', description: `Synchronisation avec ${nomEcole} active.` }
      : { type: 'danger' as const, titre: 'Mode hors ligne', description: `${enAttente} opération(s) en attente de synchronisation.` }
  ]

  const initiales = (session?.user.name ?? 'AD')
    .split(/\s+/)
    .filter(Boolean)
    .map((m) => m[0]?.toUpperCase())
    .slice(0, 2)
    .join('') || 'AD'

  return (
    <header className="fixed top-0 right-0 w-full lg:w-[calc(100%-260px)] h-16 bg-mist/90 backdrop-blur-md border-b border-line-2 flex justify-between items-center px-4 md:px-8 z-40">
      <div className="flex items-center gap-3 md:gap-6 flex-1">
        <button
          onClick={onToggleMobileMenu}
          className="p-2 rounded-lg text-ink hover:bg-line-2 lg:hidden"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="relative w-full max-w-xs sm:max-w-sm">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            onKeyDown={(e) => {
              if (e.key === 'Enter') navigate(`/eleves`)
            }}
            placeholder="Rechercher un élève, un professeur..."
            className="w-full pl-9 pr-4 py-1.5 bg-white border border-line rounded-full text-xs sm:text-sm text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-forest focus:border-transparent transition-all shadow-sm"
          />
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-6">
        <div className="hidden lg:flex items-center gap-3 text-xs font-semibold">
          <span className="bg-line-2 text-forest px-2.5 py-1 rounded-md font-bold">{anneeAcademique}</span>
          <span className="flex items-center gap-1.5 text-forest font-bold">
            <School className="w-4 h-4" />
            {nomEcole} {sigleEcole && `— ${sigleEcole}`}
          </span>
        </div>

        {/* Bouton Mise en ligne */}
        <div className="relative">
          <button
            onClick={() => void lancerSynchronisation()}
            disabled={synchronisation.active}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl font-bold text-xs transition-all shadow-sm ${
              synchronisation.active
                ? 'bg-mist-2 text-muted cursor-wait'
                : enFile
                  ? 'bg-warn-bg text-warn hover:bg-warn hover:text-white'
                  : 'bg-mint-2 text-forest hover:bg-mint hover:text-forest-2'
            }`}
            title="Synchroniser : envoyer les modifications locales et récupérer les données du serveur"
          >
            {synchronisation.active ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : synchronisation.ok === true && !enFile ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <CloudUpload className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">Mise en ligne</span>
            {!synchronisation.active && enFile && (
              <span className="bg-white text-warn rounded-full px-1.5 py-0.5 text-[10px] font-extrabold">
                {enAttente}
              </span>
            )}
          </button>
          {synchronisation.texte && (
            <div className="absolute top-full right-0 mt-2 min-w-48 bg-white border border-line rounded-xl shadow-lg px-3 py-2 text-xs font-semibold text-ink whitespace-nowrap z-50">
              {synchronisation.texte}
            </div>
          )}
        </div>

        <div className="h-5 w-px bg-line hidden sm:block" />

        <div className="flex items-center gap-1 sm:gap-2">
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 text-muted-2 hover:text-forest hover:bg-line-2 rounded-full transition-colors relative"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {!enLigne && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-danger rounded-full border-2 border-white animate-pulse" />
              )}
            </button>

            {showNotifications && (
              <div className="absolute top-full right-0 mt-2 w-80 sm:w-96 bg-white border border-line rounded-2xl shadow-xl z-50 overflow-hidden">
                <div className="p-4 bg-mist border-b border-line-2 flex items-center justify-between">
                  <h3 className="font-bold text-sm text-ink flex items-center gap-2">
                    <span>Notifications & Alertes</span>
                    <span className="bg-danger text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                      {notifications.length}
                    </span>
                  </h3>
                  <button onClick={() => setShowNotifications(false)} className="text-xs text-forest hover:underline font-semibold">
                    Fermer
                  </button>
                </div>
                <div className="divide-y divide-mist-2 max-h-80 overflow-y-auto">
                  {notifications.map((alert, i) => (
                    <div key={i} className="p-3.5 hover:bg-mist transition-colors flex gap-3">
                      <div className="mt-0.5">
                        {alert.type === 'danger' ? (
                          <div className="w-7 h-7 rounded-full bg-danger-bg text-danger flex items-center justify-center">
                            <AlertTriangle className="w-4 h-4" />
                          </div>
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-mint-2 text-forest flex items-center justify-center">
                            <Info className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-bold text-xs text-ink">{alert.titre}</p>
                        <p className="text-xs text-muted-2 mt-0.5">{alert.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => navigate('/parametres')}
            className="p-2 text-muted-2 hover:text-forest hover:bg-line-2 rounded-full transition-colors hidden sm:block"
            title="Applications & Modules"
          >
            <Grid className="w-5 h-5" />
          </button>
        </div>

        <div className="relative">
          <button
            onClick={() => setShowProfile(!showProfile)}
            className="flex items-center gap-3 pl-2 sm:pl-3 border-l border-line hover:opacity-90 transition-opacity"
          >
            <div className="text-right hidden sm:block">
              <p className="font-bold text-xs text-ink leading-tight">{session?.user.name ?? 'Administrateur'}</p>
              <p className="text-[11px] text-muted font-medium">{session?.user.roles.join(', ') || 'Non connecté'}</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-forest-2 text-white border-2 border-white shadow-sm overflow-hidden flex items-center justify-center font-bold text-xs">
              <span>{initiales}</span>
            </div>
          </button>

          {showProfile && (
            <div className="absolute top-full right-0 mt-2 w-60 bg-white border border-line rounded-2xl shadow-xl py-2 z-50">
              <div className="px-4 py-2 border-b border-line-2">
                <p className="font-bold text-xs text-ink">{session?.user.name ?? 'Administrateur'}</p>
                <p className="text-[11px] text-muted">{session?.user.email ?? ''}</p>
                {!enLigne && (
                  <span className="inline-block mt-1 bg-warn-bg text-warn text-[10px] font-bold px-2 py-0.5 rounded">
                    Hors ligne
                  </span>
                )}
              </div>
              <button
                onClick={() => {
                  setShowProfile(false)
                  navigate('/parametres')
                }}
                className="w-full text-left px-4 py-2 text-xs text-muted-2 hover:bg-mist-2 hover:text-forest"
              >
                <span className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5" /> Mon compte & Sécurité
                </span>
              </button>
              <div className="border-t border-line-2 my-1" />
              <button
                onClick={() => {
                  setShowProfile(false)
                  onSeDeconnecter()
                }}
                className="w-full text-left px-4 py-2 text-xs text-danger hover:bg-danger-bg font-semibold"
              >
                <span className="flex items-center gap-2">
                  <LogOut className="w-3.5 h-3.5" /> Se déconnecter
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
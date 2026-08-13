import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { fichierParametres } from '../api/stockage'
import { nombreOperationsEnAttente } from '../offline/queue'
import { useSession } from '../api/token'
import { deconnexion } from '../api/auth'
import Sidebar from './Sidebar'
import Header from './Header'

const TITRES: Record<string, string> = {
  '/': 'Tableau de Bord Administratif',
  '/eleves': 'Gestion des Élèves',
  '/classes': 'Gestion des Classes',
  '/enseignants': 'Gestion des Enseignants',
  '/finances': 'Finances & Caisse',
  '/notes': 'Saisie des Notes',
  '/bulletins': 'Bulletins & Résultats',
  '/parametres': 'Paramètres de l\'Établissement'
}

export default function AppLayout(): JSX.Element {
  const location = useLocation()
  const navigate = useNavigate()
  const session = useSession()
  const [mobileMenuOuvert, setMobileMenuOuvert] = useState(false)
  const [enLigne, setEnLigne] = useState<boolean>(navigator.onLine)
  const [enAttente, setEnAttente] = useState<number>(0)

  useEffect(() => {
    void nombreOperationsEnAttente().then(setEnAttente)
    const majConnexion = (): void => {
      setEnLigne(navigator.onLine)
      void nombreOperationsEnAttente().then(setEnAttente)
    }
    window.addEventListener('online', majConnexion)
    window.addEventListener('offline', majConnexion)
    return () => {
      window.removeEventListener('online', majConnexion)
      window.removeEventListener('offline', majConnexion)
    }
  }, [])

  const params = fichierParametres.lire()
  const titrePage = TITRES[location.pathname] ?? 'Gestion Scolaire'
  const nomEcole = session?.user.ecole?.nom ?? params.nomEcole
  const sigleEcole = session?.user.ecole?.sigle ?? params.sigle

  async function seDeconnecter(): Promise<void> {
    await deconnexion()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-mist text-ink flex flex-col font-sans">
      <Sidebar isOpenMobile={mobileMenuOuvert} onCloseMobile={() => setMobileMenuOuvert(false)} />

      <Header
        enLigne={enLigne}
        enAttente={enAttente}
        nomEcole={nomEcole}
        sigleEcole={sigleEcole}
        anneeAcademique={params.anneeAcademique}
        onToggleMobileMenu={() => setMobileMenuOuvert(!mobileMenuOuvert)}
        onSeDeconnecter={() => void seDeconnecter()}
      />

      <div className="flex-1 lg:pl-[260px]">
        <main className="mt-16 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
        <div className="mb-6">
          <h1 className="font-extrabold text-2xl text-ink">{titrePage}</h1>
          <div className="flex items-center gap-2 mt-2">
            <span className="bg-line-2 text-forest px-2.5 py-1 rounded-md font-bold text-xs">{params.anneeAcademique}</span>
            {enLigne ? (
              <span className="flex items-center gap-1.5 text-xs font-bold text-forest">
                <span className="w-2 h-2 rounded-full bg-forest" /> En ligne — API synchronisée
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs font-bold text-danger">
                <span className="w-2 h-2 rounded-full bg-danger animate-pulse" /> Hors ligne{enAttente > 0 ? ` — ${enAttente} opération(s) en attente` : ''}
              </span>
            )}
          </div>
        </div>

        <Outlet />
      </main>
      </div>
    </div>
  )
}
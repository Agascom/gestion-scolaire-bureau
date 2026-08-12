import { useState, useEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { fichierParametres } from '../api/stockage'
import { nombreOperationsEnAttente } from '../offline/queue'
import { useSession } from '../api/token'
import { deconnexion } from '../api/auth'

const VERS_PAGE: Record<string, string> = {
  '/': 'Tableau de bord',
  '/eleves': 'Élèves & inscriptions',
  '/classes': 'Classes',
  '/enseignants': 'Enseignants',
  '/finances': 'Finances',
  '/notes': 'Saisie des notes',
  '/bulletins': 'Bulletins',
  '/parametres': 'Paramètres'
}

const LIENS = [
  { vers: '/', libelle: 'Accueil' },
  { vers: '/eleves', libelle: 'Élèves' },
  { vers: '/classes', libelle: 'Classes' },
  { vers: '/enseignants', libelle: 'Enseignants' },
  { vers: '/finances', libelle: 'Finances' },
  { vers: '/notes', libelle: 'Notes' },
  { vers: '/bulletins', libelle: 'Bulletins' },
  { vers: '/parametres', libelle: 'Paramètres' }
]

export default function AppLayout(): JSX.Element {
  const location = useLocation()
  const navigate = useNavigate()
  const session = useSession()
  const [enLigne, setEnLigne] = useState<boolean>(navigator.onLine)
  const [enAttente, setEnAttente] = useState<number>(nombreOperationsEnAttente())

  useEffect(() => {
    const majConnexion = (): void => {
      setEnLigne(navigator.onLine)
      setEnAttente(nombreOperationsEnAttente())
    }
    window.addEventListener('online', majConnexion)
    window.addEventListener('offline', majConnexion)
    return () => {
      window.removeEventListener('online', majConnexion)
      window.removeEventListener('offline', majConnexion)
    }
  }, [])

  const params = fichierParametres.lire()
  const titrePage = VERS_PAGE[location.pathname] ?? 'Gestion Scolaire'

  const nomEcole = session?.user.ecole?.nom ?? params.nomEcole
  const sigleEcole = session?.user.ecole?.sigle ?? params.sigle

  async function seDeconnecter(): Promise<void> {
    await deconnexion()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-titre">
          {nomEcole}
          <small>
            {sigleEcole} — Année {params.anneeAcademique}
          </small>
        </div>
        <nav className="sidebar-navigation">
          {LIENS.map((lien) => (
            <NavLink
              key={lien.vers}
              to={lien.vers}
              end={lien.vers === '/'}
              className={({ isActive }) => `sidebar-lien${isActive ? ' actif' : ''}`}
            >
              {lien.libelle}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-pied">
          {session?.user.name}
          <br />
          <span className="texte-secondaire" style={{ color: 'rgba(255,255,255,0.7)' }}>
            {session?.user.roles.join(', ')}
          </span>
          <br />
          <br />
          Logiciel de gestion scolaire — Gabon
          <br />
          Édition bureau v0.1.0
        </div>
      </aside>

      <div className="zone-principale">
        <header className="topbar">
          <div className="topbar-titre-page">{titrePage}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className={`etat-connexion ${enLigne ? 'en-ligne' : 'hors-ligne'}`}>
              <span className="pastille" />
              {enLigne ? (
                <span>En ligne</span>
              ) : (
                <span>
                  Hors ligne{enAttente > 0 ? ` — ${enAttente} opération(s) en attente` : ''}
                </span>
              )}
            </div>
            <button className="btn secondaire" onClick={() => void seDeconnecter()}>
              Déconnexion
            </button>
          </div>
        </header>
        <main className="contenu">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
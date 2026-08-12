import { useState, useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { fichierParametres } from '../api/stockage'
import { nombreOperationsEnAttente } from '../offline/queue'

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

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-titre">
          {params.nomEcole}
          <small>{params.sigle} — Année {params.anneeAcademique}</small>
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
          Logiciel de gestion scolaire — Gabriel<br />
          Édition bureau v0.1.0
        </div>
      </aside>

      <div className="zone-principale">
        <header className="topbar">
          <div className="topbar-titre-page">{titrePage}</div>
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
        </header>
        <main className="contenu">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
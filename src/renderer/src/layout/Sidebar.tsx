import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  UserCheck,
  CreditCard,
  Award,
  FileText,
  Settings,
  School,
  HelpCircle,
  MessageSquare,
  Sparkles,
  X
} from 'lucide-react'

interface SidebarProps {
  isOpenMobile?: boolean
  onCloseMobile?: () => void
}

const NAV_ITEMS: { vers: string; label: string; icon: React.ReactNode; end?: boolean }[] = [
  { vers: '/', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" />, end: true },
  { vers: '/eleves', label: 'Élèves', icon: <GraduationCap className="w-5 h-5" /> },
  { vers: '/classes', label: 'Classes', icon: <Users className="w-5 h-5" /> },
  { vers: '/enseignants', label: 'Enseignants', icon: <UserCheck className="w-5 h-5" /> },
  { vers: '/finances', label: 'Finances', icon: <CreditCard className="w-5 h-5" /> },
  { vers: '/notes', label: 'Notes', icon: <Award className="w-5 h-5" /> },
  { vers: '/bulletins', label: 'Bulletins', icon: <FileText className="w-5 h-5" /> },
  { vers: '/parametres', label: 'Paramètres', icon: <Settings className="w-5 h-5" /> }
]

export default function Sidebar({ isOpenMobile = false, onCloseMobile }: SidebarProps): JSX.Element {
  return (
    <>
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-full w-[260px] bg-white border-r border-line-2 shadow-sm z-50 flex flex-col justify-between transition-transform duration-300 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col gap-y-1 pt-6 px-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-forest flex items-center justify-center text-white font-extrabold text-xl shadow-md">
                G
              </div>
              <div>
                <h1 className="font-bold text-lg text-forest leading-tight">Gestion Scolaire</h1>
                <p className="text-xs text-muted font-medium">Gabon Administration</p>
              </div>
            </div>
            {onCloseMobile && (
              <button
                onClick={onCloseMobile}
                className="p-1 rounded-lg text-gray-500 hover:bg-gray-100 lg:hidden"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          <nav className="flex flex-col gap-1 overflow-y-auto max-h-[calc(100vh-280px)] pr-1">
            <div className="px-3 py-1 text-[11px] font-bold text-muted uppercase tracking-wider">
              Navigation
            </div>
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.vers}
                to={item.vers}
                end={item.end}
                onClick={onCloseMobile}
              >
                {({ isActive }) => (
                  <span
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 text-left ${
                      isActive
                        ? 'bg-forest text-white shadow-sm font-semibold'
                        : 'text-muted-2 hover:bg-mist-2 hover:text-forest'
                    }`}
                  >
                    <span className={isActive ? 'text-white' : 'text-muted'}>{item.icon}</span>
                    <span>{item.label}</span>
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-4 bg-mist border-t border-line-2">
          <div className="bg-ink rounded-xl p-4 mb-3 relative overflow-hidden shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-lg bg-forest-2 flex items-center justify-center text-white">
                <Sparkles className="w-4 h-4 text-mint" />
              </div>
              <span className="font-bold text-xs uppercase tracking-wide text-mint-2">
                Suite produits
              </span>
            </div>
            <p className="text-xs text-muted mb-3 leading-snug text-mint-2/70">
              Applications Parents, Enseignants et API Cloud connectées au bureau.
            </p>
            <button
              onClick={() => alert('Vous êtes connecté à la plateforme Gestion Scolaire.')}
              className="w-full bg-forest hover:bg-forest-2 text-white py-2 rounded-lg font-bold text-xs transition-colors shadow"
            >
              Portail Parent — API
            </button>
          </div>

          <div className="flex justify-around text-xs text-muted pt-1">
            <button
              onClick={() => alert("Support : +241 01 23 45 67 ou portail d'aide en ligne.")}
              className="flex items-center gap-1.5 hover:text-forest font-medium py-1 px-2 rounded-md hover:bg-white"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Feedback</span>
            </button>
            <button
              onClick={() => alert("Guide d'utilisation v0.2 — documentation officielle.")}
              className="flex items-center gap-1.5 hover:text-forest font-medium py-1 px-2 rounded-md hover:bg-white"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Aide</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogIn, School, Lock, Mail } from 'lucide-react'
import { connexion } from '../api/auth'
import { fichierParametres } from '../api/stockage'

export default function LoginPage(): JSX.Element {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  const params = fichierParametres.lire()

  async function soumettre(e: React.FormEvent): Promise<void> {
    e.preventDefault()
    setChargement(true)
    setErreur(null)
    const resultat = await connexion(email.trim(), password)
    setChargement(false)
    if (resultat.ok) {
      navigate('/', { replace: true })
    } else {
      setErreur(resultat.erreur ?? 'Identifiants invalides.')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-forest relative overflow-hidden p-5">
      <div className="absolute -right-20 -top-20 w-96 h-96 bg-forest-2/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -left-24 -bottom-24 w-96 h-96 bg-mint/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden grid md:grid-cols-2">
        {/* Hero panel */}
        <div className="hidden md:flex flex-col justify-between bg-forest text-white p-8 relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-mint text-forest flex items-center justify-center font-extrabold text-2xl shadow-lg">
                G
              </div>
              <div>
                <h1 className="font-extrabold text-xl leading-tight">Gestion Scolaire</h1>
                <p className="text-xs text-mint-2/80">Gabon Administration</p>
              </div>
            </div>

            <div className="mt-10">
              <span className="bg-mint-2 text-forest text-[11px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                Édition Bureau
              </span>
              <h2 className="text-3xl font-extrabold mt-3 leading-tight">
                Pilotez tout votre complexe scolaire.
              </h2>
              <p className="text-sm text-mint-2/80 mt-2 leading-relaxed">
                Élèves, classes, notes, bulletins et finances synchronisés en temps réel avec la plateforme API.
              </p>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2 text-xs text-mint-2/70">
            <School className="w-4 h-4 text-mint" />
            <span>{params.nomEcole} — Année {params.anneeAcademique}</span>
          </div>
        </div>

        {/* Form panel */}
        <div className="p-8 sm:p-10">
          <div className="md:hidden mb-6 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-forest text-white flex items-center justify-center font-extrabold text-xl">
              G
            </div>
            <h1 className="font-extrabold text-xl text-forest">Gestion Scolaire</h1>
          </div>

          <h3 className="font-extrabold text-2xl text-ink">Connexion</h3>
          <p className="text-sm text-muted mt-1">Accédez au tableau de bord administratif.</p>

          <form onSubmit={soumettre} className="mt-8 space-y-4">
            <div>
              <label className="block text-xs font-bold text-muted mb-1.5">Adresse e-mail</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@ecole.ga"
                  required
                  className="w-full pl-9 pr-4 py-2.5 bg-mist border border-line rounded-xl text-sm text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-forest focus:border-transparent transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-muted mb-1.5">Mot de passe</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-9 pr-4 py-2.5 bg-mist border border-line rounded-xl text-sm text-ink placeholder-muted focus:outline-none focus:ring-2 focus:ring-forest focus:border-transparent transition-all"
                />
              </div>
            </div>

            {erreur && <div className="alert erreur">{erreur}</div>}

            <button
              type="submit"
              disabled={chargement}
              className="w-full flex items-center justify-center gap-2 bg-forest hover:bg-forest-2 text-white py-2.5 rounded-xl font-bold text-sm transition-all shadow"
            >
              <LogIn className="w-4 h-4" />
              {chargement ? 'Connexion…' : 'Se connecter'}
            </button>
          </form>

          <p className="text-xs text-muted mt-6 text-center">
            API : {params.baseUrlApi}
          </p>
        </div>
      </div>
    </div>
  )
}
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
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
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(180deg, #1e3a8a 0%, #0f2557 100%)',
        padding: 20
      }}
    >
      <div className="carte" style={{ maxWidth: 420, width: '100%' }}>
        <div className="carte-entete" style={{ justifyContent: 'center' }}>
          <div style={{ textAlign: 'center' }}>
            <h1 style={{ margin: 0, fontSize: 18 }}>{params.nomEcole}</h1>
            <p className="texte-secondaire" style={{ margin: '4px 0 0' }}>
              {params.sigle} — Année {params.anneeAcademique}
            </p>
          </div>
        </div>

        <form className="formulaire" onSubmit={soumettre}>
          <div className="champ" style={{ gridColumn: '1 / -1' }}>
            <label>Adresse e-mail</label>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@ecole.ga"
              required
            />
          </div>
          <div className="champ" style={{ gridColumn: '1 / -1' }}>
            <label>Mot de passe</label>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', marginTop: 6 }}>
            <button className="btn vert" type="submit" disabled={chargement} style={{ width: '100%', justifyContent: 'center' }}>
              {chargement ? 'Connexion…' : 'Se connecter'}
            </button>
          </div>
        </form>

        {erreur && <div className="alert erreur" style={{ marginTop: 14 }}>{erreur}</div>}

        <p className="texte-secondaire" style={{ marginTop: 16, fontSize: 12, textAlign: 'center' }}>
          API : {params.baseUrlApi}
        </p>
      </div>
    </div>
  )
}
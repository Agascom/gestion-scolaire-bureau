import { useState, useEffect } from 'react'
import { fichierParametres, parametresParDefaut } from '../api/stockage'
import type { ParametresApplication } from '../api/stockage'
import { lireTouteLaFile } from '../offline/queue'
import { useSession } from '../api/token'
import { deconnexion } from '../api/auth'
import { useNavigate, Link } from 'react-router-dom'

export default function ParametresPage(): JSX.Element {
  const [params, setParams] = useState<ParametresApplication>(() => fichierParametres.lire())
  const [message, setMessage] = useState<string | null>(null)
  const [enAttente, setEnAttente] = useState(0)
  const session = useSession()
  const navigate = useNavigate()

  useEffect(() => {
    void lireTouteLaFile().then((file) => setEnAttente(file.length))
  }, [])

  function sauvegarder(): void {
    fichierParametres.enregistrer(params)
    setMessage('Paramètres enregistrés.')
    setTimeout(() => setMessage(null), 2500)
  }

  function reinitialiser(): void {
    fichierParametres.reinitialiser()
    setParams({ ...parametresParDefaut })
    setMessage('Paramètres réinitialisés.')
    setTimeout(() => setMessage(null), 2500)
  }

  async function seDeconnecter(): Promise<void> {
    await deconnexion()
    navigate('/login', { replace: true })
  }

  return (
    <div>
      <div className="carte">
        <div className="carte-entete">
          <h2>Paramètres de l'école</h2>
        </div>
        <div className="formulaire">
          <div className="champ">
            <label>Nom de l'école</label>
            <input value={params.nomEcole} onChange={(e) => setParams({ ...params, nomEcole: e.target.value })} />
          </div>
          <div className="champ">
            <label>Sigle</label>
            <input value={params.sigle} onChange={(e) => setParams({ ...params, sigle: e.target.value })} />
          </div>
          <div className="champ">
            <label>Année académique</label>
            <input value={params.anneeAcademique} onChange={(e) => setParams({ ...params, anneeAcademique: e.target.value })} />
          </div>
          <div className="champ">
            <label>Devise</label>
            <input value={params.devise} onChange={(e) => setParams({ ...params, devise: e.target.value })} />
          </div>
          <div className="champ" style={{ gridColumn: '1 / -1' }}>
            <label>Base URL de l'API Laravel</label>
            <input value={params.baseUrlApi} onChange={(e) => setParams({ ...params, baseUrlApi: e.target.value })} placeholder="http://localhost:8000/api" />
            <p className="texte-secondaire" style={{ marginTop: 6, fontSize: 12 }}>
              L'adresse de l'API centrale. En mode hors-ligne, les opérations sont mises en file
              (localStorage) et rejouées dès que la connexion revient.
            </p>
          </div>
        </div>
        <div className="barre-actions" style={{ marginTop: 16 }}>
          <button className="btn" onClick={sauvegarder}>
            Enregistrer
          </button>
          <button className="btn secondaire" onClick={reinitialiser}>
            Réinitialiser
          </button>
        </div>
        {message && <div className="alert succes" style={{ marginTop: 10 }}>{message}</div>}
      </div>

      <div className="carte">
        <div className="carte-entete">
          <h2>Session connectée</h2>
        </div>
        {session ? (
          <>
            <table>
              <tbody>
                <tr>
                  <td>Utilisateur</td>
                  <td className="texte-secondaire">
                    {session.user.name} ({session.user.email})
                  </td>
                </tr>
                <tr>
                  <td>École</td>
                  <td className="texte-secondaire">
                    {session.user.ecole?.nom ?? `#${session.user.school_id ?? '—'}`}
                  </td>
                </tr>
                <tr>
                  <td>Rôles</td>
                  <td className="texte-secondaire">{session.user.roles.join(', ') || '—'}</td>
                </tr>
                <tr>
                  <td>Jeton</td>
                  <td className="texte-secondaire">
                    <code>{session.token.slice(0, 20)}…</code>
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="barre-actions" style={{ marginTop: 14, marginBottom: 0 }}>
              <button className="btn secondaire" onClick={() => void seDeconnecter()}>
                Se déconnecter
              </button>
            </div>
          </>
        ) : (
          <p className="texte-secondaire">
            Aucune session active. <Link to="/login">Se connecter</Link>
          </p>
        )}
      </div>

      <div className="carte">
        <div className="carte-entete">
          <h2>État de la synchronisation</h2>
        </div>
        <table>
          <tbody>
            <tr>
              <td>Connexion réseau</td>
              <td className="texte-secondaire">{navigator.onLine ? 'En ligne' : 'Hors ligne'}</td>
            </tr>
            <tr>
              <td>Opérations en file d'attente</td>
              <td className="texte-secondaire">{enAttente}</td>
            </tr>
            <tr>
              <td>Stockage local</td>
              <td className="texte-secondaire">SQLite — une base locale dans le dossier de l'application</td>
            </tr>
          </tbody>
        </table>
        <div className="barre-actions" style={{ marginTop: 14, marginBottom: 0 }}>
          <button
            className="btn"
            onClick={async () => {
              const { synchroniserComplet } = await import('../offline/synchro')
              const { pousse, tiré } = await synchroniserComplet()
              setMessage(
                `Mise en ligne terminée : ${pousse.synchronisees} envoyé(s), ${pousse.echouees} en échec, ${tiré?.total ?? 0} ligne(s) rapatriée(s).`
              )
              void lireTouteLaFile().then((file) => setEnAttente(file.length))
            }}
          >
            Mise en ligne maintenant
          </button>
        </div>
      </div>
    </div>
  )
}
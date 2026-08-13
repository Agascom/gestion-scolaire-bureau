import React from 'react'
import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import { initialiserSession } from './api/token'
import './theme.css'

async function demarrer(): Promise<void> {
  // Charge la session (main process) AVANT le premier rendu : les écrans de
  // garde (RequireAuth) et les requêtes API disposent aussitôt du jeton.
  await initialiserSession()
  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
      <HashRouter>
        <App />
      </HashRouter>
    </React.StrictMode>
  )
}

void demarrer()
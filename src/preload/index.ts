import { contextBridge } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// API exposée au renderer. On peut y ajouter des fonctions propres à
// l'application (hotêles, lecture de fichiers, etc.) plus tard.
const api = {
  appName: 'Gestion Scolaire Bureau',
  platform: process.platform,
  version: '0.1.0'
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // Fallback quand contextIsolation est désactivé.
  // @ts-ignore (défini dans electron.d.ts)
  window.electron = electronAPI
  // @ts-ignore (défini dans electron.d.ts)
  window.api = api
}
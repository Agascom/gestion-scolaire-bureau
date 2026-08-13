import { app, shell, BrowserWindow } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { enregistrerCanauxBaseLocale } from './ipc'

/** Seules les URLs http/https peuvent être ouvertes à l'extérieur. */
function urlExterneAutorisee(url: string): boolean {
  try {
    const protocole = new URL(url).protocol
    return protocole === 'https:' || protocole === 'http:'
  } catch {
    return false
  }
}

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    title: 'Gestion Scolaire — Bureau',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  // En développement, on charge le serveur de dev ; en production, le fichier construit.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  // Toolkit electron : active les raccourcis devtools par défaut en dev.
  electronApp.setAppUserModelId('ga.complexe.bureau')

  enregistrerCanauxBaseLocale()

  // Durcissement global : aucune fenêtre ne peut naviguer hors de l'app, et
  // les liens externes sont ouverts dans le navigateur système uniquement
  // s'ils sont en http(s) (jamais file: ou un protocole exotique).
  app.on('web-contents-created', (_evenement, contents) => {
    contents.on('will-navigate', (event, url) => {
      event.preventDefault()
      if (urlExterneAutorisee(url)) shell.openExternal(url)
    })
    contents.setWindowOpenHandler(({ url }) => {
      if (urlExterneAutorisee(url)) shell.openExternal(url)
      return { action: 'deny' }
    })
  })

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  createWindow()

  app.on('activate', () => {
    // MacOS : recrée une fenêtre quand l'icône dock est cliquée.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
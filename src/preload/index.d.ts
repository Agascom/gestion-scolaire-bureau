import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      appName: string
      platform: string
      version: string
    }
  }
}

export {}
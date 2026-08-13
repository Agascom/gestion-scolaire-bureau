import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

export interface ReponseBaseLocale<T = unknown> {
  ok: boolean
  donnees?: T
  erreur?: string
}

export interface OperationLocale {
  id: number
  type: string
  table_cible: string
  id_local: number | null
  chemin: string
  methode: string
  corps: string | null
  id_serveur: number | null
  created_at: string
  tentatives: number
}

// API exposée au renderer pour l'accès à la base locale (via IPC/main).
const api = {
  appName: 'Gestion Scolaire Bureau',
  platform: process.platform,
  version: '0.1.0',

  base: {
    statut(): Promise<{ pret: boolean; fichier: string }> {
      return ipcRenderer.invoke('base:statut')
    },

    lister<T = unknown>(table: string): Promise<ReponseBaseLocale<T[]>> {
      return ipcRenderer.invoke('base:lister', table)
    },

    lire<T = unknown>(table: string, id: number): Promise<ReponseBaseLocale<T>> {
      return ipcRenderer.invoke('base:lire', table, id)
    },

    creer<T = unknown>(table: string, corps: Record<string, unknown>): Promise<ReponseBaseLocale<T>> {
      return ipcRenderer.invoke('base:creer', table, corps)
    },

    mettreAJour<T = unknown>(table: string, id: number, corps: Record<string, unknown>): Promise<ReponseBaseLocale<T>> {
      return ipcRenderer.invoke('base:mettreAJour', table, id, corps)
    },

    supprimer(table: string, id: number): Promise<ReponseBaseLocale<{ id: number }>> {
      return ipcRenderer.invoke('base:supprimer', table, id)
    },

    compteEnAttente(): Promise<ReponseBaseLocale<number>> {
      return ipcRenderer.invoke('base:compteEnAttente')
    },

    marquerSynchronise(table: string, id: number, idServeur: number | null): Promise<ReponseBaseLocale<unknown>> {
      return ipcRenderer.invoke('base:marquerSynchronise', table, id, idServeur)
    },

    alignerSurServeur(table: string, id: number, corps: Record<string, unknown>): Promise<ReponseBaseLocale<unknown>> {
      return ipcRenderer.invoke('base:alignerSurServeur', table, id, corps)
    },

    tirerDepuisServeur(table: string, lignes: Record<string, unknown>[]): Promise<ReponseBaseLocale<unknown>> {
      return ipcRenderer.invoke('base:tirerDepuisServeur', table, lignes)
    },

    operationEnregistrer(op: {
      type: string
      table: string
      idLocal?: number
      chemin: string
      methode: string
      corps?: unknown
    }): Promise<ReponseBaseLocale<{ id: number }>> {
      return ipcRenderer.invoke('base:operationEnregistrer', op)
    },

    operationEnAttente(): Promise<ReponseBaseLocale<OperationLocale[]>> {
      return ipcRenderer.invoke('base:operationEnAttente')
    },

    operationSupprimer(id: number): Promise<ReponseBaseLocale<unknown>> {
      return ipcRenderer.invoke('base:operationSupprimer', id)
    },

    operationIncrementerTentative(id: number): Promise<ReponseBaseLocale<unknown>> {
      return ipcRenderer.invoke('base:operationIncrementerTentative', id)
    },

    operationSetIdServeur(id: number, idServeur: number): Promise<ReponseBaseLocale<unknown>> {
      return ipcRenderer.invoke('base:operationSetIdServeur', id, idServeur)
    },

    opVider(): Promise<ReponseBaseLocale<unknown>> {
      return ipcRenderer.invoke('base:opVider')
    },

    reinitialiser(): Promise<ReponseBaseLocale<unknown>> {
      return ipcRenderer.invoke('base:reinitialiser')
    },

    cacheEnregistrer(chemin: string, json: string): Promise<ReponseBaseLocale<unknown>> {
      return ipcRenderer.invoke('base:cacheEnregistrer', chemin, json)
    },

    cacheLire(chemin: string): Promise<ReponseBaseLocale<string>> {
      return ipcRenderer.invoke('base:cacheLire', chemin)
    },

    sessionLire(): Promise<ReponseBaseLocale<unknown>> {
      return ipcRenderer.invoke('base:sessionLire')
    },

    sessionEnregistrer(session: unknown): Promise<ReponseBaseLocale<unknown>> {
      return ipcRenderer.invoke('base:sessionEnregistrer', session)
    },

    sessionEffacer(): Promise<ReponseBaseLocale<unknown>> {
      return ipcRenderer.invoke('base:sessionEffacer')
    }
  }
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

export type ApiExposee = typeof api
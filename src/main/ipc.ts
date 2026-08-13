/**
 * Canaux IPC de la base locale. Le renderer parle à sql.js (main process)
 * via `ipcRenderer.invoke`. Chaque canal retourne { ok, donnees?, erreur? }.
 */

import { ipcMain } from 'electron'
import { initialiserBase, baseLocale, type DbVal } from './database'

function repondre(promesse: Promise<DbVal>): void {
  promesse.catch((erreur) => ({ ok: false, erreur: String(erreur) }))
}

export function enregistrerCanauxBaseLocale(): void {
  void initialiserBase()

  ipcMain.handle('base:statut', () => baseLocale.statut())

  // --- CRUD générique ------------------------------------------------------
  ipcMain.handle('base:lister', (_e, table: string) => baseLocale.lister(table))
  ipcMain.handle('base:lire', (_e, table: string, id: number) => baseLocale.lire(table, id))
  ipcMain.handle('base:creer', (_e, table: string, corps: Record<string, unknown>) =>
    baseLocale.creer(table, corps)
  )
  ipcMain.handle('base:mettreAJour', (_e, table: string, id: number, corps: Record<string, unknown>) =>
    baseLocale.mettreAJour(table, id, corps)
  )
  ipcMain.handle('base:supprimer', (_e, table: string, id: number) =>
    baseLocale.supprimer(table, id)
  )
  ipcMain.handle('base:compteEnAttente', () => baseLocale.compteEnAttente())
  ipcMain.handle('base:marquerSynchronise', (_e, table: string, id: number, idServeur: number | null) =>
    baseLocale.marquerSynchronise(table, id, idServeur)
  )
  ipcMain.handle('base:alignerSurServeur', (_e, table: string, id: number, corps: Record<string, unknown>) =>
    baseLocale.alignerSurServeur(table, id, corps)
  )
  ipcMain.handle('base:tirerDepuisServeur', (_e, table: string, lignes: Record<string, unknown>[]) =>
    baseLocale.tirerDepuisServeur(table, lignes)
  )

  // --- File d'opérations ---------------------------------------------------
  ipcMain.handle('base:operationEnregistrer', (_e, op: Parameters<typeof baseLocale.enregistrerOperation>[0]) =>
    baseLocale.enregistrerOperation(op)
  )
  ipcMain.handle('base:operationEnAttente', () => baseLocale.operationEnAttente())
  ipcMain.handle('base:operationSupprimer', (_e, id: number) => baseLocale.operationSupprimer(id))
  ipcMain.handle('base:operationIncrementerTentative', (_e, id: number) =>
    baseLocale.operationIncrementerTentative(id)
  )
  ipcMain.handle('base:operationSetIdServeur', (_e, id: number, idServeur: number) =>
    baseLocale.operationSetIdServeur(id, idServeur)
  )
  ipcMain.handle('base:opVider', () => baseLocale.opVider())
  ipcMain.handle('base:reinitialiser', () => baseLocale.reinitialiser())

  // --- Cache de lecture ----------------------------------------------------
  ipcMain.handle('base:cacheEnregistrer', (_e, chemin: string, json: string) =>
    baseLocale.cacheEnregistrer(chemin, json)
  )
  ipcMain.handle('base:cacheLire', (_e, chemin: string) => baseLocale.cacheLire(chemin))

  // --- Session authentifiée -------------------------------------------------
  ipcMain.handle('base:sessionLire', () => baseLocale.sessionLire())
  ipcMain.handle('base:sessionEnregistrer', (_e, session: unknown) => baseLocale.sessionEnregistrer(session))
  ipcMain.handle('base:sessionEffacer', () => baseLocale.sessionEffacer())
}
/**
 * Déclarations de types minimales pour sql.js (aucun paquet @types fourni).
 */

declare module 'sql.js' {
  export interface SqlValue {
    type: string
    name: string
  }

  export interface QueryExecResult {
    columns: string[]
    values: SqlValue[][]
  }

  export interface Statement {
    bind(values?: unknown[]): void
    step(): boolean
    get(): unknown[]
    getAsObject(): Record<string, unknown>
    free(): void
  }

  export interface Database {
    run(sql: string, params?: unknown[] | Record<string, unknown>): Database
    exec(sql: string, params?: unknown): QueryExecResult[]
    prepare(sql: string): Statement
    export(): Uint8Array
    close(): void
  }

  export interface SqlJsConfig {
    locateFile?: (file: string) => string
    wasmBinary?: Buffer | Uint8Array | ArrayBuffer
  }

  export interface SqlJsStatic {
    Database: new (data?: Uint8Array | ArrayBuffer | null) => Database
  }

  export default function initSqlJs(config?: SqlJsConfig): Promise<SqlJsStatic>
}
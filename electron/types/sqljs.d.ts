declare module 'sql.js' {
  export interface Statement {
    bind(params: unknown[]): void
    step(): boolean
    getAsObject(): Record<string, unknown>
    free(): void
  }
  export interface Database {
    run(sql: string, params?: unknown[]): void
    exec(sql: string): Array<{ columns: string[]; values: unknown[][] }>
    prepare(sql: string): Statement
    export(): Uint8Array
    close(): void
  }
  export interface InitConfig {
    locateFile?: (file: string) => string
  }
  export default function initSqlJs(config?: InitConfig): Promise<{ Database: new (data?: Uint8Array) => Database }>
  export { Database }
}

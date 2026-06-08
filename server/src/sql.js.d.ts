declare module 'sql.js' {
  interface SqlJsStatic {
    Database: new (data?: ArrayLike<number> | Buffer | null) => Database;
  }

  interface QueryExecResult {
    columns: string[];
    values: any[][];
  }

  interface Statement {
    bind(params?: any[] | Record<string, any>): boolean;
    step(): boolean;
    get(config?: Record<string, any>): any[];
    getAsObject(config?: Record<string, any>): Record<string, any>;
    getColumnNames(): string[];
    run(params?: any[] | Record<string, any>): void;
    reset(): boolean;
    free(): boolean;
  }

  interface Database {
    run(sql: string, params?: any[] | Record<string, any>): Database;
    exec(sql: string, params?: any[] | Record<string, any>): QueryExecResult[];
    prepare(sql: string, params?: any[] | Record<string, any>): Statement;
    export(): Uint8Array;
    close(): void;
    getRowsModified(): number;
    create_function(name: string, func: (...args: any[]) => any): void;
  }

  function initSqlJs(config?: Record<string, any>): Promise<SqlJsStatic>;

  export { initSqlJs, Database, SqlJsStatic };
  export default initSqlJs;
}

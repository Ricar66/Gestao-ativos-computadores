export interface ElectronAPI {
  db: {
    query: <T>(sql: string, params?: unknown[]) => Promise<T[]>;
    run: (
      sql: string,
      params?: unknown[]
    ) => Promise<{ changes: number; lastInsertRowid: number }>;
    get: <T>(sql: string, params?: unknown[]) => Promise<T | null>;
    transaction: <T>(
      queries: Array<{ sql: string; params?: unknown[] }>
    ) => Promise<T>;
  };
  ativos: {
    getAll: () => Promise<unknown[]>;
    getById: (id: string) => Promise<unknown>;
    create: (data: unknown) => Promise<unknown>;
    update: (id: string, data: unknown) => Promise<unknown>;
    delete: (id: string) => Promise<void>;
    search: (filters: unknown) => Promise<unknown[]>;
    getStats: () => Promise<unknown>;
    getDuplicidades: () => Promise<unknown[]>;
    getPendentes: () => Promise<unknown[]>;
    getRevisaoStats: () => Promise<unknown>;
    resolverDuplicidade: (
      ativoId: string,
      acao: string,
      dados?: unknown
    ) => Promise<unknown>;
    resolverPendencia: (ativoId: string, dados: unknown) => Promise<unknown>;
    getEstoque: (filtros?: unknown) => Promise<unknown[]>;
    getEstoqueStats: () => Promise<unknown>;
  };
  colaboradores: {
    getAll: () => Promise<unknown[]>;
    getById: (id: string) => Promise<unknown>;
    create: (data: unknown) => Promise<unknown>;
    update: (id: string, data: unknown) => Promise<unknown>;
    delete: (id: string) => Promise<void>;
    search: (filters: unknown) => Promise<unknown[]>;
    getByAtivo: (ativoId: string) => Promise<unknown>;
    createRapido: (dados: unknown) => Promise<unknown>;
  };
  movimentacoes: {
    getAll: () => Promise<unknown[]>;
    getByAtivo: (ativoId: string) => Promise<unknown[]>;
    getByColaborador: (colaboradorId: string) => Promise<unknown[]>;
    create: (data: unknown) => Promise<unknown>;
    getRecentes: (limit?: number) => Promise<unknown[]>;
  };
  emprestimos: {
    getAll: () => Promise<unknown[]>;
    getById: (id: string) => Promise<unknown>;
    getByAtivo: (ativoId: string) => Promise<unknown[]>;
    getStats: () => Promise<unknown>;
    create: (data: unknown) => Promise<unknown>;
    update: (id: string, data: unknown) => Promise<unknown>;
    devolver: (id: string, data: unknown) => Promise<unknown>;
    delete: (id: string) => Promise<void>;
  };
  termos: {
    getAll: () => Promise<unknown[]>;
    getById: (id: string) => Promise<unknown>;
    create: (data: unknown) => Promise<unknown>;
    update: (id: string, data: unknown) => Promise<unknown>;
    getPendentes: () => Promise<unknown[]>;
    gerarPDF: (termoId: string, templateId: string) => Promise<string>;
    anexarAssinado: (termoId: string, filePath: string) => Promise<void>;
    gerarDOCX: (termoId: string) => Promise<string>;
    createComAtivos: (dados: unknown) => Promise<unknown>;
    vincularAtivos: (termoId: string, ativoIds: string[]) => Promise<unknown>;
  };
  templates: {
    getAll: () => Promise<unknown[]>;
    getById: (id: string) => Promise<unknown>;
    create: (data: unknown) => Promise<unknown>;
    update: (id: string, data: unknown) => Promise<unknown>;
    delete: (id: string) => Promise<void>;
  };
  importacao: {
    importarCSV: (filePath: string, options?: unknown) => Promise<unknown>;
    previewCSV: (filePath: string) => Promise<unknown>;
  };
  exportacao: {
    exportarExcel: (tipo: string, filtros?: unknown) => Promise<string>;
    exportarCSV: (tipo: string, filtros?: unknown) => Promise<string>;
    exportarPDF: (tipo: string, filtros?: unknown) => Promise<string>;
  };
  backup: {
    criar: () => Promise<string>;
    restaurar: (filePath: string) => Promise<void>;
    listar: () => Promise<unknown[]>;
  };
  anexos: {
    salvar: (
      filePath: string,
      tipo: string,
      referenciaId: string
    ) => Promise<string>;
    listar: (tipo: string, referenciaId: string) => Promise<unknown[]>;
    abrir: (anexoId: string) => Promise<void>;
    excluir: (anexoId: string) => Promise<void>;
  };
  dashboard: {
    getEstatisticas: () => Promise<unknown>;
    getAlertas: () => Promise<unknown[]>;
    getGraficos: () => Promise<unknown>;
  };
  inventario: {
    conferir: (serialOuPatrimonio: string) => Promise<unknown>;
    marcarConferido: (ativoId: string, observacoes?: string) => Promise<void>;
    getRelatorio: () => Promise<unknown>;
    reiniciar: () => Promise<{ sucesso: boolean; mensagem: string }>;
    getPendentes: () => Promise<unknown[]>;
  };
  dialog: {
    openFile: (options?: unknown) => Promise<string[] | null>;
    saveFile: (options?: unknown) => Promise<string | null>;
  };
  shell: {
    openPath: (path: string) => Promise<string>;
    showItemInFolder: (path: string) => void;
  };
  app: {
    getPath: (name: string) => Promise<string>;
    getVersion: () => Promise<string>;
  };
  configuracoes: {
    getAll: () => Promise<unknown[]>;
    get: (chave: string) => Promise<unknown>;
    set: (chave: string, valor: string) => Promise<void>;
    uploadLogo: (filePath: string) => Promise<string>;
    getLogo: () => Promise<string | null>;
    removeLogo: () => Promise<boolean>;
  };
  filiais: {
    getAll: () => Promise<unknown[]>;
  };
  centrosCusto: {
    getAll: () => Promise<unknown[]>;
    getByFilial: (filialId: string) => Promise<unknown[]>;
  };
  database: {
    reset: () => Promise<unknown>;
  };
}

declare global {
  interface Window {
    electron: ElectronAPI;
  }
}

export {};

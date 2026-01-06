import { contextBridge, ipcRenderer } from "electron";

// Tipos para as APIs expostas
export interface ElectronAPI {
  // Database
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

  // Ativos
  ativos: {
    getAll: () => Promise<unknown[]>;
    getById: (id: string) => Promise<unknown>;
    create: (data: unknown) => Promise<unknown>;
    update: (id: string, data: unknown) => Promise<unknown>;
    delete: (id: string) => Promise<void>;
    search: (filters: unknown) => Promise<unknown[]>;
    getStats: () => Promise<unknown>;
    // Novos métodos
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

  // Colaboradores
  colaboradores: {
    getAll: () => Promise<unknown[]>;
    getById: (id: string) => Promise<unknown>;
    create: (data: unknown) => Promise<unknown>;
    update: (id: string, data: unknown) => Promise<unknown>;
    delete: (id: string) => Promise<void>;
    search: (filters: unknown) => Promise<unknown[]>;
    getByAtivo: (ativoId: string) => Promise<unknown>;
    // Novo método
    createRapido: (dados: unknown) => Promise<unknown>;
  };

  // Movimentações
  movimentacoes: {
    getAll: () => Promise<unknown[]>;
    getByAtivo: (ativoId: string) => Promise<unknown[]>;
    getByColaborador: (colaboradorId: string) => Promise<unknown[]>;
    create: (data: unknown) => Promise<unknown>;
    getRecentes: (limit?: number) => Promise<unknown[]>;
  };
  // Empréstimos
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

  // Termos
  termos: {
    getAll: () => Promise<unknown[]>;
    getById: (id: string) => Promise<unknown>;
    create: (data: unknown) => Promise<unknown>;
    update: (id: string, data: unknown) => Promise<unknown>;
    getPendentes: () => Promise<unknown[]>;
    gerarPDF: (termoId: string, templateId: string) => Promise<string>;
    anexarAssinado: (termoId: string, filePath: string) => Promise<void>;
    gerarDOCX: (termoId: string) => Promise<string>;
    // Novo método
    createComAtivos: (dados: unknown) => Promise<unknown>;
  };

  // Templates
  templates: {
    getAll: () => Promise<unknown[]>;
    getById: (id: string) => Promise<unknown>;
    create: (data: unknown) => Promise<unknown>;
    update: (id: string, data: unknown) => Promise<unknown>;
    delete: (id: string) => Promise<void>;
  };

  // Importação/Exportação
  importacao: {
    importarCSV: (filePath: string, options?: unknown) => Promise<unknown>;
    previewCSV: (filePath: string) => Promise<unknown>;
  };

  exportacao: {
    exportarExcel: (tipo: string, filtros?: unknown) => Promise<string>;
    exportarCSV: (tipo: string, filtros?: unknown) => Promise<string>;
    exportarPDF: (tipo: string, filtros?: unknown) => Promise<string>;
  };

  // Backup
  backup: {
    criar: () => Promise<string>;
    restaurar: (filePath: string) => Promise<void>;
    listar: () => Promise<unknown[]>;
  };

  // Anexos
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

  // Dashboard
  dashboard: {
    getEstatisticas: () => Promise<unknown>;
    getAlertas: () => Promise<unknown[]>;
    getGraficos: () => Promise<unknown>;
  };

  // Inventário
  inventario: {
    conferir: (serialOuPatrimonio: string) => Promise<unknown>;
    marcarConferido: (ativoId: string, observacoes?: string) => Promise<void>;
    getRelatorio: () => Promise<unknown>;
    reiniciar: () => Promise<{ sucesso: boolean; mensagem: string }>;
    getPendentes: () => Promise<unknown>;
  };

  // Diálogos e Sistema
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

  // Configurações extras
  configuracoes: {
    getAll: () => Promise<unknown[]>;
    get: (chave: string) => Promise<unknown>;
    set: (chave: string, valor: string) => Promise<void>;
    uploadLogo: (filePath: string) => Promise<string>;
    getLogo: () => Promise<string | null>;
    removeLogo: () => Promise<boolean>;
  };

  // Filiais e Centros de Custo
  filiais: {
    getAll: () => Promise<unknown[]>;
  };

  centrosCusto: {
    getAll: () => Promise<unknown[]>;
    getByFilial: (filialId: string) => Promise<unknown[]>;
  };

  // Database
  database: {
    reset: () => Promise<unknown>;
  };
}

// Expor APIs para o renderer
contextBridge.exposeInMainWorld("electron", {
  // Database
  db: {
    query: (sql: string, params?: unknown[]) =>
      ipcRenderer.invoke("db:query", sql, params),
    run: (sql: string, params?: unknown[]) =>
      ipcRenderer.invoke("db:run", sql, params),
    get: (sql: string, params?: unknown[]) =>
      ipcRenderer.invoke("db:get", sql, params),
    transaction: (queries: unknown[]) =>
      ipcRenderer.invoke("db:transaction", queries),
  },

  // Ativos
  ativos: {
    getAll: () => ipcRenderer.invoke("ativos:getAll"),
    getById: (id: string) => ipcRenderer.invoke("ativos:getById", id),
    create: (data: unknown) => ipcRenderer.invoke("ativos:create", data),
    update: (id: string, data: unknown) =>
      ipcRenderer.invoke("ativos:update", id, data),
    delete: (id: string) => ipcRenderer.invoke("ativos:delete", id),
    search: (filters: unknown) => ipcRenderer.invoke("ativos:search", filters),
    getStats: () => ipcRenderer.invoke("ativos:getStats"),
    // Novos métodos
    getDuplicidades: () => ipcRenderer.invoke("ativos:getDuplicidades"),
    getPendentes: () => ipcRenderer.invoke("ativos:getPendentes"),
    getRevisaoStats: () => ipcRenderer.invoke("ativos:getRevisaoStats"),
    resolverDuplicidade: (ativoId: string, acao: string, dados?: unknown) =>
      ipcRenderer.invoke("ativos:resolverDuplicidade", ativoId, acao, dados),
    resolverPendencia: (ativoId: string, dados: unknown) =>
      ipcRenderer.invoke("ativos:resolverPendencia", ativoId, dados),
    getEstoque: (filtros?: unknown) =>
      ipcRenderer.invoke("ativos:getEstoque", filtros),
    getEstoqueStats: () => ipcRenderer.invoke("ativos:getEstoqueStats"),
  },

  // Colaboradores
  colaboradores: {
    getAll: () => ipcRenderer.invoke("colaboradores:getAll"),
    getById: (id: string) => ipcRenderer.invoke("colaboradores:getById", id),
    create: (data: unknown) => ipcRenderer.invoke("colaboradores:create", data),
    update: (id: string, data: unknown) =>
      ipcRenderer.invoke("colaboradores:update", id, data),
    delete: (id: string) => ipcRenderer.invoke("colaboradores:delete", id),
    search: (filters: unknown) =>
      ipcRenderer.invoke("colaboradores:search", filters),
    getByAtivo: (ativoId: string) =>
      ipcRenderer.invoke("colaboradores:getByAtivo", ativoId),
    // Novo método
    createRapido: (dados: unknown) =>
      ipcRenderer.invoke("colaboradores:createRapido", dados),
  },

  // Movimentações
  movimentacoes: {
    getAll: () => ipcRenderer.invoke("movimentacoes:getAll"),
    getByAtivo: (ativoId: string) =>
      ipcRenderer.invoke("movimentacoes:getByAtivo", ativoId),
    getByColaborador: (colaboradorId: string) =>
      ipcRenderer.invoke("movimentacoes:getByColaborador", colaboradorId),
    create: (data: unknown) => ipcRenderer.invoke("movimentacoes:create", data),
    getRecentes: (limit?: number) =>
      ipcRenderer.invoke("movimentacoes:getRecentes", limit),
  },
  // Empréstimos
  emprestimos: {
    getAll: () => ipcRenderer.invoke("emprestimos:getAll"),
    getById: (id: string) => ipcRenderer.invoke("emprestimos:getById", id),
    getByAtivo: (ativoId: string) =>
      ipcRenderer.invoke("emprestimos:getByAtivo", ativoId),
    getStats: () => ipcRenderer.invoke("emprestimos:getStats"),
    create: (data: unknown) => ipcRenderer.invoke("emprestimos:create", data),
    update: (id: string, data: unknown) =>
      ipcRenderer.invoke("emprestimos:update", id, data),
    devolver: (id: string, data: unknown) =>
      ipcRenderer.invoke("emprestimos:devolver", id, data),
    delete: (id: string) => ipcRenderer.invoke("emprestimos:delete", id),
  },

  // Termos
  termos: {
    getAll: () => ipcRenderer.invoke("termos:getAll"),
    getById: (id: string) => ipcRenderer.invoke("termos:getById", id),
    create: (data: unknown) => ipcRenderer.invoke("termos:create", data),
    update: (id: string, data: unknown) =>
      ipcRenderer.invoke("termos:update", id, data),
    getPendentes: () => ipcRenderer.invoke("termos:getPendentes"),
    gerarPDF: (termoId: string, templateId: string) =>
      ipcRenderer.invoke("termos:gerarPDF", termoId, templateId),
    anexarAssinado: (termoId: string, filePath: string) =>
      ipcRenderer.invoke("termos:anexarAssinado", termoId, filePath),
    gerarDOCX: (termoId: string) =>
      ipcRenderer.invoke("termos:gerarDOCX", termoId),
    // Novo método
    createComAtivos: (dados: unknown) =>
      ipcRenderer.invoke("termos:createComAtivos", dados),
    vincularAtivos: (termoId: string, ativoIds: string[]) =>
      ipcRenderer.invoke("termos:vincularAtivos", termoId, ativoIds),
  },

  // Templates
  templates: {
    getAll: () => ipcRenderer.invoke("templates:getAll"),
    getById: (id: string) => ipcRenderer.invoke("templates:getById", id),
    create: (data: unknown) => ipcRenderer.invoke("templates:create", data),
    update: (id: string, data: unknown) =>
      ipcRenderer.invoke("templates:update", id, data),
    delete: (id: string) => ipcRenderer.invoke("templates:delete", id),
  },

  // Importação/Exportação
  importacao: {
    importarCSV: (filePath: string, options?: unknown) =>
      ipcRenderer.invoke("importacao:importarCSV", filePath, options),
    previewCSV: (filePath: string) =>
      ipcRenderer.invoke("importacao:previewCSV", filePath),
  },

  exportacao: {
    exportarExcel: (tipo: string, filtros?: unknown) =>
      ipcRenderer.invoke("exportacao:exportarExcel", tipo, filtros),
    exportarCSV: (tipo: string, filtros?: unknown) =>
      ipcRenderer.invoke("exportacao:exportarCSV", tipo, filtros),
    exportarPDF: (tipo: string, filtros?: unknown) =>
      ipcRenderer.invoke("exportacao:exportarPDF", tipo, filtros),
  },

  // Backup
  backup: {
    criar: () => ipcRenderer.invoke("backup:criar"),
    restaurar: (filePath: string) =>
      ipcRenderer.invoke("backup:restaurar", filePath),
    listar: () => ipcRenderer.invoke("backup:listar"),
  },

  // Anexos
  anexos: {
    salvar: (filePath: string, tipo: string, referenciaId: string) =>
      ipcRenderer.invoke("anexos:salvar", filePath, tipo, referenciaId),
    listar: (tipo: string, referenciaId: string) =>
      ipcRenderer.invoke("anexos:listar", tipo, referenciaId),
    abrir: (anexoId: string) => ipcRenderer.invoke("anexos:abrir", anexoId),
    excluir: (anexoId: string) => ipcRenderer.invoke("anexos:excluir", anexoId),
  },

  // Dashboard
  dashboard: {
    getEstatisticas: () => ipcRenderer.invoke("dashboard:getEstatisticas"),
    getAlertas: () => ipcRenderer.invoke("dashboard:getAlertas"),
    getGraficos: () => ipcRenderer.invoke("dashboard:getGraficos"),
  },

  // Inventário
  inventario: {
    conferir: (serialOuPatrimonio: string) =>
      ipcRenderer.invoke("inventario:conferir", serialOuPatrimonio),
    marcarConferido: (ativoId: string, observacoes?: string) =>
      ipcRenderer.invoke("inventario:marcarConferido", ativoId, observacoes),
    getRelatorio: () => ipcRenderer.invoke("inventario:getRelatorio"),
    reiniciar: () => ipcRenderer.invoke("inventario:reiniciar"),
    getPendentes: () => ipcRenderer.invoke("inventario:getPendentes"),
  },

  // Diálogos e Sistema
  dialog: {
    openFile: (options?: unknown) =>
      ipcRenderer.invoke("dialog:openFile", options),
    saveFile: (options?: unknown) =>
      ipcRenderer.invoke("dialog:saveFile", options),
  },

  shell: {
    openPath: (path: string) => ipcRenderer.invoke("shell:openPath", path),
    showItemInFolder: (path: string) =>
      ipcRenderer.invoke("shell:showItemInFolder", path),
  },

  app: {
    getPath: (name: string) => ipcRenderer.invoke("app:getPath", name),
    getVersion: () => ipcRenderer.invoke("app:getVersion"),
  },

  // Configurações extras
  configuracoes: {
    getAll: () => ipcRenderer.invoke("configuracoes:getAll"),
    get: (chave: string) => ipcRenderer.invoke("configuracoes:get", chave),
    set: (chave: string, valor: string) =>
      ipcRenderer.invoke("configuracoes:set", chave, valor),
    uploadLogo: (filePath: string) =>
      ipcRenderer.invoke("configuracoes:uploadLogo", filePath),
    getLogo: () => ipcRenderer.invoke("configuracoes:getLogo"),
    removeLogo: () => ipcRenderer.invoke("configuracoes:removeLogo"),
  },

  // Filiais e Centros de Custo
  filiais: {
    getAll: () => ipcRenderer.invoke("filiais:getAll"),
  },

  centrosCusto: {
    getAll: () => ipcRenderer.invoke("centrosCusto:getAll"),
    getByFilial: (filialId: string) =>
      ipcRenderer.invoke("centrosCusto:getByFilial", filialId),
  },

  // Database
  database: {
    reset: () => ipcRenderer.invoke("database:reset"),
  },
} as ElectronAPI);

// Declaração de tipo para window
declare global {
  interface Window {
    electron: ElectronAPI;
  }
}

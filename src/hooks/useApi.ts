import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  Ativo,
  Colaborador,
  Movimentacao,
  Termo,
  TemplateTermo,
  Filial,
  CentroCusto,
  DashboardStats,
  Alerta,
  GraficosDashboard,
  FiltrosAtivo,
  FiltrosColaborador,
  ResultadoImportacao,
  PreviewCSV,
  Backup,
  RelatorioInventario,
  AtivoFormData,
  ColaboradorFormData,
  MovimentacaoFormData,
  TermoFormData,
  Emprestimo,
  EmprestimoFormData,
} from "@/types";

// Função helper para acessar a API do Electron
const api = window.electron;

// ==================== ATIVOS ====================

export function useAtivos() {
  return useQuery<Ativo[]>({
    queryKey: ["ativos"],
    queryFn: () => api.ativos.getAll() as Promise<Ativo[]>,
  });
}

export function useAtivo(id: string) {
  return useQuery<Ativo>({
    queryKey: ["ativos", id],
    queryFn: () => api.ativos.getById(id) as Promise<Ativo>,
    enabled: !!id,
  });
}

export function useAtivoStats() {
  return useQuery({
    queryKey: ["ativos", "stats"],
    queryFn: () => api.ativos.getStats(),
  });
}

export function useSearchAtivos(filtros: FiltrosAtivo) {
  return useQuery<Ativo[]>({
    queryKey: ["ativos", "search", filtros],
    queryFn: () => api.ativos.search(filtros) as Promise<Ativo[]>,
    enabled: Object.keys(filtros).length > 0,
  });
}

export function useCreateAtivo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: AtivoFormData) => api.ativos.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ativos"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateAtivo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<AtivoFormData> }) =>
      api.ativos.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["ativos"] });
      queryClient.invalidateQueries({ queryKey: ["ativos", id] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteAtivo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.ativos.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ativos"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// ==================== COLABORADORES ====================

export function useColaboradores() {
  return useQuery<Colaborador[]>({
    queryKey: ["colaboradores"],
    queryFn: () => api.colaboradores.getAll() as Promise<Colaborador[]>,
  });
}

export function useColaborador(id: string) {
  return useQuery<Colaborador>({
    queryKey: ["colaboradores", id],
    queryFn: () => api.colaboradores.getById(id) as Promise<Colaborador>,
    enabled: !!id,
  });
}

export function useSearchColaboradores(filtros: FiltrosColaborador) {
  return useQuery<Colaborador[]>({
    queryKey: ["colaboradores", "search", filtros],
    queryFn: () => api.colaboradores.search(filtros) as Promise<Colaborador[]>,
  });
}

export function useCreateColaborador() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: ColaboradorFormData) => api.colaboradores.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateColaborador() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<ColaboradorFormData>;
    }) => api.colaboradores.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
      queryClient.invalidateQueries({ queryKey: ["colaboradores", id] });
    },
  });
}

export function useDeleteColaborador() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.colaboradores.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// ==================== MOVIMENTAÇÕES ====================

export function useMovimentacoes() {
  return useQuery<Movimentacao[]>({
    queryKey: ["movimentacoes"],
    queryFn: () => api.movimentacoes.getAll() as Promise<Movimentacao[]>,
  });
}

export function useMovimentacoesRecentes(limit = 10) {
  return useQuery<Movimentacao[]>({
    queryKey: ["movimentacoes", "recentes", limit],
    queryFn: () =>
      api.movimentacoes.getRecentes(limit) as Promise<Movimentacao[]>,
  });
}

export function useMovimentacoesByAtivo(ativoId: string) {
  return useQuery<Movimentacao[]>({
    queryKey: ["movimentacoes", "ativo", ativoId],
    queryFn: () =>
      api.movimentacoes.getByAtivo(ativoId) as Promise<Movimentacao[]>,
    enabled: !!ativoId,
  });
}

export function useMovimentacoesByColaborador(colaboradorId: string) {
  return useQuery<Movimentacao[]>({
    queryKey: ["movimentacoes", "colaborador", colaboradorId],
    queryFn: () =>
      api.movimentacoes.getByColaborador(colaboradorId) as Promise<
        Movimentacao[]
      >,
    enabled: !!colaboradorId,
  });
}

export function useCreateMovimentacao() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: MovimentacaoFormData) => api.movimentacoes.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["movimentacoes"] });
      queryClient.invalidateQueries({ queryKey: ["ativos"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// ==================== TERMOS ====================

export function useTermos() {
  return useQuery<Termo[]>({
    queryKey: ["termos"],
    queryFn: () => api.termos.getAll() as Promise<Termo[]>,
  });
}

export function useTermo(id: string) {
  return useQuery<Termo>({
    queryKey: ["termos", id],
    queryFn: () => api.termos.getById(id) as Promise<Termo>,
    enabled: !!id,
  });
}

export function useTermosPendentes() {
  return useQuery<Termo[]>({
    queryKey: ["termos", "pendentes"],
    queryFn: () => api.termos.getPendentes() as Promise<Termo[]>,
  });
}

export function useCreateTermo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: TermoFormData) => api.termos.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["termos"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateTermo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Termo> }) =>
      api.termos.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["termos"] });
      queryClient.invalidateQueries({ queryKey: ["termos", id] });
      queryClient.invalidateQueries({ queryKey: ["ativos"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useGerarPDFTermo() {
  return useMutation({
    mutationFn: ({
      termoId,
      templateId,
    }: {
      termoId: string;
      templateId: string;
    }) => api.termos.gerarPDF(termoId, templateId) as Promise<string>,
  });
}

export function useGerarDOCXTermo() {
  return useMutation({
    mutationFn: ({ termoId }: { termoId: string }) =>
      (window.electron as any).termos.gerarDOCX(termoId) as Promise<string>,
  });
}

export function useAnexarTermoAssinado() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      termoId,
      filePath,
    }: {
      termoId: string;
      filePath: string;
    }) => api.termos.anexarAssinado(termoId, filePath),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["termos"] });
      queryClient.invalidateQueries({ queryKey: ["ativos"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useVincularAtivosTermo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      termoId,
      ativoIds,
    }: {
      termoId: string;
      ativoIds: string[];
    }) => (window.electron as any).termos.vincularAtivos(termoId, ativoIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["termos"] });
      queryClient.invalidateQueries({ queryKey: ["ativos"] });
      queryClient.invalidateQueries({ queryKey: ["movimentacoes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// ==================== TEMPLATES ====================

export function useTemplates() {
  return useQuery<TemplateTermo[]>({
    queryKey: ["templates"],
    queryFn: () => api.templates.getAll() as Promise<TemplateTermo[]>,
  });
}

export function useCreateTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<TemplateTermo>) => api.templates.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["templates"] });
    },
  });
}

export function useUpdateTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<TemplateTermo> }) =>
      api.templates.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["templates"] });
    },
  });
}

export function useDeleteTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.templates.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["templates"] });
    },
  });
}

// ==================== FILIAIS E CENTROS DE CUSTO ====================

export function useFiliais() {
  return useQuery<Filial[]>({
    queryKey: ["filiais"],
    queryFn: async () => {
      const result = await window.electron.db.query<Filial>(
        "SELECT * FROM filiais WHERE ativo = 1 ORDER BY descricao"
      );
      return result;
    },
  });
}

export function useCentrosCusto() {
  return useQuery<CentroCusto[]>({
    queryKey: ["centros_custo"],
    queryFn: async () => {
      const result = await window.electron.db.query<CentroCusto>(`
        SELECT cc.*, f.descricao as filial_descricao
        FROM centros_custo cc
        LEFT JOIN filiais f ON cc.filial_id = f.id
        WHERE cc.ativo = 1
        ORDER BY cc.descricao
      `);
      return result;
    },
  });
}

// ==================== DASHBOARD ====================

export function useDashboardStats() {
  return useQuery<DashboardStats>({
    queryKey: ["dashboard", "stats"],
    queryFn: () => api.dashboard.getEstatisticas() as Promise<DashboardStats>,
  });
}

export function useDashboardAlertas() {
  return useQuery<Alerta[]>({
    queryKey: ["dashboard", "alertas"],
    queryFn: () => api.dashboard.getAlertas() as Promise<Alerta[]>,
  });
}

export function useDashboardGraficos() {
  return useQuery<GraficosDashboard>({
    queryKey: ["dashboard", "graficos"],
    queryFn: () => api.dashboard.getGraficos() as Promise<GraficosDashboard>,
  });
}

// ==================== IMPORTAÇÃO ====================

export function usePreviewCSV() {
  return useMutation({
    mutationFn: (filePath: string) =>
      api.importacao.previewCSV(filePath) as Promise<PreviewCSV>,
  });
}

export function useImportarCSV() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      filePath,
      options,
    }: {
      filePath: string;
      options?: Record<string, unknown>;
    }) =>
      api.importacao.importarCSV(
        filePath,
        options
      ) as Promise<ResultadoImportacao>,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ativos"] });
      queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
      queryClient.invalidateQueries({ queryKey: ["filiais"] });
      queryClient.invalidateQueries({ queryKey: ["centros_custo"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

// ==================== EXPORTAÇÃO ====================

export function useExportarExcel() {
  return useMutation({
    mutationFn: ({
      tipo,
      filtros,
    }: {
      tipo: string;
      filtros?: Record<string, unknown>;
    }) => api.exportacao.exportarExcel(tipo, filtros) as Promise<string>,
  });
}

export function useExportarCSV() {
  return useMutation({
    mutationFn: ({
      tipo,
      filtros,
    }: {
      tipo: string;
      filtros?: Record<string, unknown>;
    }) => api.exportacao.exportarCSV(tipo, filtros) as Promise<string>,
  });
}

// ==================== BACKUP ====================

export function useBackups() {
  return useQuery<Backup[]>({
    queryKey: ["backups"],
    queryFn: () => api.backup.listar() as Promise<Backup[]>,
  });
}

export function useCriarBackup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.backup.criar() as Promise<string>,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["backups"] });
    },
  });
}

export function useRestaurarBackup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (filePath: string) => api.backup.restaurar(filePath),
    onSuccess: () => {
      // Invalidar tudo após restaurar
      queryClient.invalidateQueries();
    },
  });
}

// ==================== INVENTÁRIO ====================

export function useConferirInventario() {
  return useMutation({
    mutationFn: (serialOuPatrimonio: string) =>
      api.inventario.conferir(serialOuPatrimonio) as Promise<Ativo[]>,
  });
}

export function useMarcarConferido() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      ativoId,
      observacoes,
    }: {
      ativoId: string;
      observacoes?: string;
    }) => api.inventario.marcarConferido(ativoId, observacoes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ativos"] });
      queryClient.invalidateQueries({ queryKey: ["inventario"] });
    },
  });
}

export function useRelatorioInventario() {
  return useQuery<RelatorioInventario>({
    queryKey: ["inventario", "relatorio"],
    queryFn: () =>
      api.inventario.getRelatorio() as Promise<RelatorioInventario>,
  });
}

export function useReiniciarInventario() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.inventario.reiniciar(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventario"] });
      queryClient.invalidateQueries({ queryKey: ["ativos"] });
    },
  });
}

export function usePendentesInventario() {
  return useQuery<Ativo[]>({
    queryKey: ["inventario", "pendentes"],
    queryFn: () => api.inventario.getPendentes() as Promise<Ativo[]>,
  });
}

// ==================== ANEXOS ====================

export function useAnexos(tipo: string, referenciaId: string) {
  return useQuery({
    queryKey: ["anexos", tipo, referenciaId],
    queryFn: () => api.anexos.listar(tipo, referenciaId),
    enabled: !!tipo && !!referenciaId,
  });
}

export function useSalvarAnexo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      filePath,
      tipo,
      referenciaId,
    }: {
      filePath: string;
      tipo: string;
      referenciaId: string;
    }) => api.anexos.salvar(filePath, tipo, referenciaId) as Promise<string>,
    onSuccess: (_, { tipo, referenciaId }) => {
      queryClient.invalidateQueries({
        queryKey: ["anexos", tipo, referenciaId],
      });
    },
  });
}

export function useExcluirAnexo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (anexoId: string) => api.anexos.excluir(anexoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["anexos"] });
    },
  });
}

// ==================== EMPRÉSTIMOS ====================

// Em ambiente seguro (contextIsolation), use a API exposta pelo preload

export function useEmprestimos() {
  return useQuery<Emprestimo[]>({
    queryKey: ["emprestimos"],
    queryFn: () => api.emprestimos.getAll() as Promise<Emprestimo[]>,
  });
}

export function useEmprestimo(id: string) {
  return useQuery<Emprestimo>({
    queryKey: ["emprestimos", id],
    queryFn: () => api.emprestimos.getById(id) as Promise<Emprestimo>,
    enabled: !!id,
  });
}

export function useEmprestimosByAtivo(ativoId: string) {
  return useQuery<Emprestimo[]>({
    queryKey: ["emprestimos", "ativo", ativoId],
    queryFn: () => api.emprestimos.getByAtivo(ativoId) as Promise<Emprestimo[]>,
    enabled: !!ativoId,
  });
}

export function useEmprestimosStats() {
  return useQuery({
    queryKey: ["emprestimos", "stats"],
    queryFn: () => api.emprestimos.getStats(),
  });
}

export function useCreateEmprestimo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: EmprestimoFormData) => api.emprestimos.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["emprestimos"] });
      queryClient.invalidateQueries({ queryKey: ["ativos"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useUpdateEmprestimo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<EmprestimoFormData>;
    }) => api.emprestimos.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["emprestimos"] });
      queryClient.invalidateQueries({ queryKey: ["emprestimos", id] });
    },
  });
}

export function useDevolverEmprestimo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: { responsavel_devolucao: string; observacoes?: string };
    }) => api.emprestimos.devolver(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["emprestimos"] });
      queryClient.invalidateQueries({ queryKey: ["ativos"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function useDeleteEmprestimo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.emprestimos.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["emprestimos"] });
    },
  });
}

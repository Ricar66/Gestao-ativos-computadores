import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { createColumnHelper } from "@tanstack/react-table";
import {
  Eye,
  History,
  Table,
  Filter,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  Wrench,
  TrendingDown,
  RotateCcw,
} from "lucide-react";
import toast from "react-hot-toast";
import { useMovimentacoes, useColaboradores } from "@/hooks/useApi";
import { DataTable } from "@/components/ui";
import { PageLoader } from "@/components/ui/LoadingSpinner";
import { TipoMovimentacaoBadge } from "@/components/ui/Badge";
import { formatarDataHora, cn } from "@/utils/helpers";
import type { Movimentacao, TipoMovimentacao } from "@/types";

const columnHelper = createColumnHelper<Movimentacao>();

// Ícone por tipo de movimentação
const iconePorTipo: Record<TipoMovimentacao, React.ReactNode> = {
  entrega: <ArrowRight className="w-4 h-4 text-success-500" />,
  devolucao: <ArrowLeft className="w-4 h-4 text-primary-500" />,
  troca: <RefreshCw className="w-4 h-4 text-info-500" />,
  manutencao: <Wrench className="w-4 h-4 text-warning-500" />,
  retorno_manutencao: <RotateCcw className="w-4 h-4 text-success-500" />,
  baixa: <TrendingDown className="w-4 h-4 text-danger-500" />,
};

// Cor de fundo por tipo
const corPorTipo: Record<TipoMovimentacao, string> = {
  entrega: "bg-success-100 border-success-300",
  devolucao: "bg-primary-100 border-primary-300",
  troca: "bg-info-100 border-info-300",
  manutencao: "bg-warning-100 border-warning-300",
  retorno_manutencao: "bg-success-100 border-success-300",
  baixa: "bg-danger-100 border-danger-300",
};

export default function Movimentacoes() {
  const navigate = useNavigate();
  const { data: movimentacoes, isLoading } = useMovimentacoes();
  const { data: colaboradores } = useColaboradores();

  // Visualização atual
  const [visualizacao, setVisualizacao] = useState<"timeline" | "tabela">("timeline");

  // Filtros
  const [filtroTipo, setFiltroTipo] = useState<TipoMovimentacao | "">("");
  const [filtroColaborador, setFiltroColaborador] = useState("");
  const [filtroDataInicio, setFiltroDataInicio] = useState("");
  const [filtroDataFim, setFiltroDataFim] = useState("");

  // Dados filtrados
  const dadosFiltrados = useMemo(() => {
    if (!movimentacoes) return [];

    return movimentacoes.filter((mov) => {
      if (filtroTipo && mov.tipo !== filtroTipo) return false;
      if (
        filtroColaborador &&
        mov.colaborador_origem_id !== filtroColaborador &&
        mov.colaborador_destino_id !== filtroColaborador
      )
        return false;
      if (filtroDataInicio && mov.data_movimentacao < filtroDataInicio) return false;
      if (filtroDataFim && mov.data_movimentacao > filtroDataFim + "T23:59:59") return false;
      return true;
    });
  }, [movimentacoes, filtroTipo, filtroColaborador, filtroDataInicio, filtroDataFim]);

  // Agrupar por data para timeline
  const movimentacoesPorData = useMemo(() => {
    const grupos: Record<string, Movimentacao[]> = {};

    dadosFiltrados.forEach((mov) => {
      const data = mov.data_movimentacao.split("T")[0];
      if (!grupos[data]) {
        grupos[data] = [];
      }
      grupos[data].push(mov);
    });

    return Object.entries(grupos).sort((a, b) => b[0].localeCompare(a[0]));
  }, [dadosFiltrados]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("data_movimentacao", {
        header: "Data/Hora",
        cell: (info) => formatarDataHora(info.getValue()),
      }),
      columnHelper.accessor("tipo", {
        header: "Tipo",
        cell: (info) => <TipoMovimentacaoBadge tipo={info.getValue()} />,
      }),
      columnHelper.display({
        id: "ativo",
        header: "Ativo",
        cell: (info) => (
          <div>
            <p className="font-medium">
              {info.row.original.ativo_marca} {info.row.original.ativo_modelo}
            </p>
            <p className="text-xs text-gray-500">
              Pat: {info.row.original.ativo_patrimonio || "N/A"}
            </p>
          </div>
        ),
      }),
      columnHelper.accessor("colaborador_origem_nome", {
        header: "Origem",
        cell: (info) => info.getValue() || "-",
      }),
      columnHelper.accessor("colaborador_destino_nome", {
        header: "Destino",
        cell: (info) => info.getValue() || "-",
      }),
      columnHelper.accessor("responsavel", {
        header: "Responsável",
        cell: (info) => info.getValue(),
      }),
      columnHelper.accessor("observacoes", {
        header: "Observações",
        cell: (info) => (
          <span className="text-sm text-gray-500 truncate max-w-[200px] block">
            {info.getValue() || "-"}
          </span>
        ),
      }),
      columnHelper.display({
        id: "acoes",
        header: "",
        cell: (info) => (
          <button
            onClick={() => navigate(`/ativos/${info.row.original.ativo_id}`)}
            className="btn-icon"
            title="Ver ativo"
          >
            <Eye className="w-4 h-4" />
          </button>
        ),
      }),
    ],
    [navigate]
  );

  const handleExportar = async () => {
    try {
      const path = await window.electron.exportacao.exportarExcel("movimentacoes");
      toast.success("Arquivo exportado com sucesso");
      window.electron.shell.showItemInFolder(path as string);
    } catch {
      toast.error("Erro ao exportar");
    }
  };

  const limparFiltros = () => {
    setFiltroTipo("");
    setFiltroColaborador("");
    setFiltroDataInicio("");
    setFiltroDataFim("");
  };

  const temFiltros = filtroTipo || filtroColaborador || filtroDataInicio || filtroDataFim;

  // Formatar data para exibição na timeline
  const formatarDataGrupo = (data: string) => {
    const hoje = new Date().toISOString().split("T")[0];
    const ontem = new Date(Date.now() - 86400000).toISOString().split("T")[0];

    if (data === hoje) return "Hoje";
    if (data === ontem) return "Ontem";

    return new Date(data + "T12:00:00").toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <History className="w-7 h-7 text-primary-600" />
            Movimentações
          </h1>
          <p className="text-gray-500 mt-1">
            {dadosFiltrados.length} de {movimentacoes?.length || 0} registros
          </p>
        </div>

        {/* Toggle Visualização */}
        <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setVisualizacao("timeline")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
              visualizacao === "timeline"
                ? "bg-white shadow text-primary-700"
                : "text-gray-600 hover:text-gray-900"
            )}
          >
            <History className="w-4 h-4" />
            Timeline
          </button>
          <button
            onClick={() => setVisualizacao("tabela")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
              visualizacao === "tabela"
                ? "bg-white shadow text-primary-700"
                : "text-gray-600 hover:text-gray-900"
            )}
          >
            <Table className="w-4 h-4" />
            Tabela
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="card p-4">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Filtros</span>
          {temFiltros && (
            <button
              onClick={limparFiltros}
              className="text-xs text-primary-600 hover:underline ml-2"
            >
              Limpar filtros
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="filtro-tipo" className="label">Tipo</label>
            <select
              id="filtro-tipo"
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value as TipoMovimentacao | "")}
              className="select"
            >
              <option value="">Todos</option>
              <option value="entrega">Entrega</option>
              <option value="devolucao">Devolução</option>
              <option value="troca">Troca</option>
              <option value="manutencao">Manutenção</option>
              <option value="retorno_manutencao">Retorno Manutenção</option>
              <option value="baixa">Baixa</option>
            </select>
          </div>
          <div>
            <label htmlFor="filtro-colaborador" className="label">Colaborador</label>
            <select
              id="filtro-colaborador"
              value={filtroColaborador}
              onChange={(e) => setFiltroColaborador(e.target.value)}
              className="select"
            >
              <option value="">Todos</option>
              {colaboradores?.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filtro-data-inicio" className="label">Data Início</label>
            <input
              id="filtro-data-inicio"
              type="date"
              value={filtroDataInicio}
              onChange={(e) => setFiltroDataInicio(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="filtro-data-fim" className="label">Data Fim</label>
            <input
              id="filtro-data-fim"
              type="date"
              value={filtroDataFim}
              onChange={(e) => setFiltroDataFim(e.target.value)}
              className="input"
            />
          </div>
        </div>
      </div>

      {/* Conteúdo */}
      {visualizacao === "timeline" ? (
        /* Timeline */
        <div className="space-y-6">
          {movimentacoesPorData.length === 0 ? (
            <div className="card p-12 text-center">
              <History className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900">Nenhuma movimentação</h3>
              <p className="text-gray-500 mt-1">
                As movimentações serão exibidas aqui quando realizadas.
              </p>
            </div>
          ) : (
            movimentacoesPorData.map(([data, movs]) => (
              <div key={data} className="relative">
                {/* Data */}
                <div className="sticky top-0 z-10 bg-gray-50 py-2 px-4 rounded-lg mb-4">
                  <h3 className="text-sm font-semibold text-gray-700 capitalize">
                    {formatarDataGrupo(data)}
                  </h3>
                </div>

                {/* Movimentações do dia */}
                <div className="space-y-4 ml-4 border-l-2 border-gray-200 pl-6">
                  {movs.map((mov) => (
                    <div
                      key={mov.id}
                      className={cn(
                        "relative card p-4 border-l-4",
                        corPorTipo[mov.tipo]
                      )}
                    >
                      {/* Ponto na timeline */}
                      <div className="absolute -left-[33px] top-4 w-4 h-4 rounded-full bg-white border-2 border-gray-300 flex items-center justify-center">
                        {iconePorTipo[mov.tipo]}
                      </div>

                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-2">
                            <TipoMovimentacaoBadge tipo={mov.tipo} />
                            <span className="text-xs text-gray-500">
                              {formatarDataHora(mov.data_movimentacao).split(" ")[1]}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 mb-2">
                            <span className="font-medium text-gray-900">
                              {mov.ativo_marca} {mov.ativo_modelo}
                            </span>
                            <span className="text-xs text-gray-500 font-mono">
                              {mov.ativo_patrimonio || mov.ativo_serial || ""}
                            </span>
                          </div>

                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            {mov.colaborador_origem_nome && (
                              <span>
                                De: <strong>{mov.colaborador_origem_nome}</strong>
                              </span>
                            )}
                            {mov.colaborador_destino_nome && (
                              <span>
                                Para: <strong>{mov.colaborador_destino_nome}</strong>
                              </span>
                            )}
                          </div>

                          {mov.observacoes && (
                            <p className="text-sm text-gray-500 mt-2 italic">
                              "{mov.observacoes}"
                            </p>
                          )}

                          <p className="text-xs text-gray-400 mt-2">
                            Responsável: {mov.responsavel}
                          </p>
                        </div>

                        <button
                          onClick={() => navigate(`/ativos/${mov.ativo_id}`)}
                          className="btn-icon shrink-0"
                          title="Ver ativo"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Tabela */
        <div className="card">
          <DataTable
            data={dadosFiltrados}
            columns={columns}
            searchPlaceholder="Buscar por ativo, colaborador..."
            onExport={handleExportar}
            emptyMessage="Nenhuma movimentação"
            emptyDescription="As movimentações serão exibidas aqui quando realizadas."
          />
        </div>
      )}
    </div>
  );
}

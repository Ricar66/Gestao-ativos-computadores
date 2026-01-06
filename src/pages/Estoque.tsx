import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { createColumnHelper } from "@tanstack/react-table";
import {
  Package,
  Filter,
  Eye,
  Edit,
  Wrench,
  ArrowRight,
  AlertTriangle,
  Copy,
  MoreVertical,
  TrendingDown,
  Plus,
  FileText,
  UserPlus,
} from "lucide-react";
import { Menu } from "@headlessui/react";
import toast from "react-hot-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  DataTable,
  Modal,
  ConfirmDialog,
  StatusAtivoBadge,
} from "@/components/ui";
import { PageLoader } from "@/components/ui/LoadingSpinner";
import AtivoForm from "@/components/forms/AtivoForm";
import MovimentacaoForm from "@/components/forms/MovimentacaoForm";
import type { Ativo, EstoqueStats, Colaborador, TipoTermo } from "@/types";
import { cn, valoresUnicos } from "@/utils/helpers";
import { useFiliais, useColaboradores, useCentrosCusto } from "@/hooks/useApi";

const columnHelper = createColumnHelper<Ativo>();

export default function Estoque() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: filiais } = useFiliais();
  const { data: colaboradores } = useColaboradores();
  const { data: centrosCusto } = useCentrosCusto();

  // Query para estoque
  const { data: estoque, isLoading } = useQuery({
    queryKey: ["estoque"],
    queryFn: () => window.electron.ativos.getEstoque() as Promise<Ativo[]>,
  });

  // Query para estatísticas
  const { data: stats } = useQuery({
    queryKey: ["estoque-stats"],
    queryFn: () => window.electron.ativos.getEstoqueStats() as Promise<EstoqueStats>,
  });

  const [modalNovoAberto, setModalNovoAberto] = useState(false);
  const [modalEditarAberto, setModalEditarAberto] = useState(false);
  const [modalMovimentacaoAberto, setModalMovimentacaoAberto] = useState(false);
  const [modalGerarTermoAberto, setModalGerarTermoAberto] = useState(false);
  const [ativoSelecionado, setAtivoSelecionado] = useState<Ativo | null>(null);
  const [confirmarBaixa, setConfirmarBaixa] = useState(false);

  // Filtros
  const [filtroTipo, setFiltroTipo] = useState("");
  const [filtroMarca, setFiltroMarca] = useState("");
  const [filtroFilial, setFiltroFilial] = useState("");
  const [filtroPendente, setFiltroPendente] = useState<"" | "sim" | "nao">("");
  const [filtroDuplicidade, setFiltroDuplicidade] = useState<"" | "sim" | "nao">("");

  // Valores únicos para filtros
  const tiposUnicos = useMemo(
    () => valoresUnicos(estoque || [], "tipo"),
    [estoque]
  );
  const marcasUnicas = useMemo(
    () => valoresUnicos(estoque || [], "marca"),
    [estoque]
  );

  // Dados filtrados
  const dadosFiltrados = useMemo(() => {
    if (!estoque) return [];

    return estoque.filter((ativo) => {
      if (filtroTipo && ativo.tipo !== filtroTipo) return false;
      if (filtroMarca && ativo.marca !== filtroMarca) return false;
      if (filtroFilial && ativo.filial_id !== filtroFilial) return false;
      if (filtroPendente === "sim" && !ativo.pendente_revisao) return false;
      if (filtroPendente === "nao" && ativo.pendente_revisao) return false;
      if (filtroDuplicidade === "sim" && !ativo.possivel_duplicidade) return false;
      if (filtroDuplicidade === "nao" && ativo.possivel_duplicidade) return false;
      return true;
    });
  }, [estoque, filtroTipo, filtroMarca, filtroFilial, filtroPendente, filtroDuplicidade]);

  // Mutation para baixa
  const baixaMutation = useMutation({
    mutationFn: async (id: string) => {
      await window.electron.ativos.update(id, { status: "baixado" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["estoque"] });
      queryClient.invalidateQueries({ queryKey: ["estoque-stats"] });
      toast.success("Ativo baixado com sucesso");
      setConfirmarBaixa(false);
      setAtivoSelecionado(null);
    },
    onError: () => {
      toast.error("Erro ao baixar ativo");
    },
  });

  const columns = useMemo(
    () => [
      columnHelper.accessor("patrimonio", {
        header: "Patrimônio",
        cell: (info) => (
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm">{info.getValue() || "-"}</span>
            {info.row.original.pendente_revisao ? (
              <span title="Pendente de revisão">
                <AlertTriangle className="w-4 h-4 text-warning-500" />
              </span>
            ) : null}
            {info.row.original.possivel_duplicidade ? (
              <span title="Possível duplicidade">
                <Copy className="w-4 h-4 text-danger-500" />
              </span>
            ) : null}
          </div>
        ),
      }),
      columnHelper.accessor("tipo", {
        header: "Tipo",
        cell: (info) => info.getValue() || "-",
      }),
      columnHelper.accessor("marca", {
        header: "Marca",
        cell: (info) => info.getValue() || "-",
      }),
      columnHelper.accessor("modelo", {
        header: "Modelo",
        cell: (info) => info.getValue() || "-",
      }),
      columnHelper.accessor("numero_serie", {
        header: "Nº Série",
        cell: (info) => (
          <span className="font-mono text-xs">{info.getValue() || "-"}</span>
        ),
      }),
      columnHelper.accessor("ano", {
        header: "Ano",
        cell: (info) => info.getValue() || "-",
      }),
      columnHelper.accessor("filial_descricao", {
        header: "Filial",
        cell: (info) => info.getValue() || "-",
      }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusAtivoBadge status={info.getValue()} />,
      }),
      columnHelper.display({
        id: "acoes",
        header: "",
        cell: (info) => (
          <Menu as="div" className="relative">
            <Menu.Button className="btn-icon">
              <MoreVertical className="w-4 h-4" />
            </Menu.Button>
            <Menu.Items className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-100 py-1 z-10">
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={() => navigate(`/ativos/${info.row.original.id}`)}
                    className={cn(
                      "flex items-center gap-2 w-full px-4 py-2 text-sm",
                      active && "bg-gray-50"
                    )}
                  >
                    <Eye className="w-4 h-4" />
                    Ver detalhes
                  </button>
                )}
              </Menu.Item>
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={() => {
                      setAtivoSelecionado(info.row.original);
                      setModalEditarAberto(true);
                    }}
                    className={cn(
                      "flex items-center gap-2 w-full px-4 py-2 text-sm",
                      active && "bg-gray-50"
                    )}
                  >
                    <Edit className="w-4 h-4" />
                    Editar
                  </button>
                )}
              </Menu.Item>
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={() => {
                      setAtivoSelecionado(info.row.original);
                      setModalGerarTermoAberto(true);
                    }}
                    className={cn(
                      "flex items-center gap-2 w-full px-4 py-2 text-sm text-primary-600",
                      active && "bg-primary-50"
                    )}
                  >
                    <FileText className="w-4 h-4" />
                    Gerar Termo
                  </button>
                )}
              </Menu.Item>
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={() => {
                      setAtivoSelecionado(info.row.original);
                      setModalMovimentacaoAberto(true);
                    }}
                    className={cn(
                      "flex items-center gap-2 w-full px-4 py-2 text-sm text-success-600",
                      active && "bg-success-50"
                    )}
                  >
                    <ArrowRight className="w-4 h-4" />
                    Entregar
                  </button>
                )}
              </Menu.Item>
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={() => {
                      setAtivoSelecionado(info.row.original);
                      // Pré-selecionar manutenção
                      setModalMovimentacaoAberto(true);
                    }}
                    className={cn(
                      "flex items-center gap-2 w-full px-4 py-2 text-sm text-warning-600",
                      active && "bg-warning-50"
                    )}
                  >
                    <Wrench className="w-4 h-4" />
                    Manutenção
                  </button>
                )}
              </Menu.Item>
              <hr className="my-1" />
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={() => {
                      setAtivoSelecionado(info.row.original);
                      setConfirmarBaixa(true);
                    }}
                    className={cn(
                      "flex items-center gap-2 w-full px-4 py-2 text-sm text-danger-600",
                      active && "bg-danger-50"
                    )}
                  >
                    <TrendingDown className="w-4 h-4" />
                    Dar baixa
                  </button>
                )}
              </Menu.Item>
            </Menu.Items>
          </Menu>
        ),
      }),
    ],
    [navigate]
  );

  const handleExportar = async () => {
    try {
      const path = await window.electron.exportacao.exportarExcel("ativos", {
        status: "em_estoque",
      });
      toast.success("Arquivo exportado com sucesso");
      window.electron.shell.showItemInFolder(path as string);
    } catch {
      toast.error("Erro ao exportar");
    }
  };

  const limparFiltros = () => {
    setFiltroTipo("");
    setFiltroMarca("");
    setFiltroFilial("");
    setFiltroPendente("");
    setFiltroDuplicidade("");
  };

  const temFiltros =
    filtroTipo || filtroMarca || filtroFilial || filtroPendente || filtroDuplicidade;

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Package className="w-7 h-7 text-primary-600" />
            Estoque
          </h1>
          <p className="text-gray-500 mt-1">
            {dadosFiltrados.length} de {estoque?.length || 0} ativos em estoque
          </p>
        </div>
        <button
          onClick={() => setModalNovoAberto(true)}
          className="btn-primary"
        >
          <Plus className="w-5 h-5" />
          Novo Ativo
        </button>
      </div>

      {/* Cards de Estatísticas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="text-sm text-gray-500">Total em Estoque</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">
            {stats?.total || 0}
          </div>
        </div>
        <div className="card p-4">
          <div className="text-sm text-gray-500">Tipos Diferentes</div>
          <div className="text-2xl font-bold text-primary-600 mt-1">
            {stats?.porTipo?.length || 0}
          </div>
        </div>
        <div className="card p-4">
          <div className="text-sm text-gray-500 flex items-center gap-1">
            <AlertTriangle className="w-4 h-4 text-warning-500" />
            Pendentes Revisão
          </div>
          <div className="text-2xl font-bold text-warning-600 mt-1">
            {stats?.pendentesRevisao || 0}
          </div>
        </div>
        <div className="card p-4">
          <div className="text-sm text-gray-500 flex items-center gap-1">
            <Copy className="w-4 h-4 text-danger-500" />
            Duplicidades
          </div>
          <div className="text-2xl font-bold text-danger-600 mt-1">
            {stats?.comDuplicidade || 0}
          </div>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label htmlFor="filtro-tipo" className="label">Tipo</label>
            <select
              id="filtro-tipo"
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              className="select"
            >
              <option value="">Todos</option>
              {tiposUnicos.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filtro-marca" className="label">Marca</label>
            <select
              id="filtro-marca"
              value={filtroMarca}
              onChange={(e) => setFiltroMarca(e.target.value)}
              className="select"
            >
              <option value="">Todas</option>
              {marcasUnicas.map((marca) => (
                <option key={marca} value={marca}>
                  {marca}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filtro-filial" className="label">Filial</label>
            <select
              id="filtro-filial"
              value={filtroFilial}
              onChange={(e) => setFiltroFilial(e.target.value)}
              className="select"
            >
              <option value="">Todas</option>
              {filiais?.map((filial) => (
                <option key={filial.id} value={filial.id}>
                  {filial.descricao}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filtro-pendente" className="label">Pendente Revisão</label>
            <select
              id="filtro-pendente"
              value={filtroPendente}
              onChange={(e) => setFiltroPendente(e.target.value as "" | "sim" | "nao")}
              className="select"
            >
              <option value="">Todos</option>
              <option value="sim">Sim</option>
              <option value="nao">Não</option>
            </select>
          </div>
          <div>
            <label htmlFor="filtro-duplicidade" className="label">Duplicidade</label>
            <select
              id="filtro-duplicidade"
              value={filtroDuplicidade}
              onChange={(e) => setFiltroDuplicidade(e.target.value as "" | "sim" | "nao")}
              className="select"
            >
              <option value="">Todos</option>
              <option value="sim">Sim</option>
              <option value="nao">Não</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabela */}
      <div className="card">
        <DataTable
          data={dadosFiltrados}
          columns={columns}
          searchPlaceholder="Buscar por patrimônio, série, marca, modelo..."
          onExport={handleExportar}
          emptyMessage="Nenhum ativo em estoque"
          emptyDescription="Todos os ativos estão alocados ou não há ativos cadastrados."
        />
      </div>

      {/* Modal Editar Ativo */}
      <Modal
        open={modalEditarAberto}
        onClose={() => {
          setModalEditarAberto(false);
          setAtivoSelecionado(null);
        }}
        title="Editar Ativo"
        size="lg"
      >
        {ativoSelecionado && (
          <AtivoForm
            ativo={ativoSelecionado}
            onSuccess={() => {
              setModalEditarAberto(false);
              setAtivoSelecionado(null);
              queryClient.invalidateQueries({ queryKey: ["estoque"] });
              toast.success("Ativo atualizado com sucesso");
            }}
            onCancel={() => {
              setModalEditarAberto(false);
              setAtivoSelecionado(null);
            }}
          />
        )}
      </Modal>

      {/* Modal Movimentação */}
      <Modal
        open={modalMovimentacaoAberto}
        onClose={() => {
          setModalMovimentacaoAberto(false);
          setAtivoSelecionado(null);
        }}
        title="Nova Movimentação"
        size="lg"
      >
        {ativoSelecionado && (
          <MovimentacaoForm
            ativo={ativoSelecionado}
            onSuccess={() => {
              setModalMovimentacaoAberto(false);
              setAtivoSelecionado(null);
              queryClient.invalidateQueries({ queryKey: ["estoque"] });
              queryClient.invalidateQueries({ queryKey: ["estoque-stats"] });
              toast.success("Movimentação registrada com sucesso");
            }}
            onCancel={() => {
              setModalMovimentacaoAberto(false);
              setAtivoSelecionado(null);
            }}
          />
        )}
      </Modal>

      {/* Confirmar Baixa */}
      <ConfirmDialog
        open={confirmarBaixa}
        onClose={() => {
          setConfirmarBaixa(false);
          setAtivoSelecionado(null);
        }}
        onConfirm={() => ativoSelecionado && baixaMutation.mutate(ativoSelecionado.id)}
        title="Dar Baixa no Ativo"
        message={`Tem certeza que deseja dar baixa no ativo ${
          ativoSelecionado?.patrimonio || ativoSelecionado?.numero_serie
        }? O ativo será marcado como baixado.`}
        confirmText="Dar Baixa"
        type="danger"
        loading={baixaMutation.isPending}
      />

      {/* Modal Novo Ativo */}
      <Modal
        open={modalNovoAberto}
        onClose={() => setModalNovoAberto(false)}
        title="Novo Ativo para Estoque"
        size="lg"
      >
        <AtivoForm
          onSuccess={() => {
            setModalNovoAberto(false);
            queryClient.invalidateQueries({ queryKey: ["estoque"] });
            queryClient.invalidateQueries({ queryKey: ["estoque-stats"] });
            toast.success("Ativo cadastrado no estoque com sucesso");
          }}
          onCancel={() => setModalNovoAberto(false)}
          defaultStatus="em_estoque"
        />
      </Modal>

      {/* Modal Gerar Termo */}
      <Modal
        open={modalGerarTermoAberto}
        onClose={() => {
          setModalGerarTermoAberto(false);
          setAtivoSelecionado(null);
        }}
        title="Gerar Termo de Entrega"
        size="lg"
      >
        {ativoSelecionado && (
          <GerarTermoRapido
            ativo={ativoSelecionado}
            colaboradores={colaboradores || []}
            filiais={filiais || []}
            centrosCusto={centrosCusto || []}
            onSuccess={() => {
              setModalGerarTermoAberto(false);
              setAtivoSelecionado(null);
              queryClient.invalidateQueries({ queryKey: ["estoque"] });
              queryClient.invalidateQueries({ queryKey: ["estoque-stats"] });
              queryClient.invalidateQueries({ queryKey: ["termos"] });
            }}
            onCancel={() => {
              setModalGerarTermoAberto(false);
              setAtivoSelecionado(null);
            }}
          />
        )}
      </Modal>
    </div>
  );
}

// Componente para gerar termo rápido a partir do estoque
function GerarTermoRapido({
  ativo,
  colaboradores,
  filiais,
  centrosCusto,
  onSuccess,
  onCancel,
}: {
  ativo: Ativo;
  colaboradores: Colaborador[];
  filiais: { id: string; descricao: string }[];
  centrosCusto: { id: string; descricao: string }[];
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const queryClient = useQueryClient();

  const [modoColaborador, setModoColaborador] = useState<"existente" | "novo">("existente");
  const [colaboradorId, setColaboradorId] = useState("");
  const [tipo] = useState<TipoTermo>("entrega");
  const [responsavelTI, setResponsavelTI] = useState("");
  const [abrirPDF, setAbrirPDF] = useState(true);

  const [dadosTermo, setDadosTermo] = useState({
    dataEntrega: new Date().toISOString().split("T")[0],
    acessoriosTem: false,
    acessoriosQuais: "",
    observacoes: "",
  });

  const [novoColaborador, setNovoColaborador] = useState({
    nome: "",
    matricula: "",
    cargo: "",
    cpf: "",
    filial_id: "",
    centro_custo_id: "",
    gestor_id: "",
  });

  const colaboradorSelecionado = colaboradores.find((c) => c.id === colaboradorId);
  const gestorDoColaborador = colaboradorSelecionado?.gestor_id
    ? colaboradores.find((c) => c.id === colaboradorSelecionado.gestor_id)
    : null;

  // Mutation para criar colaborador
  const criarColaboradorMutation = useMutation({
    mutationFn: async (dados: typeof novoColaborador) => {
      return window.electron.colaboradores.createRapido(dados);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
    },
  });

  // Mutation para criar termo
  const criarTermoMutation = useMutation({
    mutationFn: async (dados: {
      colaborador_id: string;
      ativo_ids: string[];
      tipo: TipoTermo;
      responsavel: string;
      observacoes: string;
    }) => {
      return window.electron.termos.createComAtivos(dados);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["termos"] });
      queryClient.invalidateQueries({ queryKey: ["ativos"] });
      queryClient.invalidateQueries({ queryKey: ["estoque"] });
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!responsavelTI.trim()) {
      toast.error("Informe o responsável TI");
      return;
    }

    try {
      let colabId = colaboradorId;

      // Se modo novo colaborador, criar primeiro
      if (modoColaborador === "novo") {
        if (!novoColaborador.nome.trim()) {
          toast.error("Informe o nome do colaborador");
          return;
        }
        const novoColab = (await criarColaboradorMutation.mutateAsync(
          novoColaborador as any
        )) as Colaborador;
        colabId = novoColab.id;
      }

      if (!colabId) {
        toast.error("Selecione ou cadastre um colaborador");
        return;
      }

      // Criar termo com o ativo
      const termoResult = (await criarTermoMutation.mutateAsync({
        colaborador_id: colabId,
        ativo_ids: [ativo.id],
        tipo,
        responsavel: responsavelTI,
        observacoes: JSON.stringify(dadosTermo),
      })) as { id: string };

      toast.success("Termo criado com sucesso!");

      // Gerar e abrir PDF se solicitado
      if (abrirPDF && termoResult?.id) {
        try {
          const pdfPath = await window.electron.termos.gerarPDF(termoResult.id, "");
          if (pdfPath) {
            await window.electron.shell.openPath(pdfPath);
          }
        } catch (err) {
          console.error("Erro ao gerar PDF:", err);
          toast.error("Termo criado, mas erro ao gerar PDF");
        }
      }

      onSuccess();
    } catch (err) {
      console.error("Erro ao criar termo:", err);
      toast.error("Erro ao criar termo");
    }
  };

  const isPending = criarColaboradorMutation.isPending || criarTermoMutation.isPending;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Informações do Ativo */}
      <div className="bg-primary-50 border border-primary-200 rounded-lg p-4">
        <h3 className="font-semibold text-primary-900 flex items-center gap-2 mb-3">
          <Package className="w-5 h-5" />
          Ativo a ser entregue
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-gray-500">Tipo:</span>
            <p className="font-medium">{ativo.tipo}</p>
          </div>
          <div>
            <span className="text-gray-500">Marca/Modelo:</span>
            <p className="font-medium">{ativo.marca} {ativo.modelo}</p>
          </div>
          <div>
            <span className="text-gray-500">Patrimônio:</span>
            <p className="font-medium font-mono">{ativo.patrimonio || "-"}</p>
          </div>
          <div>
            <span className="text-gray-500">Nº Série:</span>
            <p className="font-medium font-mono">{ativo.numero_serie || "-"}</p>
          </div>
        </div>
      </div>

      {/* Seção Colaborador */}
      <div className="border rounded-lg p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold flex items-center gap-2">
            <UserPlus className="w-5 h-5" />
            Colaborador que receberá o equipamento
          </h3>
          <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
            <button
              type="button"
              onClick={() => setModoColaborador("existente")}
              className={cn(
                "px-3 py-1 rounded-md text-sm font-medium transition-colors",
                modoColaborador === "existente"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              Existente
            </button>
            <button
              type="button"
              onClick={() => setModoColaborador("novo")}
              className={cn(
                "px-3 py-1 rounded-md text-sm font-medium transition-colors",
                modoColaborador === "novo"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              Cadastrar Novo
            </button>
          </div>
        </div>

        {modoColaborador === "existente" ? (
          <div className="space-y-4">
            <div>
              <label htmlFor="colaborador-select" className="label">Selecionar Colaborador *</label>
              <select
                id="colaborador-select"
                value={colaboradorId}
                onChange={(e) => setColaboradorId(e.target.value)}
                className="select"
                required
              >
                <option value="">Selecione...</option>
                {colaboradores.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome} {c.matricula ? `(Mat: ${c.matricula})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {colaboradorSelecionado && (
              <div className="bg-gray-50 rounded-lg p-4 grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Nome:</span>
                  <p className="font-medium">{colaboradorSelecionado.nome}</p>
                </div>
                <div>
                  <span className="text-gray-500">Matrícula:</span>
                  <p className="font-medium">{colaboradorSelecionado.matricula || "-"}</p>
                </div>
                <div>
                  <span className="text-gray-500">Cargo:</span>
                  <p className="font-medium">{colaboradorSelecionado.cargo || "-"}</p>
                </div>
                <div>
                  <span className="text-gray-500">Área:</span>
                  <p className="font-medium">{colaboradorSelecionado.cc_descricao || colaboradorSelecionado.filial_descricao || "-"}</p>
                </div>
                <div>
                  <span className="text-gray-500">Gestor Direto:</span>
                  <p className="font-medium">{gestorDoColaborador?.nome || "-"}</p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="novo-nome" className="label">Nome *</label>
              <input
                id="novo-nome"
                value={novoColaborador.nome}
                onChange={(e) => setNovoColaborador({ ...novoColaborador, nome: e.target.value })}
                className="input"
                placeholder="Nome completo"
              />
            </div>
            <div>
              <label htmlFor="novo-matricula" className="label">Matrícula</label>
              <input
                id="novo-matricula"
                value={novoColaborador.matricula}
                onChange={(e) => setNovoColaborador({ ...novoColaborador, matricula: e.target.value })}
                className="input"
                placeholder="Número da matrícula"
              />
            </div>
            <div>
              <label htmlFor="novo-cargo" className="label">Cargo</label>
              <input
                id="novo-cargo"
                value={novoColaborador.cargo}
                onChange={(e) => setNovoColaborador({ ...novoColaborador, cargo: e.target.value })}
                className="input"
                placeholder="Cargo"
              />
            </div>
            <div>
              <label htmlFor="novo-cc" className="label">Área (Centro de Custo)</label>
              <select
                id="novo-cc"
                value={novoColaborador.centro_custo_id}
                onChange={(e) => setNovoColaborador({ ...novoColaborador, centro_custo_id: e.target.value })}
                className="select"
              >
                <option value="">Selecione...</option>
                {centrosCusto.map((cc) => (
                  <option key={cc.id} value={cc.id}>{cc.descricao}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="novo-filial" className="label">Filial</label>
              <select
                id="novo-filial"
                value={novoColaborador.filial_id}
                onChange={(e) => setNovoColaborador({ ...novoColaborador, filial_id: e.target.value })}
                className="select"
              >
                <option value="">Selecione...</option>
                {filiais.map((f) => (
                  <option key={f.id} value={f.id}>{f.descricao}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="novo-gestor" className="label">Gestor Direto</label>
              <select
                id="novo-gestor"
                value={novoColaborador.gestor_id}
                onChange={(e) => setNovoColaborador({ ...novoColaborador, gestor_id: e.target.value })}
                className="select"
              >
                <option value="">Selecione...</option>
                {colaboradores.map((c) => (
                  <option key={c.id} value={c.id}>{c.nome}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Acessórios */}
      <div className="border rounded-lg p-4 space-y-4">
        <h3 className="font-semibold">Acessórios</h3>
        <div className="flex items-center gap-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="acessorios"
              checked={dadosTermo.acessoriosTem}
              onChange={() => setDadosTermo({ ...dadosTermo, acessoriosTem: true })}
              className="w-4 h-4 text-primary-600"
            />
            <span>Sim</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="acessorios"
              checked={!dadosTermo.acessoriosTem}
              onChange={() => setDadosTermo({ ...dadosTermo, acessoriosTem: false, acessoriosQuais: "" })}
              className="w-4 h-4 text-primary-600"
            />
            <span>Não</span>
          </label>
        </div>
        {dadosTermo.acessoriosTem && (
          <div>
            <label htmlFor="acessorios-quais" className="label">Quais?</label>
            <input
              id="acessorios-quais"
              value={dadosTermo.acessoriosQuais}
              onChange={(e) => setDadosTermo({ ...dadosTermo, acessoriosQuais: e.target.value })}
              className="input"
              placeholder="Ex: Carregador, Mouse, Mochila"
            />
          </div>
        )}
      </div>

      {/* Observações */}
      <div>
        <label htmlFor="observacoes" className="label">Observações</label>
        <textarea
          id="observacoes"
          value={dadosTermo.observacoes}
          onChange={(e) => setDadosTermo({ ...dadosTermo, observacoes: e.target.value })}
          className="input min-h-[60px]"
          placeholder="Observações adicionais..."
        />
      </div>

      {/* Data de Entrega e Responsável TI */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="data-entrega" className="label">Data de Entrega *</label>
          <input
            id="data-entrega"
            type="date"
            value={dadosTermo.dataEntrega}
            onChange={(e) => setDadosTermo({ ...dadosTermo, dataEntrega: e.target.value })}
            className="input"
            required
          />
        </div>
        <div>
          <label htmlFor="responsavel-ti" className="label">Responsável TI *</label>
          <input
            id="responsavel-ti"
            value={responsavelTI}
            onChange={(e) => setResponsavelTI(e.target.value)}
            className="input"
            placeholder="Nome do responsável TI"
            required
          />
        </div>
      </div>

      {/* Opção de abrir PDF */}
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="abrir-pdf"
          checked={abrirPDF}
          onChange={(e) => setAbrirPDF(e.target.checked)}
          className="w-4 h-4 text-primary-600 rounded"
        />
        <label htmlFor="abrir-pdf" className="text-sm text-gray-700">
          Gerar e abrir PDF do termo após criar
        </label>
      </div>

      {/* Botões */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancelar
        </button>
        <button type="submit" disabled={isPending} className="btn-primary">
          {isPending ? "Criando..." : "Criar Termo e Entregar"}
        </button>
      </div>
    </form>
  );
}

import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { createColumnHelper } from "@tanstack/react-table";
import {
  AlertTriangle,
  Copy,
  Filter,
  Eye,
  Edit,
  Check,
  Trash2,
  Merge,
  MoreVertical,
} from "lucide-react";
import { Menu, Tab } from "@headlessui/react";
import toast from "react-hot-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  DataTable,
  Modal,
  ConfirmDialog,
} from "@/components/ui";
import { PageLoader } from "@/components/ui/LoadingSpinner";
import AtivoForm from "@/components/forms/AtivoForm";
import type { Ativo, RevisaoStats } from "@/types";
import { cn, valoresUnicos } from "@/utils/helpers";

const columnHelper = createColumnHelper<Ativo>();

export default function RevisaoDuplicidades() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Tab ativa
  const [tabAtiva, setTabAtiva] = useState<"pendentes" | "duplicidades">("pendentes");

  // Query para duplicidades
  const { data: duplicidades, isLoading: loadingDuplicidades } = useQuery({
    queryKey: ["duplicidades"],
    queryFn: () => window.electron.ativos.getDuplicidades() as Promise<Ativo[]>,
  });

  // Query para pendentes
  const { data: pendentes, isLoading: loadingPendentes } = useQuery({
    queryKey: ["pendentes-revisao"],
    queryFn: () => window.electron.ativos.getPendentes() as Promise<Ativo[]>,
  });

  // Query para estatísticas
  const { data: stats } = useQuery({
    queryKey: ["revisao-stats"],
    queryFn: () => window.electron.ativos.getRevisaoStats() as Promise<RevisaoStats>,
  });

  const [modalEditarAberto, setModalEditarAberto] = useState(false);
  const [modalCompararAberto, setModalCompararAberto] = useState(false);
  const [ativoSelecionado, setAtivoSelecionado] = useState<Ativo | null>(null);
  const [ativoComparado, setAtivoComparado] = useState<Ativo | null>(null);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [confirmarResolver, setConfirmarResolver] = useState(false);

  // Filtros
  const [filtroTipo, setFiltroTipo] = useState("");
  const [filtroMotivo, setFiltroMotivo] = useState("");

  const dados = tabAtiva === "pendentes" ? pendentes : duplicidades;
  const isLoading = tabAtiva === "pendentes" ? loadingPendentes : loadingDuplicidades;

  // Valores únicos para filtros
  const tiposUnicos = useMemo(() => valoresUnicos(dados || [], "tipo"), [dados]);
  const motivosUnicos = useMemo(
    () =>
      Array.from(
        new Set((pendentes || []).map((a) => {
          const ativoComCalculo = a as Ativo & { motivo_pendencia_calculado?: string };
          return ativoComCalculo.motivo_pendencia_calculado || a.motivo_pendencia;
        }).filter(Boolean))
      ) as string[],
    [pendentes]
  );

  // Dados filtrados
  const dadosFiltrados = useMemo(() => {
    if (!dados) return [];

    return dados.filter((ativo) => {
      if (filtroTipo && ativo.tipo !== filtroTipo) return false;
      if (filtroMotivo && tabAtiva === "pendentes") {
        const ativoComCalculo = ativo as Ativo & { motivo_pendencia_calculado?: string };
        const motivo = ativoComCalculo.motivo_pendencia_calculado || ativo.motivo_pendencia;
        if (motivo !== filtroMotivo) return false;
      }
      return true;
    });
  }, [dados, filtroTipo, filtroMotivo, tabAtiva]);

  // Mutation para resolver pendência
  const resolverPendenciaMutation = useMutation({
    mutationFn: async ({ id, dados }: { id: string; dados: Partial<Ativo> }) => {
      await window.electron.ativos.resolverPendencia(id, dados);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pendentes-revisao"] });
      queryClient.invalidateQueries({ queryKey: ["revisao-stats"] });
      toast.success("Pendência resolvida com sucesso");
      setConfirmarResolver(false);
      setAtivoSelecionado(null);
    },
    onError: () => {
      toast.error("Erro ao resolver pendência");
    },
  });

  // Mutation para resolver duplicidade
  const resolverDuplicidadeMutation = useMutation({
    mutationFn: async ({
      id,
      acao,
      dados,
    }: {
      id: string;
      acao: "manter" | "excluir" | "mesclar";
      dados?: Partial<Ativo>;
    }) => {
      await window.electron.ativos.resolverDuplicidade(id, acao, dados);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["duplicidades"] });
      queryClient.invalidateQueries({ queryKey: ["revisao-stats"] });
      toast.success("Duplicidade resolvida com sucesso");
      setConfirmarExclusao(false);
      setModalCompararAberto(false);
      setAtivoSelecionado(null);
      setAtivoComparado(null);
    },
    onError: () => {
      toast.error("Erro ao resolver duplicidade");
    },
  });

  // Buscar ativo duplicado para comparação
  const buscarDuplicado = async (ativo: Ativo) => {
    if (!ativo.duplicidade_ref) return;

    try {
      // duplicidade_ref pode ter formato "serial:ABC123" ou "patrimonio:P001"
      const ativos = (await window.electron.ativos.getAll()) as Ativo[];
      const [tipo, valor] = ativo.duplicidade_ref.split(":");

      const duplicado = ativos.find((a) => {
        if (a.id === ativo.id) return false;
        if (tipo === "serial") return a.numero_serie === valor;
        if (tipo === "patrimonio") return a.patrimonio === valor;
        return false;
      });

      if (duplicado) {
        setAtivoComparado(duplicado);
        setModalCompararAberto(true);
      } else {
        toast.error("Registro duplicado não encontrado");
      }
    } catch {
      toast.error("Erro ao buscar duplicado");
    }
  };

  const columnsPendentes = useMemo(
    () => [
      columnHelper.accessor("patrimonio", {
        header: "Patrimônio",
        cell: (info) => (
          <span className="font-mono text-sm">{info.getValue() || "-"}</span>
        ),
      }),
      columnHelper.accessor("numero_serie", {
        header: "Nº Série",
        cell: (info) => (
          <span className="font-mono text-xs">{info.getValue() || "-"}</span>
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
      columnHelper.display({
        id: "motivo",
        header: "Motivo",
        cell: (info) => {
          const ativo = info.row.original;
          // Usa o motivo calculado se disponível, senão o motivo_pendencia original
          const motivo = (ativo as Ativo & { motivo_pendencia_calculado?: string }).motivo_pendencia_calculado || ativo.motivo_pendencia || "Não especificado";
          return (
            <span className="text-warning-600 text-sm">
              {motivo}
            </span>
          );
        },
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
                    Editar e Resolver
                  </button>
                )}
              </Menu.Item>
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={() => {
                      setAtivoSelecionado(info.row.original);
                      setConfirmarResolver(true);
                    }}
                    className={cn(
                      "flex items-center gap-2 w-full px-4 py-2 text-sm text-success-600",
                      active && "bg-success-50"
                    )}
                  >
                    <Check className="w-4 h-4" />
                    Marcar como Resolvido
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

  const columnsDuplicidades = useMemo(
    () => [
      columnHelper.accessor("patrimonio", {
        header: "Patrimônio",
        cell: (info) => (
          <span className="font-mono text-sm">{info.getValue() || "-"}</span>
        ),
      }),
      columnHelper.accessor("numero_serie", {
        header: "Nº Série",
        cell: (info) => (
          <span className="font-mono text-xs">{info.getValue() || "-"}</span>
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
      columnHelper.display({
        id: "motivo_duplicidade",
        header: "Motivo",
        cell: (info) => {
          const ativo = info.row.original as Ativo & {
            motivo_duplicidade?: string;
            qtd_duplicados?: number;
          };
          const motivo = ativo.motivo_duplicidade || ativo.duplicidade_ref || "Duplicidade detectada";
          return (
            <div className="text-danger-600 text-xs">
              <span className="font-medium">{motivo}</span>
              {ativo.qtd_duplicados && ativo.qtd_duplicados > 1 && (
                <span className="ml-2 px-1.5 py-0.5 bg-danger-100 rounded text-danger-700">
                  {ativo.qtd_duplicados} ativos
                </span>
              )}
            </div>
          );
        },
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
                    onClick={() => {
                      setAtivoSelecionado(info.row.original);
                      buscarDuplicado(info.row.original);
                    }}
                    className={cn(
                      "flex items-center gap-2 w-full px-4 py-2 text-sm",
                      active && "bg-gray-50"
                    )}
                  >
                    <Merge className="w-4 h-4" />
                    Comparar
                  </button>
                )}
              </Menu.Item>
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={() => {
                      setAtivoSelecionado(info.row.original);
                      resolverDuplicidadeMutation.mutate({
                        id: info.row.original.id,
                        acao: "manter",
                      });
                    }}
                    className={cn(
                      "flex items-center gap-2 w-full px-4 py-2 text-sm text-success-600",
                      active && "bg-success-50"
                    )}
                  >
                    <Check className="w-4 h-4" />
                    Manter este
                  </button>
                )}
              </Menu.Item>
              <hr className="my-1" />
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={() => {
                      setAtivoSelecionado(info.row.original);
                      setConfirmarExclusao(true);
                    }}
                    className={cn(
                      "flex items-center gap-2 w-full px-4 py-2 text-sm text-danger-600",
                      active && "bg-danger-50"
                    )}
                  >
                    <Trash2 className="w-4 h-4" />
                    Excluir este
                  </button>
                )}
              </Menu.Item>
            </Menu.Items>
          </Menu>
        ),
      }),
    ],
    []
  );

  const limparFiltros = () => {
    setFiltroTipo("");
    setFiltroMotivo("");
  };

  const temFiltros = filtroTipo || filtroMotivo;

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <AlertTriangle className="w-7 h-7 text-warning-600" />
            Revisão de Ativos
          </h1>
          <p className="text-gray-500 mt-1">
            Resolva pendências e duplicidades importadas
          </p>
        </div>
      </div>

      {/* Cards de Estatísticas */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="card p-4">
          <div className="text-sm text-gray-500 flex items-center gap-1">
            <AlertTriangle className="w-4 h-4 text-warning-500" />
            Pendentes de Revisão
          </div>
          <div className="text-2xl font-bold text-warning-600 mt-1">
            {stats?.totalPendentes || 0}
          </div>
        </div>
        <div className="card p-4">
          <div className="text-sm text-gray-500 flex items-center gap-1">
            <Copy className="w-4 h-4 text-danger-500" />
            Possíveis Duplicidades
          </div>
          <div className="text-2xl font-bold text-danger-600 mt-1">
            {stats?.totalDuplicidades || 0}
          </div>
        </div>
        <div className="card p-4">
          <div className="text-sm text-gray-500">Total para Revisar</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">
            {(stats?.totalPendentes || 0) + (stats?.totalDuplicidades || 0)}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tab.Group
        selectedIndex={tabAtiva === "pendentes" ? 0 : 1}
        onChange={(index) => setTabAtiva(index === 0 ? "pendentes" : "duplicidades")}
      >
        <Tab.List className="flex space-x-1 rounded-xl bg-gray-100 p-1">
          <Tab
            className={({ selected }) =>
              cn(
                "w-full rounded-lg py-2.5 text-sm font-medium leading-5",
                "ring-white ring-opacity-60 ring-offset-2 ring-offset-primary-400 focus:outline-none focus:ring-2",
                selected
                  ? "bg-white shadow text-warning-700"
                  : "text-gray-600 hover:bg-white/[0.5] hover:text-gray-700"
              )
            }
          >
            <div className="flex items-center justify-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Pendentes de Revisão ({stats?.totalPendentes || 0})
            </div>
          </Tab>
          <Tab
            className={({ selected }) =>
              cn(
                "w-full rounded-lg py-2.5 text-sm font-medium leading-5",
                "ring-white ring-opacity-60 ring-offset-2 ring-offset-primary-400 focus:outline-none focus:ring-2",
                selected
                  ? "bg-white shadow text-danger-700"
                  : "text-gray-600 hover:bg-white/[0.5] hover:text-gray-700"
              )
            }
          >
            <div className="flex items-center justify-center gap-2">
              <Copy className="w-4 h-4" />
              Duplicidades ({stats?.totalDuplicidades || 0})
            </div>
          </Tab>
        </Tab.List>
      </Tab.Group>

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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="filtro-tipo">Tipo</label>
            <select
              id="filtro-tipo"
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              className="select"
              title="Filtrar por tipo"
              aria-label="Filtrar por tipo"
            >
              <option value="">Todos</option>
              {tiposUnicos.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </select>
          </div>
          {tabAtiva === "pendentes" && (
            <div>
              <label className="label" htmlFor="filtro-motivo">Motivo</label>
              <select
                id="filtro-motivo"
                value={filtroMotivo}
                onChange={(e) => setFiltroMotivo(e.target.value)}
                className="select"
                title="Filtrar por motivo"
                aria-label="Filtrar por motivo"
              >
                <option value="">Todos</option>
                {motivosUnicos.map((motivo) => (
                  <option key={motivo} value={motivo}>
                    {motivo}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Tabela */}
      <div className="card">
        <DataTable
          data={dadosFiltrados}
          columns={tabAtiva === "pendentes" ? columnsPendentes : columnsDuplicidades}
          searchPlaceholder="Buscar por patrimônio, série, marca, modelo..."
          emptyMessage={
            tabAtiva === "pendentes"
              ? "Nenhum ativo pendente de revisão"
              : "Nenhuma duplicidade encontrada"
          }
          emptyDescription={
            tabAtiva === "pendentes"
              ? "Todos os ativos foram revisados."
              : "Não há registros duplicados."
          }
        />
      </div>

      {/* Modal Editar Ativo */}
      <Modal
        open={modalEditarAberto}
        onClose={() => {
          setModalEditarAberto(false);
          setAtivoSelecionado(null);
        }}
        title="Editar e Resolver Pendência"
        size="lg"
      >
        {ativoSelecionado && (
          <AtivoForm
            ativo={ativoSelecionado}
            onSuccess={() => {
              setModalEditarAberto(false);
              setAtivoSelecionado(null);
              queryClient.invalidateQueries({ queryKey: ["pendentes-revisao"] });
              queryClient.invalidateQueries({ queryKey: ["revisao-stats"] });
              toast.success("Ativo atualizado e pendência resolvida");
            }}
            onCancel={() => {
              setModalEditarAberto(false);
              setAtivoSelecionado(null);
            }}
          />
        )}
      </Modal>

      {/* Modal Comparar Duplicados */}
      <Modal
        open={modalCompararAberto}
        onClose={() => {
          setModalCompararAberto(false);
          setAtivoSelecionado(null);
          setAtivoComparado(null);
        }}
        title="Comparar Registros Duplicados"
        size="xl"
      >
        {ativoSelecionado && ativoComparado && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Registro Novo (importado) */}
              <div className="border rounded-lg p-4 bg-warning-50 border-warning-200">
                <h3 className="font-semibold text-warning-700 mb-3 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Registro Novo (Importado)
                </h3>
                <dl className="space-y-2 text-sm">
                  <div>
                    <dt className="text-gray-500">Patrimônio</dt>
                    <dd className="font-mono">{ativoSelecionado.patrimonio || "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Nº Série</dt>
                    <dd className="font-mono">{ativoSelecionado.numero_serie || "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Tipo</dt>
                    <dd>{ativoSelecionado.tipo || "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Marca</dt>
                    <dd>{ativoSelecionado.marca || "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Modelo</dt>
                    <dd>{ativoSelecionado.modelo || "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Status</dt>
                    <dd>{ativoSelecionado.status}</dd>
                  </div>
                </dl>
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() =>
                      resolverDuplicidadeMutation.mutate({
                        id: ativoSelecionado.id,
                        acao: "manter",
                      })
                    }
                    className="btn-success text-sm flex-1"
                  >
                    <Check className="w-4 h-4" />
                    Manter este
                  </button>
                  <button
                    onClick={() =>
                      resolverDuplicidadeMutation.mutate({
                        id: ativoSelecionado.id,
                        acao: "excluir",
                      })
                    }
                    className="btn-danger text-sm flex-1"
                  >
                    <Trash2 className="w-4 h-4" />
                    Excluir
                  </button>
                </div>
              </div>

              {/* Registro Existente */}
              <div className="border rounded-lg p-4 bg-gray-50 border-gray-200">
                <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                  <Copy className="w-4 h-4" />
                  Registro Existente
                </h3>
                <dl className="space-y-2 text-sm">
                  <div>
                    <dt className="text-gray-500">Patrimônio</dt>
                    <dd className="font-mono">{ativoComparado.patrimonio || "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Nº Série</dt>
                    <dd className="font-mono">{ativoComparado.numero_serie || "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Tipo</dt>
                    <dd>{ativoComparado.tipo || "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Marca</dt>
                    <dd>{ativoComparado.marca || "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Modelo</dt>
                    <dd>{ativoComparado.modelo || "-"}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">Status</dt>
                    <dd>{ativoComparado.status}</dd>
                  </div>
                </dl>
                <div className="mt-4">
                  <button
                    onClick={() => navigate(`/ativos/${ativoComparado.id}`)}
                    className="btn-secondary text-sm w-full"
                  >
                    <Eye className="w-4 h-4" />
                    Ver detalhes
                  </button>
                </div>
              </div>
            </div>

            <div className="border-t pt-4">
              <button
                onClick={() => setModalCompararAberto(false)}
                className="btn-secondary w-full"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirmar Exclusão */}
      <ConfirmDialog
        open={confirmarExclusao}
        onClose={() => {
          setConfirmarExclusao(false);
          setAtivoSelecionado(null);
        }}
        onConfirm={() =>
          ativoSelecionado &&
          resolverDuplicidadeMutation.mutate({
            id: ativoSelecionado.id,
            acao: "excluir",
          })
        }
        title="Excluir Registro Duplicado"
        message={`Tem certeza que deseja excluir este registro duplicado? Esta ação não pode ser desfeita.`}
        confirmText="Excluir"
        type="danger"
        loading={resolverDuplicidadeMutation.isPending}
      />

      {/* Confirmar Resolver */}
      <ConfirmDialog
        open={confirmarResolver}
        onClose={() => {
          setConfirmarResolver(false);
          setAtivoSelecionado(null);
        }}
        onConfirm={() =>
          ativoSelecionado &&
          resolverPendenciaMutation.mutate({
            id: ativoSelecionado.id,
            dados: {},
          })
        }
        title="Marcar como Resolvido"
        message={`Deseja marcar este ativo como revisado sem fazer alterações?`}
        confirmText="Marcar como Resolvido"
        type="success"
        loading={resolverPendenciaMutation.isPending}
      />
    </div>
  );
}

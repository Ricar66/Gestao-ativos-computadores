import { useState, useMemo, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { createColumnHelper } from "@tanstack/react-table";
import {
  Plus,
  Filter,
  Eye,
  Edit,
  Trash2,
  MoreVertical,
  ArrowLeftRight,
  FileText,
} from "lucide-react";
import { Menu } from "@headlessui/react";
import toast from "react-hot-toast";
import { useAtivos, useDeleteAtivo, useFiliais } from "@/hooks/useApi";
import {
  DataTable,
  Modal,
  ConfirmDialog,
  StatusAtivoBadge,
} from "@/components/ui";
import { PageLoader } from "@/components/ui/LoadingSpinner";
import AtivoForm from "@/components/forms/AtivoForm";
import MovimentacaoForm from "@/components/forms/MovimentacaoForm";
import type { Ativo, StatusAtivo } from "@/types";
import { cn, valoresUnicos } from "@/utils/helpers";

const columnHelper = createColumnHelper<Ativo>();

export default function Ativos() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: ativos, isLoading } = useAtivos();
  const { data: filiais } = useFiliais();
  const deleteAtivo = useDeleteAtivo();

  const [modalNovoAberto, setModalNovoAberto] = useState(false);
  const [modalEditarAberto, setModalEditarAberto] = useState(false);
  const [modalMovimentacaoAberto, setModalMovimentacaoAberto] = useState(false);
  const [ativoSelecionado, setAtivoSelecionado] = useState<Ativo | null>(null);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);

  // Filtros
  const [filtroStatus, setFiltroStatus] = useState<StatusAtivo | "">("");
  const [filtroTipo, setFiltroTipo] = useState("");
  const [filtroMarca, setFiltroMarca] = useState("");
  const [filtroFilial, setFiltroFilial] = useState("");
  const [filtroEspecial, setFiltroEspecial] = useState<string>("");

  // Aplicar filtro da URL (ex: ?filter=sem_ano)
  useEffect(() => {
    const filterParam = searchParams.get("filter");
    if (filterParam) {
      setFiltroEspecial(filterParam);
    }
  }, [searchParams]);

  // Valores únicos para filtros
  const tiposUnicos = useMemo(
    () => valoresUnicos(ativos || [], "tipo"),
    [ativos]
  );
  const marcasUnicas = useMemo(
    () => valoresUnicos(ativos || [], "marca"),
    [ativos]
  );

  // Dados filtrados
  const dadosFiltrados = useMemo(() => {
    if (!ativos) return [];

    return ativos.filter((ativo) => {
      // Filtros especiais (da URL)
      if (filtroEspecial === "sem_ano" && ativo.ano) return false;
      if (filtroEspecial === "sem_termo" && ativo.termo_assinado) return false;

      // Filtros normais
      if (filtroStatus && ativo.status !== filtroStatus) return false;
      if (filtroTipo && ativo.tipo !== filtroTipo) return false;
      if (filtroMarca && ativo.marca !== filtroMarca) return false;
      if (filtroFilial && ativo.filial_id !== filtroFilial) return false;
      return true;
    });
  }, [ativos, filtroStatus, filtroTipo, filtroMarca, filtroFilial, filtroEspecial]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("patrimonio", {
        header: "Patrimônio",
        cell: (info) => (
          <span className="font-mono text-sm">{info.getValue() || "-"}</span>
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
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusAtivoBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("colaborador_nome", {
        header: "Colaborador",
        cell: (info) => info.getValue() || "-",
      }),
      columnHelper.accessor("filial_descricao", {
        header: "Filial",
        cell: (info) => info.getValue() || "-",
      }),
      columnHelper.accessor("termo_assinado", {
        header: "Termo",
        cell: (info) => (
          <span
            className={cn(
              "text-xs font-medium",
              info.getValue() ? "text-success-600" : "text-warning-600"
            )}
          >
            {info.getValue() ? "Assinado" : "Pendente"}
          </span>
        ),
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
                      setModalMovimentacaoAberto(true);
                    }}
                    className={cn(
                      "flex items-center gap-2 w-full px-4 py-2 text-sm",
                      active && "bg-gray-50"
                    )}
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                    Movimentar
                  </button>
                )}
              </Menu.Item>
              <Menu.Item>
                {({ active }) => (
                  <button
                    onClick={() =>
                      navigate(`/termos?ativo=${info.row.original.id}`)
                    }
                    className={cn(
                      "flex items-center gap-2 w-full px-4 py-2 text-sm",
                      active && "bg-gray-50"
                    )}
                  >
                    <FileText className="w-4 h-4" />
                    Gerar Termo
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
                    Excluir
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

  const handleExcluir = async () => {
    if (!ativoSelecionado) return;

    try {
      await deleteAtivo.mutateAsync(ativoSelecionado.id);
      toast.success("Ativo excluído com sucesso");
      setConfirmarExclusao(false);
      setAtivoSelecionado(null);
    } catch (error) {
      toast.error("Erro ao excluir ativo");
    }
  };

  const handleExportar = async () => {
    try {
      const path = await window.electron.exportacao.exportarExcel("ativos");
      toast.success("Arquivo exportado com sucesso");
      window.electron.shell.showItemInFolder(path as string);
    } catch (error) {
      toast.error("Erro ao exportar");
    }
  };

  const limparFiltros = () => {
    setFiltroStatus("");
    setFiltroTipo("");
    setFiltroMarca("");
    setFiltroFilial("");
    setFiltroEspecial("");
    // Limpar parâmetro da URL
    if (searchParams.has("filter")) {
      searchParams.delete("filter");
      setSearchParams(searchParams);
    }
  };

  const temFiltros = filtroStatus || filtroTipo || filtroMarca || filtroFilial || filtroEspecial;

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Ativos</h1>
          <p className="text-gray-500 mt-1">
            {dadosFiltrados.length} de {ativos?.length || 0} ativos
          </p>
        </div>
        <button
          onClick={() => setModalNovoAberto(true)}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          Novo Ativo
        </button>
      </div>

      {/* Indicador de Filtro Especial */}
      {filtroEspecial && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
              <Filter className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="font-medium text-amber-800">
                {filtroEspecial === "sem_ano" && "Filtrando: Ativos sem ano informado"}
                {filtroEspecial === "sem_termo" && "Filtrando: Ativos sem termo assinado"}
              </p>
              <p className="text-sm text-amber-600">
                {dadosFiltrados.length} ativo(s) encontrado(s)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={limparFiltros}
            className="btn-secondary text-amber-700 border-amber-300 hover:bg-amber-100"
          >
            Limpar filtro
          </button>
        </div>
      )}

      {/* Filtros */}
      <div className="card p-4">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Filtros</span>
          {temFiltros && !filtroEspecial && (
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
            <label htmlFor="filtro-status" className="label">Status</label>
            <select
              id="filtro-status"
              value={filtroStatus}
              onChange={(e) =>
                setFiltroStatus(e.target.value as StatusAtivo | "")
              }
              className="select"
            >
              <option value="">Todos</option>
              <option value="em_estoque">Em Estoque</option>
              <option value="em_uso">Em Uso</option>
              <option value="em_manutencao">Em Manutenção</option>
              <option value="baixado">Baixado</option>
            </select>
          </div>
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
        </div>
      </div>

      {/* Tabela */}
      <div className="card">
        <DataTable
          data={dadosFiltrados}
          columns={columns}
          searchPlaceholder="Buscar por patrimônio, série, marca, modelo..."
          onExport={handleExportar}
          emptyMessage="Nenhum ativo encontrado"
          emptyDescription="Cadastre um novo ativo ou ajuste os filtros."
        />
      </div>

      {/* Modal Novo Ativo */}
      <Modal
        open={modalNovoAberto}
        onClose={() => setModalNovoAberto(false)}
        title="Novo Ativo"
        size="lg"
      >
        <AtivoForm
          onSuccess={() => {
            setModalNovoAberto(false);
            toast.success("Ativo cadastrado com sucesso");
          }}
          onCancel={() => setModalNovoAberto(false)}
        />
      </Modal>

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
              toast.success("Movimentação registrada com sucesso");
            }}
            onCancel={() => {
              setModalMovimentacaoAberto(false);
              setAtivoSelecionado(null);
            }}
          />
        )}
      </Modal>

      {/* Confirmar Exclusão */}
      <ConfirmDialog
        open={confirmarExclusao}
        onClose={() => {
          setConfirmarExclusao(false);
          setAtivoSelecionado(null);
        }}
        onConfirm={handleExcluir}
        title="Excluir Ativo"
        message={`Tem certeza que deseja excluir o ativo ${
          ativoSelecionado?.patrimonio || ativoSelecionado?.numero_serie
        }? Esta ação não pode ser desfeita.`}
        confirmText="Excluir"
        type="danger"
        loading={deleteAtivo.isPending}
      />
    </div>
  );
}

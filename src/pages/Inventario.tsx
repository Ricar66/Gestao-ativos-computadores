import { useState } from "react";
import {
  Search,
  CheckCircle,
  BarChart3,
  RefreshCw,
  ListFilter,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  useConferirInventario,
  useMarcarConferido,
  useRelatorioInventario,
  useReiniciarInventario,
  usePendentesInventario,
} from "@/hooks/useApi";
import { StatusAtivoBadge } from "@/components/ui/Badge";
import { PageLoader } from "@/components/ui/LoadingSpinner";
import { ConfirmDialog } from "@/components/ui";
import { cn, formatarData } from "@/utils/helpers";
import type { Ativo } from "@/types";

export default function Inventario() {
  const [busca, setBusca] = useState("");
  const [resultados, setResultados] = useState<Ativo[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [mostrarPendentes, setMostrarPendentes] = useState(false);
  const [confirmarReiniciar, setConfirmarReiniciar] = useState(false);

  const conferir = useConferirInventario();
  const marcar = useMarcarConferido();
  const { data: relatorio, isLoading } = useRelatorioInventario();
  const reiniciar = useReiniciarInventario();
  const { data: pendentes, isLoading: loadingPendentes } =
    usePendentesInventario();

  const handleBuscar = async () => {
    if (!busca.trim()) return;
    setBuscando(true);
    try {
      const result = await conferir.mutateAsync(busca);
      setResultados(result);
      if (result.length === 0) toast.error("Nenhum ativo encontrado");
    } catch (error) {
      toast.error("Erro na busca");
    } finally {
      setBuscando(false);
    }
  };

  const handleMarcar = async (ativo: Ativo) => {
    try {
      await marcar.mutateAsync({ ativoId: ativo.id });
      toast.success("Ativo conferido!");
      setResultados((prev) =>
        prev.map((a) =>
          a.id === ativo.id
            ? {
                ...a,
                inventario_conferido: 1,
                data_ultimo_inventario: new Date().toISOString(),
              }
            : a
        )
      );
    } catch (error) {
      toast.error("Erro ao marcar");
    }
  };

  const handleReiniciar = async () => {
    try {
      await reiniciar.mutateAsync();
      toast.success("Inventário reiniciado! Todos os ativos estão pendentes.");
      setConfirmarReiniciar(false);
      setResultados([]);
    } catch (error) {
      toast.error("Erro ao reiniciar inventário");
    }
  };

  if (isLoading) return <PageLoader />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventário</h1>
          <p className="text-gray-500 mt-1">Conferência de ativos físicos</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMostrarPendentes(!mostrarPendentes)}
            className={cn(
              "btn-secondary",
              mostrarPendentes &&
                "bg-primary-50 border-primary-300 text-primary-700"
            )}
          >
            <ListFilter className="w-4 h-4" />
            {mostrarPendentes ? "Ocultar Pendentes" : "Ver Pendentes"}
          </button>
          <button
            type="button"
            onClick={() => setConfirmarReiniciar(true)}
            className="btn-secondary text-danger-600 border-danger-300 hover:bg-danger-50"
          >
            <RefreshCw className="w-4 h-4" />
            Reiniciar Inventário
          </button>
        </div>
      </div>

      {/* Progresso */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Progresso do Inventário</h2>
          <span className="text-2xl font-bold text-primary-600">
            {relatorio?.porcentagem || 0}%
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-4">
          <div
            className={cn(
              "h-4 rounded-full transition-all",
              (relatorio?.porcentagem || 0) === 100
                ? "bg-success-500"
                : "bg-primary-600",
              `w-[${relatorio?.porcentagem || 0}%]`
            )}
          />
        </div>
        <div className="flex justify-between mt-2 text-sm text-gray-500">
          <span className="text-success-600 font-medium">
            {relatorio?.conferidos || 0} conferidos
          </span>
          <span className="text-warning-600 font-medium">
            {relatorio?.pendentes || 0} pendentes
          </span>
          <span>{relatorio?.total || 0} total</span>
        </div>
      </div>

      {/* Lista de Pendentes */}
      {mostrarPendentes && (
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ListFilter className="w-5 h-5 text-gray-500" />
              <h2 className="font-semibold">Ativos Pendentes de Conferência</h2>
            </div>
            <span className="text-sm text-gray-500">
              {pendentes?.length || 0} pendentes
            </span>
          </div>
          <div className="max-h-96 overflow-y-auto divide-y">
            {loadingPendentes ? (
              <div className="p-8 text-center text-gray-500">Carregando...</div>
            ) : pendentes && pendentes.length > 0 ? (
              pendentes.map((ativo) => (
                <div
                  key={ativo.id}
                  className="px-6 py-3 flex items-center justify-between hover:bg-gray-50"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <span className="font-medium">
                        {ativo.marca} {ativo.modelo}
                      </span>
                      <StatusAtivoBadge status={ativo.status} />
                    </div>
                    <div className="text-sm text-gray-500 mt-1">
                      <span className="font-mono">
                        {ativo.patrimonio || ativo.numero_serie || "-"}
                      </span>
                      {" • "}
                      {ativo.tipo}
                      {ativo.filial_descricao && ` • ${ativo.filial_descricao}`}
                      {ativo.colaborador_nome && ` • ${ativo.colaborador_nome}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleMarcar(ativo)}
                    className="btn-success btn-sm"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Conferir
                  </button>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-success-600">
                <CheckCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p className="font-medium">Todos os ativos foram conferidos!</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Busca */}
      <div className="card p-6">
        <h2 className="font-semibold mb-4">Conferir Ativo</h2>
        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleBuscar()}
              placeholder="Digite o número de série ou patrimônio..."
              className="input pl-10 text-lg"
              autoFocus
            />
          </div>
          <button
            type="button"
            onClick={handleBuscar}
            disabled={buscando}
            className="btn-primary px-8"
          >
            {buscando ? "Buscando..." : "Buscar"}
          </button>
        </div>

        {/* Resultados */}
        {resultados.length > 0 && (
          <div className="mt-6 space-y-4">
            {resultados.map((ativo) => (
              <div
                key={ativo.id}
                className={cn(
                  "p-4 rounded-lg border-2",
                  ativo.inventario_conferido
                    ? "border-success-200 bg-success-50"
                    : "border-gray-200"
                )}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <p className="font-semibold text-lg">
                        {ativo.marca} {ativo.modelo}
                      </p>
                      <StatusAtivoBadge status={ativo.status} />
                    </div>
                    <div className="grid grid-cols-2 gap-x-8 gap-y-1 mt-2 text-sm">
                      <p>
                        <span className="text-gray-500">Patrimônio:</span>{" "}
                        <span className="font-mono">
                          {ativo.patrimonio || "-"}
                        </span>
                      </p>
                      <p>
                        <span className="text-gray-500">Série:</span>{" "}
                        <span className="font-mono">
                          {ativo.numero_serie || "-"}
                        </span>
                      </p>
                      <p>
                        <span className="text-gray-500">Tipo:</span>{" "}
                        {ativo.tipo}
                      </p>
                      <p>
                        <span className="text-gray-500">Filial:</span>{" "}
                        {ativo.filial_descricao || "-"}
                      </p>
                      <p>
                        <span className="text-gray-500">Colaborador:</span>{" "}
                        {ativo.colaborador_nome || "Estoque"}
                      </p>
                      <p>
                        <span className="text-gray-500">
                          Última conferência:
                        </span>{" "}
                        {formatarData(ativo.data_ultimo_inventario)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    {ativo.inventario_conferido ? (
                      <div className="flex items-center gap-2 text-success-600">
                        <CheckCircle className="w-8 h-8" />
                        <span className="font-medium">Conferido</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleMarcar(ativo)}
                        className="btn-success"
                      >
                        <CheckCircle className="w-5 h-5" />
                        Marcar como Conferido
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Por Filial */}
      {relatorio?.porFilial && relatorio.porFilial.length > 0 && (
        <div className="card">
          <div className="card-header flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-gray-500" />
            <h2 className="font-semibold">Por Filial</h2>
          </div>
          <div className="divide-y">
            {relatorio.porFilial.map((item, i) => {
              const porcentagem =
                item.total > 0
                  ? Math.round((item.conferidos / item.total) * 100)
                  : 0;
              return (
                <div key={i} className="px-6 py-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{item.filial}</span>
                    <span className="text-sm text-gray-500">
                      {porcentagem}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                    <div
                      className={cn(
                        "h-2 rounded-full transition-all",
                        porcentagem === 100
                          ? "bg-success-500"
                          : "bg-primary-500",
                        `w-[${porcentagem}%]`
                      )}
                    />
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="text-success-600">
                      {item.conferidos} conferidos
                    </span>
                    <span className="text-gray-400">|</span>
                    <span className="text-warning-600">
                      {item.pendentes} pendentes
                    </span>
                    <span className="text-gray-400">|</span>
                    <span>{item.total} total</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Confirmar Reiniciar */}
      <ConfirmDialog
        open={confirmarReiniciar}
        onClose={() => setConfirmarReiniciar(false)}
        onConfirm={handleReiniciar}
        title="Reiniciar Inventário"
        message="Tem certeza que deseja reiniciar o inventário? Todos os ativos serão marcados como pendentes de conferência. Esta ação não pode ser desfeita."
        confirmText="Reiniciar"
        type="danger"
        loading={reiniciar.isPending}
      />
    </div>
  );
}

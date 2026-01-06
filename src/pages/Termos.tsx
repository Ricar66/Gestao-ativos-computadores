import { useState, useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import {
  Plus,
  Upload,
  Eye,
  Printer,
  FileText,
  UserPlus,
  Package,
  Check,
} from "lucide-react";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  useTermos,
  useGerarPDFTermo,
  useGerarDOCXTermo,
  useAnexarTermoAssinado,
  useColaboradores,
  useAtivos,
  useFiliais,
  useCentrosCusto,
  useVincularAtivosTermo,
} from "@/hooks/useApi";
import { DataTable, Modal } from "@/components/ui";
import { PageLoader } from "@/components/ui/LoadingSpinner";
import { StatusTermoBadge } from "@/components/ui/Badge";
import { formatarData, cn } from "@/utils/helpers";
import type {
  Termo,
  StatusTermo,
  Ativo,
  Colaborador,
  TipoTermo,
} from "@/types";

const columnHelper = createColumnHelper<Termo>();

export default function Termos() {
  const { data: termos, isLoading } = useTermos();
  const { data: colaboradores } = useColaboradores();
  const { data: ativos } = useAtivos();
  const gerarPDF = useGerarPDFTermo();
  const gerarDOCX = useGerarDOCXTermo();
  const anexarAssinado = useAnexarTermoAssinado();

  const [modalNovoAberto, setModalNovoAberto] = useState(false);
  const [filtroStatus, setFiltroStatus] = useState<StatusTermo | "">("");
  const [modalVincularAberto, setModalVincularAberto] = useState(false);
  const [termoParaVinculo, setTermoParaVinculo] = useState<Termo | null>(null);
  const [ativosVinculo, setAtivosVinculo] = useState<string[]>([]);
  const vincularAtivosMutation = useVincularAtivosTermo();

  const dadosFiltrados = useMemo(() => {
    if (!termos) return [];
    return filtroStatus
      ? termos.filter((t) => t.status === filtroStatus)
      : termos;
  }, [termos, filtroStatus]);

  const handleGerarPDF = async (termo: Termo) => {
    try {
      const path = await gerarPDF.mutateAsync({
        termoId: termo.id,
        templateId: termo.template_id || "",
      });
      toast.success("PDF gerado com sucesso");
      window.electron.shell.openPath(path);
    } catch {
      toast.error("Erro ao gerar PDF");
    }
  };

  const handleGerarDOCX = async (termo: Termo) => {
    try {
      const path = await gerarDOCX.mutateAsync({ termoId: termo.id });
      toast.success("DOCX gerado com sucesso");
      window.electron.shell.openPath(path);
    } catch {
      toast.error("Erro ao gerar DOCX");
    }
  };

  const handleAnexarAssinado = async (termoId: string) => {
    const files = await window.electron.dialog.openFile({
      filters: [{ name: "PDF", extensions: ["pdf"] }],
      properties: ["openFile"],
    });
    if (files && files[0]) {
      try {
        await anexarAssinado.mutateAsync({ termoId, filePath: files[0] });
        toast.success("Termo assinado anexado");
      } catch {
        toast.error("Erro ao anexar");
      }
    }
  };

  const columns = useMemo(
    () => [
      columnHelper.accessor("data_geracao", {
        header: "Data",
        cell: (info) => formatarData(info.getValue()),
      }),
      columnHelper.accessor("tipo", {
        header: "Tipo",
        cell: (info) => <span className="capitalize">{info.getValue()}</span>,
      }),
      columnHelper.accessor("colaborador_nome", {
        header: "Colaborador",
        cell: (info) => info.getValue() || "-",
      }),
      columnHelper.display({
        id: "ativo",
        header: "Ativo(s)",
        cell: (info) => {
          const termo = info.row.original;
          if (termo.ativos && termo.ativos.length > 0) {
            return (
              <div>
                <p>{termo.ativos.length} ativo(s)</p>
                <p className="text-xs text-gray-500">
                  {termo.ativos
                    .map((a) => a.patrimonio || a.numero_serie)
                    .join(", ")}
                </p>
              </div>
            );
          }
          return (
            <div>
              <p>
                {termo.ativo_marca} {termo.ativo_modelo}
              </p>
              <p className="text-xs text-gray-500">
                Pat: {termo.ativo_patrimonio || "-"}
              </p>
            </div>
          );
        },
      }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusTermoBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("data_assinatura", {
        header: "Assinatura",
        cell: (info) => formatarData(info.getValue()),
      }),
      columnHelper.display({
        id: "acoes",
        header: "",
        cell: (info) => (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleGerarPDF(info.row.original)}
              className="btn-icon"
              title="Gerar PDF"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleGerarDOCX(info.row.original)}
              className="btn-icon"
              title="Gerar DOCX"
            >
              <FileText className="w-4 h-4" />
            </button>
            {info.row.original.status === "pendente" && (
              <button
                type="button"
                onClick={() => handleAnexarAssinado(info.row.original.id)}
                className="btn-icon"
                title="Anexar assinado"
              >
                <Upload className="w-4 h-4" />
              </button>
            )}
            {info.row.original.status === "pendente" && (
              <button
                type="button"
                onClick={() => {
                  setTermoParaVinculo(info.row.original);
                  setAtivosVinculo([]);
                  setModalVincularAberto(true);
                }}
                className="btn-icon"
                title="Vincular Ativos"
              >
                <Package className="w-4 h-4" />
              </button>
            )}
            {info.row.original.arquivo_assinado && (
              <button
                type="button"
                onClick={() =>
                  window.electron.shell.openPath(
                    info.row.original.arquivo_assinado!
                  )
                }
                className="btn-icon"
                title="Ver assinado"
              >
                <Eye className="w-4 h-4" />
              </button>
            )}
          </div>
        ),
      }),
    ],
    []
  );

  if (isLoading) return <PageLoader />;

  const pendentes = termos?.filter((t) => t.status === "pendente").length || 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <FileText className="w-7 h-7 text-primary-600" />
            Termos de Responsabilidade
          </h1>
          <p className="text-gray-500 mt-1">
            {termos?.length || 0} termos - {pendentes} pendentes
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalNovoAberto(true)}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" /> Novo Termo
        </button>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setFiltroStatus("")}
          className={cn(
            "card p-4 text-left",
            !filtroStatus && "ring-2 ring-primary-500"
          )}
        >
          <p className="text-2xl font-bold">{termos?.length || 0}</p>
          <p className="text-sm text-gray-500">Total</p>
        </button>
        <button
          type="button"
          onClick={() => setFiltroStatus("pendente")}
          className={cn(
            "card p-4 text-left",
            filtroStatus === "pendente" && "ring-2 ring-warning-500"
          )}
        >
          <p className="text-2xl font-bold text-warning-600">{pendentes}</p>
          <p className="text-sm text-gray-500">Pendentes</p>
        </button>
        <button
          type="button"
          onClick={() => setFiltroStatus("assinado")}
          className={cn(
            "card p-4 text-left",
            filtroStatus === "assinado" && "ring-2 ring-success-500"
          )}
        >
          <p className="text-2xl font-bold text-success-600">
            {termos?.filter((t) => t.status === "assinado").length || 0}
          </p>
          <p className="text-sm text-gray-500">Assinados</p>
        </button>
      </div>

      <div className="card">
        <DataTable
          data={dadosFiltrados}
          columns={columns}
          searchPlaceholder="Buscar por colaborador, ativo..."
          emptyMessage="Nenhum termo encontrado"
        />
      </div>

      {/* Modal Novo Termo */}
      <Modal
        open={modalNovoAberto}
        onClose={() => setModalNovoAberto(false)}
        title="Novo Termo"
        size="xl"
      >
        <TermoFormCompleto
          colaboradores={colaboradores || []}
          ativos={
            ativos?.filter(
              (a) => a.status === "em_estoque" || a.status === "em_uso"
            ) || []
          }
          onSuccess={() => {
            setModalNovoAberto(false);
            toast.success("Termo criado com sucesso");
          }}
          onCancel={() => setModalNovoAberto(false)}
        />
      </Modal>
      <Modal
        open={modalVincularAberto}
        onClose={() => setModalVincularAberto(false)}
        title="Vincular Ativos ao Termo"
        size="xl"
      >
        <VincularAtivosForm
          ativos={(ativos || []).filter(
            (a) => a.status === "em_estoque" || !a.colaborador_id
          )}
          selecionados={ativosVinculo}
          onToggle={(id) =>
            setAtivosVinculo((prev) =>
              prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
            )
          }
          onCancelar={() => setModalVincularAberto(false)}
          onConfirmar={async () => {
            if (!termoParaVinculo) return;
            try {
              await vincularAtivosMutation.mutateAsync({
                termoId: termoParaVinculo.id,
                ativoIds: ativosVinculo,
              });
              toast.success("Ativos vinculados com sucesso");
              setModalVincularAberto(false);
            } catch {
              toast.error("Erro ao vincular ativos");
            }
          }}
        />
      </Modal>
    </div>
  );
}

// Form simplificado conforme especificação do termo
function TermoFormCompleto({
  colaboradores,
  ativos,
  onSuccess,
  onCancel,
}: {
  colaboradores: Colaborador[];
  ativos: Ativo[];
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: filiais } = useFiliais();
  const { data: centrosCusto } = useCentrosCusto();

  // Estados do formulario
  const [modoColaborador, setModoColaborador] = useState<"existente" | "novo">("existente");
  const [colaboradorId, setColaboradorId] = useState("");
  const [ativosSelecionados, setAtivosSelecionados] = useState<string[]>([]);
  const [tipo, setTipo] = useState<TipoTermo>("entrega");
  const [responsavel, setResponsavel] = useState("");

  // Dados do termo conforme especificação
  const [dadosTermo, setDadosTermo] = useState({
    dataEntrega: new Date().toISOString().split("T")[0],
    numeroTicket: "",
    acessoriosTem: false,
    acessoriosQuais: "",
    observacoes: "",
  });

  // Cadastro rapido de colaborador
  const [novoColaborador, setNovoColaborador] = useState({
    nome: "",
    matricula: "",
    cargo: "",
    cpf: "",
    filial_id: "",
    centro_custo_id: "",
    gestor_id: "",
  });

  // Colaborador selecionado (para exibir dados)
  const colaboradorSelecionado = colaboradores.find((c) => c.id === colaboradorId);
  const gestorDoColaborador = colaboradorSelecionado?.gestor_id
    ? colaboradores.find((c) => c.id === colaboradorSelecionado.gestor_id)
    : null;

  // Mutation para criar colaborador rapido
  const criarColaboradorMutation = useMutation({
    mutationFn: async (dados: typeof novoColaborador) => {
      return window.electron.colaboradores.createRapido(dados);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["colaboradores"] });
    },
  });

  // Mutation para criar termo com multiplos ativos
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
      queryClient.invalidateQueries({ queryKey: ["movimentacoes"] });
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!responsavel.trim()) {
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
          novoColaborador
        )) as { id: string };
        colabId = novoColab.id;
      }

      if (!colabId) {
        toast.error("Selecione ou cadastre um colaborador");
        return;
      }

      await criarTermoMutation.mutateAsync({
        colaborador_id: colabId,
        ativo_ids: ativosSelecionados,
        tipo,
        responsavel,
        observacoes: JSON.stringify(dadosTermo),
      });

      onSuccess();
    } catch {
      toast.error("Erro ao criar termo");
    }
  };

  const toggleAtivo = (ativoId: string) => {
    setAtivosSelecionados((prev) =>
      prev.includes(ativoId)
        ? prev.filter((id) => id !== ativoId)
        : [...prev, ativoId]
    );
  };

  const ativosDisponiveis = ativos.filter(
    (a) => a.status === "em_estoque" || !a.colaborador_id
  );

  const isPending = criarColaboradorMutation.isPending || criarTermoMutation.isPending;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Tipo do Termo */}
      <div>
        <label htmlFor="tipo-termo" className="label">Tipo do Termo</label>
        <select
          id="tipo-termo"
          value={tipo}
          onChange={(e) => setTipo(e.target.value as TipoTermo)}
          className="select"
        >
          <option value="entrega">Entrega</option>
          <option value="devolucao">Devolução</option>
          <option value="troca">Troca</option>
        </select>
      </div>

      {/* Seção Colaborador */}
      <div className="border rounded-lg p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold flex items-center gap-2">
            <UserPlus className="w-5 h-5" />
            Dados do Colaborador
          </h3>
          <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
            <button
              type="button"
              onClick={() => setModoColaborador("existente")}
              className={cn(
                "px-3 py-1 rounded-md text-sm font-medium transition-colors",
                modoColaborador === "existente"
                  ? "bg-white shadow text-primary-700"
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
                  ? "bg-white shadow text-primary-700"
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
              <label htmlFor="colaborador-existente" className="label">Selecionar Colaborador</label>
              <select
                id="colaborador-existente"
                value={colaboradorId}
                onChange={(e) => setColaboradorId(e.target.value)}
                className="select"
              >
                <option value="">Selecione...</option>
                {colaboradores.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome} {c.matricula ? `(Mat: ${c.matricula})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Exibir dados do colaborador selecionado */}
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
                {centrosCusto?.map((cc) => (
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
                {filiais?.map((f) => (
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

      {/* Seção Equipamentos */}
      <div className="border rounded-lg p-4 space-y-4">
        <h3 className="font-semibold flex items-center gap-2">
          <Package className="w-5 h-5" />
          Especificação dos Equipamentos ({ativosSelecionados.length} selecionado(s))
        </h3>

        <div className="max-h-60 overflow-y-auto space-y-2">
          {ativosDisponiveis.length === 0 ? (
            <p className="text-gray-500 text-center py-4">Nenhum ativo disponível em estoque</p>
          ) : (
            ativosDisponiveis.map((ativo) => (
              <div
                key={ativo.id}
                onClick={() => toggleAtivo(ativo.id)}
                className={cn(
                  "flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-colors",
                  ativosSelecionados.includes(ativo.id)
                    ? "border-primary-500 bg-primary-50"
                    : "border-gray-200 hover:border-gray-300"
                )}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "w-5 h-5 rounded border flex items-center justify-center",
                      ativosSelecionados.includes(ativo.id)
                        ? "bg-primary-500 border-primary-500"
                        : "border-gray-300"
                    )}
                  >
                    {ativosSelecionados.includes(ativo.id) && (
                      <Check className="w-3 h-3 text-white" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium">
                      {ativo.tipo} ({ativo.marca}, {ativo.modelo})
                    </p>
                    <p className="text-xs text-gray-500">
                      Patrimônio: {ativo.patrimonio || "-"} | Nº Série: {ativo.numero_serie || "-"}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Número do Ticket */}
        <div>
          <label htmlFor="numero-ticket" className="label">Nº do Ticket (opcional)</label>
          <input
            id="numero-ticket"
            value={dadosTermo.numeroTicket}
            onChange={(e) => setDadosTermo({ ...dadosTermo, numeroTicket: e.target.value })}
            className="input"
            placeholder="Número do chamado/ticket"
          />
        </div>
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
            <label htmlFor="acessorios-quais" className="label">
              Quais? (cabos, fontes, extensões, monitores adicionais)
            </label>
            <input
              id="acessorios-quais"
              value={dadosTermo.acessoriosQuais}
              onChange={(e) => setDadosTermo({ ...dadosTermo, acessoriosQuais: e.target.value })}
              className="input"
              placeholder="Ex: Carregador Notebook Dell, Mouse USB"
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
          className="input min-h-[80px]"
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
          <label htmlFor="responsavel" className="label">Assinatura do Colaborador TI *</label>
          <input
            id="responsavel"
            value={responsavel}
            onChange={(e) => setResponsavel(e.target.value)}
            className="input"
            placeholder="Nome do responsável TI"
            required
          />
        </div>
      </div>

      {/* Botões */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancelar
        </button>
        <button type="submit" disabled={isPending} className="btn-primary">
          {isPending ? "Criando..." : "Criar Termo"}
        </button>
      </div>
    </form>
  );
}

function VincularAtivosForm({
  ativos,
  selecionados,
  onToggle,
  onCancelar,
  onConfirmar,
}: {
  ativos: Ativo[];
  selecionados: string[];
  onToggle: (id: string) => void;
  onCancelar: () => void;
  onConfirmar: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="max-h-72 overflow-y-auto space-y-2">
        {ativos.length === 0 ? (
          <p className="text-gray-500 text-center py-4">
            Nenhum ativo disponível para vincular
          </p>
        ) : (
          ativos.map((ativo) => (
            <div
              key={ativo.id}
              onClick={() => onToggle(ativo.id)}
              className={cn(
                "flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-colors",
                selecionados.includes(ativo.id)
                  ? "border-primary-500 bg-primary-50"
                  : "border-gray-200 hover:border-gray-300"
              )}
            >
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "w-5 h-5 rounded border flex items-center justify-center",
                    selecionados.includes(ativo.id)
                      ? "bg-primary-500 border-primary-500"
                      : "border-gray-300"
                  )}
                >
                  {selecionados.includes(ativo.id) && (
                    <Check className="w-3 h-3 text-white" />
                  )}
                </div>
                <div>
                  <p className="font-medium">
                    {ativo.tipo} - {ativo.marca} {ativo.modelo}
                  </p>
                  <p className="text-xs text-gray-500">
                    Pat: {ativo.patrimonio || "-"} | Serial:{" "}
                    {ativo.numero_serie || "-"}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "text-xs px-2 py-1 rounded-full",
                  ativo.status === "em_estoque"
                    ? "bg-success-100 text-success-700"
                    : "bg-gray-100 text-gray-700"
                )}
              >
                {ativo.status === "em_estoque" ? "Em Estoque" : ativo.status}
              </span>
            </div>
          ))
        )}
      </div>
      <div className="flex justify-end gap-3 pt-2 border-t">
        <button type="button" onClick={onCancelar} className="btn-secondary">
          Cancelar
        </button>
        <button type="button" onClick={onConfirmar} className="btn-primary">
          Vincular
        </button>
      </div>
    </div>
  );
}

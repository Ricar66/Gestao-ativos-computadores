import { useState, useEffect } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  RotateCcw,
  AlertTriangle,
  CheckCircle,
  Clock,
  Package,
  User,
  Building,
  Phone,
  Calendar,
  FileText,
  Tag,
} from "lucide-react";
import { Emprestimo, Ativo, EmprestimoFormData } from "@/types";
// Use a API exposta pelo preload ao invés de window.require

export default function Emprestimos() {
  const [emprestimos, setEmprestimos] = useState<Emprestimo[]>([]);
  const [ativos, setAtivos] = useState<Ativo[]>([]);
  const [loading, setLoading] = useState(true);
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<string>("");
  const [modalAberto, setModalAberto] = useState(false);
  const [modalDevolucao, setModalDevolucao] = useState(false);
  const [emprestimoSelecionado, setEmprestimoSelecionado] =
    useState<Emprestimo | null>(null);
  const [stats, setStats] = useState({
    total: 0,
    ativos: 0,
    devolvidos: 0,
    atrasados: 0,
  });

  const [formData, setFormData] = useState<EmprestimoFormData>({
    ativo_id: "",
    destinatario_nome: "",
    destinatario_documento: "",
    destinatario_empresa: "",
    destinatario_telefone: "",
    motivo: "",
    observacoes: "",
    data_emprestimo: new Date().toISOString().split("T")[0],
    data_previsao_devolucao: "",
    responsavel_emprestimo: "",
  });

  const [devolucaoData, setDevolucaoData] = useState({
    responsavel_devolucao: "",
    observacoes: "",
  });

  useEffect(() => {
    carregarDados();
  }, []);

  const carregarDados = async () => {
    setLoading(true);
    try {
      const [emprestimosData, ativosData, statsData] = await Promise.all([
        window.electron.emprestimos.getAll() as Promise<Emprestimo[]>,
        window.electron.ativos.getAll() as Promise<Ativo[]>,
        window.electron.emprestimos.getStats() as Promise<{
          total: number;
          ativos: number;
          devolvidos: number;
          atrasados: number;
        }>,
      ]);
      setEmprestimos(emprestimosData);
      // Filtrar apenas ativos disponíveis (em estoque) ou já emprestados para edição
      setAtivos(
        ativosData.filter(
          (a: Ativo) => a.status === "em_estoque" || a.status === "em_uso"
        )
      );
      setStats(
        statsData || { total: 0, ativos: 0, devolvidos: 0, atrasados: 0 }
      );
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoading(false);
    }
  };

  const emprestimosFiltered = emprestimos.filter((e) => {
    const matchBusca =
      !busca ||
      e.destinatario_nome?.toLowerCase().includes(busca.toLowerCase()) ||
      e.ativo_patrimonio?.toLowerCase().includes(busca.toLowerCase()) ||
      e.ativo_serial?.toLowerCase().includes(busca.toLowerCase()) ||
      e.destinatario_empresa?.toLowerCase().includes(busca.toLowerCase());

    const matchStatus = !filtroStatus || e.status === filtroStatus;

    return matchBusca && matchStatus;
  });

  const abrirModal = (emprestimo?: Emprestimo) => {
    if (emprestimo) {
      setEmprestimoSelecionado(emprestimo);
      setFormData({
        ativo_id: emprestimo.ativo_id,
        destinatario_nome: emprestimo.destinatario_nome,
        destinatario_documento: emprestimo.destinatario_documento || "",
        destinatario_empresa: emprestimo.destinatario_empresa || "",
        destinatario_telefone: emprestimo.destinatario_telefone || "",
        motivo: emprestimo.motivo || "",
        observacoes: emprestimo.observacoes || "",
        data_emprestimo: emprestimo.data_emprestimo.split("T")[0],
        data_previsao_devolucao:
          emprestimo.data_previsao_devolucao?.split("T")[0] || "",
        responsavel_emprestimo: emprestimo.responsavel_emprestimo,
      });
    } else {
      setEmprestimoSelecionado(null);
      setFormData({
        ativo_id: "",
        destinatario_nome: "",
        destinatario_documento: "",
        destinatario_empresa: "",
        destinatario_telefone: "",
        motivo: "",
        observacoes: "",
        data_emprestimo: new Date().toISOString().split("T")[0],
        data_previsao_devolucao: "",
        responsavel_emprestimo: "",
      });
    }
    setModalAberto(true);
  };

  const abrirModalDevolucao = (emprestimo: Emprestimo) => {
    setEmprestimoSelecionado(emprestimo);
    setDevolucaoData({ responsavel_devolucao: "", observacoes: "" });
    setModalDevolucao(true);
  };

  const salvar = async () => {
    if (
      !formData.ativo_id ||
      !formData.destinatario_nome ||
      !formData.responsavel_emprestimo
    ) {
      alert(
        "Preencha os campos obrigatórios: Ativo, Destinatário e Responsável"
      );
      return;
    }

    try {
      if (emprestimoSelecionado) {
        await window.electron.emprestimos.update(
          emprestimoSelecionado.id,
          formData
        );
      } else {
        await window.electron.emprestimos.create(formData);
      }
      setModalAberto(false);
      carregarDados();
    } catch (error) {
      console.error("Erro ao salvar:", error);
      alert("Erro ao salvar empréstimo");
    }
  };

  const devolver = async () => {
    if (!devolucaoData.responsavel_devolucao) {
      alert("Informe o responsável pela devolução");
      return;
    }

    try {
      if (emprestimoSelecionado?.id) {
        await window.electron.emprestimos.devolver(
          emprestimoSelecionado.id,
          devolucaoData
        );
      }
      setModalDevolucao(false);
      carregarDados();
    } catch (error) {
      console.error("Erro ao devolver:", error);
      alert("Erro ao registrar devolução");
    }
  };

  const excluir = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este empréstimo?")) return;

    try {
      await window.electron.emprestimos.delete(id);
      carregarDados();
    } catch (error) {
      console.error("Erro ao excluir:", error);
    }
  };

  const getStatusBadge = (emprestimo: Emprestimo) => {
    const isAtrasado =
      emprestimo.status === "ativo" &&
      emprestimo.data_previsao_devolucao &&
      new Date(emprestimo.data_previsao_devolucao) < new Date();

    if (isAtrasado) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
          <AlertTriangle className="w-3 h-3" />
          Atrasado
        </span>
      );
    }

    if (emprestimo.status === "devolvido") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
          <CheckCircle className="w-3 h-3" />
          Devolvido
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
        <Clock className="w-3 h-3" />
        Ativo
      </span>
    );
  };

  const formatDate = (date: string | null) => {
    if (!date) return "-";
    return format(new Date(date), "dd/MM/yyyy", { locale: ptBR });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Cards de Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
              <Package className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              <p className="text-sm text-gray-500">Total</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-yellow-100 flex items-center justify-center">
              <Clock className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.ativos}</p>
              <p className="text-sm text-gray-500">Ativos</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {stats.devolvidos}
              </p>
              <p className="text-sm text-gray-500">Devolvidos</p>
            </div>
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {stats.atrasados}
              </p>
              <p className="text-sm text-gray-500">Atrasados</p>
            </div>
          </div>
        </div>
      </div>

      {/* Barra de Ações */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between">
        <div className="flex flex-1 gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por destinatário, patrimônio, serial..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="input pl-10 w-full"
            />
          </div>

          <select
            aria-label="Filtrar por status"
            id="filtro-status"
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value)}
            className="input w-40"
          >
            <option value="">Todos Status</option>
            <option value="ativo">Ativos</option>
            <option value="devolvido">Devolvidos</option>
          </select>
        </div>

        <button onClick={() => abrirModal()} className="btn-primary">
          <Plus className="w-4 h-4" />
          Novo Empréstimo
        </button>
      </div>

      {/* Tabela */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Ativo
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Destinatário
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Empresa
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Data Empréstimo
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Previsão
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {emprestimosFiltered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-gray-500"
                  >
                    Nenhum empréstimo encontrado
                  </td>
                </tr>
              ) : (
                emprestimosFiltered.map((emp) => (
                  <tr key={emp.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-gray-400" />
                        <div>
                          <p className="font-medium text-gray-900">
                            {emp.ativo_tipo} {emp.ativo_marca}
                          </p>
                          <p className="text-xs text-gray-500">
                            {emp.ativo_patrimonio && (
                              <span className="mr-2">
                                PAT: {emp.ativo_patrimonio}
                              </span>
                            )}
                            {emp.ativo_serial && (
                              <span>S/N: {emp.ativo_serial}</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <div>
                          <p className="font-medium text-gray-900">
                            {emp.destinatario_nome}
                          </p>
                          {emp.destinatario_documento && (
                            <p className="text-xs text-gray-500">
                              {emp.destinatario_documento}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {emp.destinatario_empresa ? (
                        <div className="flex items-center gap-2">
                          <Building className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-700">
                            {emp.destinatario_empresa}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {formatDate(emp.data_emprestimo)}
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      {formatDate(emp.data_previsao_devolucao)}
                    </td>
                    <td className="px-4 py-3">{getStatusBadge(emp)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {emp.status === "ativo" && (
                          <button
                            onClick={() => abrirModalDevolucao(emp)}
                            className="p-1.5 rounded-lg hover:bg-green-100 text-green-600 transition-colors"
                            title="Registrar Devolução"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => abrirModal(emp)}
                          className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors"
                          title="Editar"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => excluir(emp.id)}
                          className="p-1.5 rounded-lg hover:bg-red-100 text-red-600 transition-colors"
                          title="Excluir"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Empréstimo */}
      {modalAberto && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                {emprestimoSelecionado
                  ? "Editar Empréstimo"
                  : "Novo Empréstimo"}
              </h2>
            </div>

            <div className="p-6 space-y-4">
              {/* Seleção de Ativo */}
              <div>
                <label
                  htmlFor="ativo_id"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Ativo *
                </label>
                <select
                  id="ativo_id"
                  value={formData.ativo_id}
                  onChange={(e) =>
                    setFormData({ ...formData, ativo_id: e.target.value })
                  }
                  className="input w-full"
                  disabled={!!emprestimoSelecionado}
                >
                  <option value="">Selecione o ativo</option>
                  {ativos.map((ativo) => (
                    <option key={ativo.id} value={ativo.id}>
                      {ativo.tipo} {ativo.marca} {ativo.modelo} -
                      {ativo.patrimonio ? ` PAT: ${ativo.patrimonio}` : ""}
                      {ativo.numero_serie ? ` S/N: ${ativo.numero_serie}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Destinatário */}
                <div>
                  <label
                    htmlFor="destinatario_nome"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    <User className="w-4 h-4 inline mr-1" />
                    Nome do Destinatário *
                  </label>
                  <input
                    id="destinatario_nome"
                    type="text"
                    value={formData.destinatario_nome}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        destinatario_nome: e.target.value,
                      })
                    }
                    className="input w-full"
                    placeholder="Nome completo"
                  />
                </div>

                <div>
                  <label
                    htmlFor="destinatario_documento"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    <FileText className="w-4 h-4 inline mr-1" />
                    Documento (CPF/RG)
                  </label>
                  <input
                    id="destinatario_documento"
                    type="text"
                    value={formData.destinatario_documento}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        destinatario_documento: e.target.value,
                      })
                    }
                    className="input w-full"
                    placeholder="000.000.000-00"
                  />
                </div>

                <div>
                  <label
                    htmlFor="destinatario_empresa"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    <Building className="w-4 h-4 inline mr-1" />
                    Empresa
                  </label>
                  <input
                    id="destinatario_empresa"
                    type="text"
                    value={formData.destinatario_empresa}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        destinatario_empresa: e.target.value,
                      })
                    }
                    className="input w-full"
                    placeholder="Nome da empresa"
                  />
                </div>

                <div>
                  <label
                    htmlFor="destinatario_telefone"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    <Phone className="w-4 h-4 inline mr-1" />
                    Telefone
                  </label>
                  <input
                    id="destinatario_telefone"
                    type="text"
                    value={formData.destinatario_telefone}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        destinatario_telefone: e.target.value,
                      })
                    }
                    className="input w-full"
                    placeholder="(00) 00000-0000"
                  />
                </div>
              </div>

              {/* Datas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="data_emprestimo"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    <Calendar className="w-4 h-4 inline mr-1" />
                    Data do Empréstimo *
                  </label>
                  <input
                    id="data_emprestimo"
                    type="date"
                    value={formData.data_emprestimo}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        data_emprestimo: e.target.value,
                      })
                    }
                    className="input w-full"
                  />
                </div>

                <div>
                  <label
                    htmlFor="data_previsao_devolucao"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    <Calendar className="w-4 h-4 inline mr-1" />
                    Previsão de Devolução
                  </label>
                  <input
                    id="data_previsao_devolucao"
                    type="date"
                    value={formData.data_previsao_devolucao}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        data_previsao_devolucao: e.target.value,
                      })
                    }
                    className="input w-full"
                  />
                </div>
              </div>

              {/* Motivo e Responsável */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="motivo"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    <Tag className="w-4 h-4 inline mr-1" />
                    Motivo
                  </label>
                  <input
                    id="motivo"
                    type="text"
                    value={formData.motivo}
                    onChange={(e) =>
                      setFormData({ ...formData, motivo: e.target.value })
                    }
                    className="input w-full"
                    placeholder="Ex: Teste, Demonstração, Manutenção..."
                  />
                </div>

                <div>
                  <label
                    htmlFor="responsavel_emprestimo"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    <User className="w-4 h-4 inline mr-1" />
                    Responsável pelo Empréstimo *
                  </label>
                  <input
                    id="responsavel_emprestimo"
                    type="text"
                    value={formData.responsavel_emprestimo}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        responsavel_emprestimo: e.target.value,
                      })
                    }
                    className="input w-full"
                    placeholder="Quem autorizou/entregou"
                  />
                </div>
              </div>

              {/* Observações */}
              <div>
                <label
                  htmlFor="observacoes"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Observações
                </label>
                <textarea
                  id="observacoes"
                  value={formData.observacoes}
                  onChange={(e) =>
                    setFormData({ ...formData, observacoes: e.target.value })
                  }
                  className="input w-full h-24 resize-none"
                  placeholder="Anotações adicionais sobre o empréstimo..."
                />
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setModalAberto(false)}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button onClick={salvar} className="btn-primary">
                {emprestimoSelecionado ? "Salvar" : "Registrar Empréstimo"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Devolução */}
      {modalDevolucao && emprestimoSelecionado && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">
                Registrar Devolução
              </h2>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600">Ativo:</p>
                <p className="font-medium text-gray-900">
                  {emprestimoSelecionado.ativo_tipo}{" "}
                  {emprestimoSelecionado.ativo_marca}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  Emprestado para: {emprestimoSelecionado.destinatario_nome}
                </p>
              </div>

              <div>
                <label
                  htmlFor="responsavel_devolucao"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Responsável pela Devolução *
                </label>
                <input
                  id="responsavel_devolucao"
                  type="text"
                  value={devolucaoData.responsavel_devolucao}
                  onChange={(e) =>
                    setDevolucaoData({
                      ...devolucaoData,
                      responsavel_devolucao: e.target.value,
                    })
                  }
                  className="input w-full"
                  placeholder="Quem recebeu o equipamento"
                />
              </div>

              <div>
                <label
                  htmlFor="observacoes_devolucao"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Observações
                </label>
                <textarea
                  id="observacoes_devolucao"
                  value={devolucaoData.observacoes}
                  onChange={(e) =>
                    setDevolucaoData({
                      ...devolucaoData,
                      observacoes: e.target.value,
                    })
                  }
                  className="input w-full h-20 resize-none"
                  placeholder="Estado do equipamento, condições da devolução..."
                />
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setModalDevolucao(false)}
                className="btn-secondary"
              >
                Cancelar
              </button>
              <button onClick={devolver} className="btn-primary">
                <CheckCircle className="w-4 h-4" />
                Confirmar Devolução
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

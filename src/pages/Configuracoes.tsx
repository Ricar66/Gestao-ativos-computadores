import { useState, useEffect } from "react";
import {
  Save,
  Database,
  Download,
  Upload,
  RefreshCw,
  Image,
  Trash2,
  AlertTriangle,
  Settings,
  Building2,
  Edit,
  Plus,
} from "lucide-react";
import toast from "react-hot-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  useBackups,
  useCriarBackup,
  useRestaurarBackup,
  useTemplates,
  useUpdateTemplate,
  useCreateTemplate,
} from "@/hooks/useApi";
import { Modal, ConfirmDialog } from "@/components/ui";
import { formatarData, formatarTamanhoArquivo } from "@/utils/helpers";
import type { TemplateTermo, TipoTermo, Filial } from "@/types";
import { useFiliais } from "@/hooks/useApi";

export default function Configuracoes() {
  const [tab, setTab] = useState<"geral" | "templates" | "backup" | "sistema">(
    "geral"
  );

  // Configurações gerais
  const [config, setConfig] = useState({
    empresa_nome: "",
    empresa_cidade: "",
    responsavel_ti: "",
  });

  // Logo
  const [logoPath, setLogoPath] = useState<string | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  // Carregar configurações
  useEffect(() => {
    const loadConfig = async () => {
      const nome = await window.electron.db.get<{ valor: string }>(
        "SELECT valor FROM configuracoes WHERE chave = ?",
        ["empresa_nome"]
      );
      const cidade = await window.electron.db.get<{ valor: string }>(
        "SELECT valor FROM configuracoes WHERE chave = ?",
        ["empresa_cidade"]
      );
      const resp = await window.electron.db.get<{ valor: string }>(
        "SELECT valor FROM configuracoes WHERE chave = ?",
        ["responsavel_ti"]
      );

      setConfig({
        empresa_nome: nome?.valor || "",
        empresa_cidade: cidade?.valor || "",
        responsavel_ti: resp?.valor || "",
      });

      // Carregar logo
      try {
        const logo = await window.electron.configuracoes.getLogo();
        if (logo) {
          setLogoPath(logo);
          setLogoPreview(logo);
        }
      } catch {
        // Logo não existe
      }
    };
    loadConfig();
  }, []);

  const salvarConfig = async () => {
    const now = new Date().toISOString();
    await window.electron.db.run(
      `INSERT INTO configuracoes (chave, valor, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(chave) DO UPDATE SET valor = ?, updated_at = ?`,
      ["empresa_nome", config.empresa_nome, now, config.empresa_nome, now]
    );
    await window.electron.db.run(
      `INSERT INTO configuracoes (chave, valor, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(chave) DO UPDATE SET valor = ?, updated_at = ?`,
      ["empresa_cidade", config.empresa_cidade, now, config.empresa_cidade, now]
    );
    await window.electron.db.run(
      `INSERT INTO configuracoes (chave, valor, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(chave) DO UPDATE SET valor = ?, updated_at = ?`,
      ["responsavel_ti", config.responsavel_ti, now, config.responsavel_ti, now]
    );
    toast.success("Configuracoes salvas!");
  };

  const handleUploadLogo = async () => {
    const files = await window.electron.dialog.openFile({
      filters: [{ name: "Imagens", extensions: ["png", "jpg", "jpeg"] }],
      properties: ["openFile"],
    });

    if (files && files[0]) {
      try {
        const path = await window.electron.configuracoes.uploadLogo(files[0]);
        setLogoPath(path);
        setLogoPreview(path);
        toast.success("Logo atualizado!");
      } catch {
        toast.error("Erro ao fazer upload do logo");
      }
    }
  };

  const handleRemoverLogo = async () => {
    try {
      await window.electron.configuracoes.removeLogo();
      setLogoPath(null);
      setLogoPreview(null);
      toast.success("Logo removido");
    } catch {
      toast.error("Erro ao remover logo");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Settings className="w-7 h-7 text-primary-600" />
          Configuracoes
        </h1>
        <p className="text-gray-500 mt-1">
          Gerencie as configuracoes do sistema
        </p>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button
          type="button"
          onClick={() => setTab("geral")}
          className={`tab ${tab === "geral" ? "active" : ""}`}
        >
          Geral
        </button>
        <button
          type="button"
          onClick={() => setTab("templates")}
          className={`tab ${tab === "templates" ? "active" : ""}`}
        >
          Templates de Termos
        </button>
        <button
          type="button"
          onClick={() => setTab("backup")}
          className={`tab ${tab === "backup" ? "active" : ""}`}
        >
          Backup / Restore
        </button>
        <button
          type="button"
          onClick={() => setTab("sistema")}
          className={`tab ${tab === "sistema" ? "active" : ""}`}
        >
          Sistema
        </button>
      </div>

      {/* Tab Geral */}
      {tab === "geral" && (
        <div className="space-y-6">
          {/* Filiais */}
          <FiliaisSection />

          {/* Dados da Empresa */}
          <div className="card p-6 space-y-4">
            <h2 className="font-semibold">Dados da Empresa</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="empresa-nome" className="label">
                  Nome da Empresa
                </label>
                <input
                  id="empresa-nome"
                  value={config.empresa_nome}
                  onChange={(e) =>
                    setConfig({ ...config, empresa_nome: e.target.value })
                  }
                  className="input"
                  placeholder="Nome para documentos"
                />
              </div>
              <div>
                <label htmlFor="empresa-cidade" className="label">
                  Cidade
                </label>
                <input
                  id="empresa-cidade"
                  value={config.empresa_cidade}
                  onChange={(e) =>
                    setConfig({ ...config, empresa_cidade: e.target.value })
                  }
                  className="input"
                  placeholder="Cidade para documentos"
                />
              </div>
              <div>
                <label htmlFor="responsavel-ti" className="label">
                  Responsavel TI (padrao)
                </label>
                <input
                  id="responsavel-ti"
                  value={config.responsavel_ti}
                  onChange={(e) =>
                    setConfig({ ...config, responsavel_ti: e.target.value })
                  }
                  className="input"
                  placeholder="Nome do responsavel"
                />
              </div>
            </div>
            <div className="pt-4 border-t">
              <button type="button" onClick={salvarConfig} className="btn-primary">
                <Save className="w-4 h-4" /> Salvar Configuracoes
              </button>
            </div>
          </div>

          {/* Logo da Empresa */}
          <div className="card p-6 space-y-4">
            <h2 className="font-semibold flex items-center gap-2">
              <Image className="w-5 h-5" />
              Logo da Empresa
            </h2>
            <p className="text-sm text-gray-500">
              O logo sera utilizado nos termos de responsabilidade gerados em
              PDF.
            </p>

            <div className="flex items-start gap-6">
              {/* Preview do Logo */}
              <div className="w-48 h-24 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50">
                {logoPreview ? (
                  <img
                    src={`file://${logoPreview}`}
                    alt="Logo da empresa"
                    className="max-w-full max-h-full object-contain"
                  />
                ) : (
                  <div className="text-center text-gray-400">
                    <Image className="w-8 h-8 mx-auto mb-1" />
                    <span className="text-xs">Sem logo</span>
                  </div>
                )}
              </div>

              {/* Botoes */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleUploadLogo}
                  className="btn-secondary w-full"
                >
                  <Upload className="w-4 h-4" />
                  {logoPath ? "Alterar Logo" : "Enviar Logo"}
                </button>
                {logoPath && (
                  <button
                    type="button"
                    onClick={handleRemoverLogo}
                    className="btn-danger w-full"
                  >
                    <Trash2 className="w-4 h-4" />
                    Remover Logo
                  </button>
                )}
                <p className="text-xs text-gray-500">
                  Formatos aceitos: PNG, JPG
                  <br />
                  Tamanho recomendado: 300x100px
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Templates */}
      {tab === "templates" && <TemplatesSection />}

      {/* Tab Backup */}
      {tab === "backup" && <BackupSection />}

      {/* Tab Sistema */}
      {tab === "sistema" && <SistemaSection />}
    </div>
  );
}

function TemplatesSection() {
  const { data: templates } = useTemplates();
  const updateTemplate = useUpdateTemplate();
  const createTemplate = useCreateTemplate();

  const [modalAberto, setModalAberto] = useState(false);
  const [templateSelecionado, setTemplateSelecionado] =
    useState<TemplateTermo | null>(null);
  const [form, setForm] = useState<{
    nome: string;
    tipo: TipoTermo;
    conteudo: string;
  }>({ nome: "", tipo: "entrega", conteudo: "" });

  const handleSalvar = async () => {
    try {
      if (templateSelecionado) {
        await updateTemplate.mutateAsync({
          id: templateSelecionado.id,
          data: form,
        });
      } else {
        await createTemplate.mutateAsync(form);
      }
      toast.success("Template salvo!");
      setModalAberto(false);
      setTemplateSelecionado(null);
    } catch {
      toast.error("Erro ao salvar");
    }
  };

  const handleEditar = (template: TemplateTermo) => {
    setTemplateSelecionado(template);
    setForm({
      nome: template.nome,
      tipo: template.tipo,
      conteudo: template.conteudo,
    });
    setModalAberto(true);
  };

  const handleNovo = () => {
    setTemplateSelecionado(null);
    setForm({ nome: "", tipo: "entrega", conteudo: "" });
    setModalAberto(true);
  };

  return (
    <div className="card">
      <div className="card-header flex items-center justify-between">
        <h2 className="font-semibold">Templates de Termos</h2>
        <button type="button" onClick={handleNovo} className="btn-primary text-sm">
          Novo Template
        </button>
      </div>
      <div className="divide-y">
        {templates?.map((template) => (
          <div
            key={template.id}
            className="px-6 py-4 flex items-center justify-between"
          >
            <div>
              <p className="font-medium">{template.nome}</p>
              <p className="text-sm text-gray-500 capitalize">
                Tipo: {template.tipo}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleEditar(template)}
              className="btn-secondary text-sm"
            >
              Editar
            </button>
          </div>
        ))}
      </div>

      <Modal
        open={modalAberto}
        onClose={() => setModalAberto(false)}
        title={templateSelecionado ? "Editar Template" : "Novo Template"}
        size="2xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="template-nome" className="label">
                Nome
              </label>
              <input
                id="template-nome"
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="template-tipo" className="label">
                Tipo
              </label>
              <select
                id="template-tipo"
                value={form.tipo}
                onChange={(e) =>
                  setForm({ ...form, tipo: e.target.value as TipoTermo })
                }
                className="select"
              >
                <option value="entrega">Entrega</option>
                <option value="devolucao">Devolucao</option>
                <option value="troca">Troca</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="template-conteudo" className="label">
              Conteudo do Template
            </label>
            <textarea
              id="template-conteudo"
              value={form.conteudo}
              onChange={(e) => setForm({ ...form, conteudo: e.target.value })}
              rows={15}
              className="input font-mono text-sm"
              placeholder="Use placeholders como {{COLABORADOR_NOME}}, {{ATIVO_PATRIMONIO}}, etc."
            />
          </div>
          <div className="bg-gray-50 p-3 rounded-lg text-sm">
            <p className="font-medium mb-1">Placeholders disponiveis:</p>
            <p className="text-gray-600 font-mono text-xs">
              {`{{COLABORADOR_NOME}}, {{COLABORADOR_CPF}}, {{COLABORADOR_CARGO}}, {{FILIAL}}, {{CENTRO_CUSTO}}, {{ATIVO_TIPO}}, {{ATIVO_MARCA}}, {{ATIVO_MODELO}}, {{ATIVO_SERIAL}}, {{ATIVO_PATRIMONIO}}, {{ATIVO_ACESSORIOS}}, {{RESPONSAVEL}}, {{DATA_EXTENSO}}, {{CIDADE}}, {{OBSERVACOES}}`}
            </p>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => setModalAberto(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="button" onClick={handleSalvar} className="btn-primary">
              Salvar
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function BackupSection() {
  const { data: backups, refetch } = useBackups();
  const criarBackup = useCriarBackup();
  const restaurarBackup = useRestaurarBackup();

  const [restaurando, setRestaurando] = useState(false);
  const [confirmarRestore, setConfirmarRestore] = useState<string | null>(null);

  const handleCriarBackup = async () => {
    try {
      const path = await criarBackup.mutateAsync();
      toast.success("Backup criado!");
      window.electron.shell.showItemInFolder(path);
    } catch {
      toast.error("Erro ao criar backup");
    }
  };

  const handleRestaurar = async () => {
    if (!confirmarRestore) return;
    setRestaurando(true);
    try {
      await restaurarBackup.mutateAsync(confirmarRestore);
      toast.success("Backup restaurado! Reinicie o aplicativo.");
      setConfirmarRestore(null);
    } catch {
      toast.error("Erro ao restaurar");
    } finally {
      setRestaurando(false);
    }
  };

  const handleRestaurarExterno = async () => {
    const files = await window.electron.dialog.openFile({
      filters: [{ name: "Backup ZIP", extensions: ["zip"] }],
      properties: ["openFile"],
    });
    if (files && files[0]) {
      setConfirmarRestore(files[0]);
    }
  };

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center">
            <Database className="w-6 h-6 text-primary-600" />
          </div>
          <div>
            <h2 className="font-semibold">Backup do Sistema</h2>
            <p className="text-sm text-gray-500">
              Crie uma copia de seguranca do banco de dados e anexos
            </p>
          </div>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleCriarBackup}
            disabled={criarBackup.isPending}
            className="btn-primary"
          >
            <Download className="w-4 h-4" />
            {criarBackup.isPending ? "Criando..." : "Criar Backup"}
          </button>
          <button type="button" onClick={handleRestaurarExterno} className="btn-secondary">
            <Upload className="w-4 h-4" />
            Restaurar de Arquivo
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h2 className="font-semibold">Backups Disponiveis</h2>
          <button
            type="button"
            onClick={() => refetch()}
            className="btn-icon"
            title="Atualizar lista de backups"
            aria-label="Atualizar lista de backups"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
        <div className="divide-y">
          {backups && backups.length > 0 ? (
            backups.map((backup) => (
              <div
                key={backup.nome}
                className="px-6 py-4 flex items-center justify-between"
              >
                <div>
                  <p className="font-medium">{backup.nome}</p>
                  <p className="text-sm text-gray-500">
                    {formatarData(backup.data)} .{" "}
                    {formatarTamanhoArquivo(backup.tamanho)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      window.electron.shell.showItemInFolder(backup.caminho)
                    }
                    className="btn-secondary text-sm"
                  >
                    Abrir Pasta
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmarRestore(backup.caminho)}
                    className="btn-secondary text-sm"
                  >
                    Restaurar
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="px-6 py-8 text-center text-gray-500">
              Nenhum backup encontrado
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!confirmarRestore}
        onClose={() => setConfirmarRestore(null)}
        onConfirm={handleRestaurar}
        title="Restaurar Backup"
        message="Tem certeza que deseja restaurar este backup? Os dados atuais serao substituidos. Recomendamos criar um backup antes de continuar."
        confirmText="Restaurar"
        type="warning"
        loading={restaurando}
      />
    </div>
  );
}

function SistemaSection() {
  const queryClient = useQueryClient();
  const [confirmarReset, setConfirmarReset] = useState(false);
  const [confirmarResetFinal, setConfirmarResetFinal] = useState(false);
  const [inputConfirmacao, setInputConfirmacao] = useState("");

  const resetMutation = useMutation({
    mutationFn: async () => {
      return window.electron.database.reset();
    },
    onSuccess: () => {
      queryClient.clear();
      toast.success("Banco de dados resetado com sucesso! Reinicie o aplicativo.");
      setConfirmarResetFinal(false);
      setConfirmarReset(false);
      setInputConfirmacao("");
    },
    onError: () => {
      toast.error("Erro ao resetar banco de dados");
    },
  });

  const handlePrimeiraConfirmacao = () => {
    setConfirmarReset(false);
    setConfirmarResetFinal(true);
  };

  const handleResetFinal = () => {
    if (inputConfirmacao !== "RESETAR") {
      toast.error('Digite "RESETAR" para confirmar');
      return;
    }
    resetMutation.mutate();
  };

  return (
    <div className="space-y-6">
      {/* Informacoes do Sistema */}
      <div className="card p-6">
        <h2 className="font-semibold mb-4">Informacoes do Sistema</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-500">Versao:</span>
            <span className="ml-2 font-medium">1.0.0</span>
          </div>
          <div>
            <span className="text-gray-500">Plataforma:</span>
            <span className="ml-2 font-medium">Electron</span>
          </div>
        </div>
      </div>

      {/* Reset do Banco */}
      <div className="card p-6 border-danger-200">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 rounded-xl bg-danger-100 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-danger-600" />
          </div>
          <div>
            <h2 className="font-semibold text-danger-700">Zona de Perigo</h2>
            <p className="text-sm text-gray-500">
              Acoes irreversiveis que afetam todo o sistema
            </p>
          </div>
        </div>

        <div className="bg-danger-50 border border-danger-200 rounded-lg p-4 mb-4">
          <h3 className="font-medium text-danger-800 mb-2">
            Resetar Banco de Dados
          </h3>
          <p className="text-sm text-danger-700 mb-4">
            Esta acao ira excluir permanentemente:
          </p>
          <ul className="text-sm text-danger-700 list-disc list-inside mb-4 space-y-1">
            <li>Todos os ativos cadastrados</li>
            <li>Todos os colaboradores</li>
            <li>Todas as movimentacoes</li>
            <li>Todos os termos gerados</li>
            <li>Todos os anexos e PDFs</li>
            <li>Todas as configuracoes</li>
          </ul>
          <button
            type="button"
            onClick={() => setConfirmarReset(true)}
            className="btn-danger"
          >
            <Trash2 className="w-4 h-4" />
            Resetar Banco de Dados
          </button>
        </div>
      </div>

      {/* Primeira Confirmacao */}
      <ConfirmDialog
        open={confirmarReset}
        onClose={() => setConfirmarReset(false)}
        onConfirm={handlePrimeiraConfirmacao}
        title="Resetar Banco de Dados"
        message="Voce esta prestes a excluir TODOS os dados do sistema. Esta acao NAO pode ser desfeita. Deseja continuar?"
        confirmText="Sim, continuar"
        type="danger"
      />

      {/* Segunda Confirmacao (com input) */}
      <Modal
        open={confirmarResetFinal}
        onClose={() => {
          setConfirmarResetFinal(false);
          setInputConfirmacao("");
        }}
        title="Confirmacao Final"
        size="md"
      >
        <div className="space-y-4">
          <div className="bg-danger-50 border border-danger-200 rounded-lg p-4">
            <div className="flex items-center gap-2 text-danger-700 mb-2">
              <AlertTriangle className="w-5 h-5" />
              <span className="font-semibold">ATENCAO!</span>
            </div>
            <p className="text-sm text-danger-700">
              Esta e a ultima chance de cancelar. Todos os dados serao
              permanentemente excluidos.
            </p>
          </div>

          <div>
            <label htmlFor="confirmacao-reset" className="label">
              Digite <strong>RESETAR</strong> para confirmar:
            </label>
            <input
              id="confirmacao-reset"
              type="text"
              value={inputConfirmacao}
              onChange={(e) => setInputConfirmacao(e.target.value.toUpperCase())}
              className="input"
              placeholder="RESETAR"
              autoComplete="off"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => {
                setConfirmarResetFinal(false);
                setInputConfirmacao("");
              }}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleResetFinal}
              disabled={inputConfirmacao !== "RESETAR" || resetMutation.isPending}
              className="btn-danger"
            >
              {resetMutation.isPending ? "Resetando..." : "Confirmar Reset"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function FiliaisSection() {
  const queryClient = useQueryClient();
  const { data: filiais, refetch } = useFiliais();
  const [modalAberto, setModalAberto] = useState(false);
  const [filialEditando, setFilialEditando] = useState<Filial | null>(null);
  const [form, setForm] = useState({
    codigo: "",
    descricao: "",
    palavras_chave: "",
  });

  const salvarFilial = async () => {
    const now = new Date().toISOString();
    try {
      if (filialEditando) {
        await window.electron.db.run(
          `UPDATE filiais SET codigo = ?, descricao = ?, palavras_chave = ?, updated_at = ? WHERE id = ?`,
          [form.codigo, form.descricao, form.palavras_chave, now, filialEditando.id]
        );
        toast.success("Filial atualizada!");
      } else {
        const { v4: uuidv4 } = await import("uuid");
        await window.electron.db.run(
          `INSERT INTO filiais (id, codigo, descricao, palavras_chave, ativo, created_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)`,
          [uuidv4(), form.codigo, form.descricao, form.palavras_chave, now, now]
        );
        toast.success("Filial cadastrada!");
      }
      queryClient.invalidateQueries({ queryKey: ["filiais"] });
      setModalAberto(false);
      setFilialEditando(null);
      setForm({ codigo: "", descricao: "", palavras_chave: "" });
      refetch();
    } catch (error) {
      console.error(error);
      toast.error("Erro ao salvar filial");
    }
  };

  const handleEditar = (filial: Filial) => {
    setFilialEditando(filial);
    setForm({
      codigo: filial.codigo,
      descricao: filial.descricao,
      palavras_chave: filial.palavras_chave || "",
    });
    setModalAberto(true);
  };

  const handleNovo = () => {
    setFilialEditando(null);
    setForm({ codigo: "", descricao: "", palavras_chave: "" });
    setModalAberto(true);
  };

  return (
    <div className="card">
      <div className="card-header flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-primary-600" />
          <h2 className="font-semibold">Filiais</h2>
        </div>
        <button type="button" onClick={handleNovo} className="btn-primary text-sm">
          <Plus className="w-4 h-4" />
          Nova Filial
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Código
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Descrição
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Palavras-chave (importação)
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filiais && filiais.length > 0 ? (
              filiais.map((filial) => (
                <tr key={filial.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-sm font-medium text-primary-600">
                    {filial.codigo}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900">
                    {filial.descricao}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    <div className="flex flex-wrap gap-1">
                      {filial.palavras_chave?.split(",").map((palavra, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 bg-gray-100 rounded text-xs"
                        >
                          {palavra.trim()}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleEditar(filial)}
                      className="btn-icon"
                      title="Editar filial"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                  Nenhuma filial cadastrada
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalAberto}
        onClose={() => {
          setModalAberto(false);
          setFilialEditando(null);
        }}
        title={filialEditando ? "Editar Filial" : "Nova Filial"}
        size="md"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="filial-codigo" className="label">Código *</label>
              <input
                id="filial-codigo"
                value={form.codigo}
                onChange={(e) => setForm({ ...form, codigo: e.target.value })}
                className="input font-mono"
                placeholder="Ex: 010101"
              />
            </div>
            <div>
              <label htmlFor="filial-descricao" className="label">Descrição *</label>
              <input
                id="filial-descricao"
                value={form.descricao}
                onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                className="input"
                placeholder="Ex: Ribeirão Preto"
              />
            </div>
          </div>
          <div>
            <label htmlFor="filial-palavras" className="label">
              Palavras-chave para importação
            </label>
            <input
              id="filial-palavras"
              value={form.palavras_chave}
              onChange={(e) => setForm({ ...form, palavras_chave: e.target.value })}
              className="input"
              placeholder="Ex: ribeirao,ribeirão,rib"
            />
            <p className="text-xs text-gray-500 mt-1">
              Separe as palavras por vírgula. Usadas para identificar a filial durante importação CSV.
            </p>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => {
                setModalAberto(false);
                setFilialEditando(null);
              }}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={salvarFilial}
              disabled={!form.codigo || !form.descricao}
              className="btn-primary"
            >
              <Save className="w-4 h-4" />
              Salvar
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

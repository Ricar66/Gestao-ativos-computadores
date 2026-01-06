import { useState } from "react";
import {
  HelpCircle,
  LayoutDashboard,
  Monitor,
  Users,
  Package,
  ArrowLeftRight,
  FileText,
  ClipboardList,
  BarChart3,
  Upload,
  Settings,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Building2,
  Search,
  FileSpreadsheet,
  Printer,
} from "lucide-react";

interface SecaoInstrucao {
  id: string;
  titulo: string;
  icon: React.ElementType;
  descricao: string;
  funcionalidades: string[];
  dicasUso?: string[];
}

const secoes: SecaoInstrucao[] = [
  {
    id: "dashboard",
    titulo: "Dashboard",
    icon: LayoutDashboard,
    descricao:
      "Visão geral do sistema com indicadores principais e estatísticas dos ativos de TI.",
    funcionalidades: [
      "Visualização de totais: ativos, colaboradores, em uso, em estoque",
      "Gráficos de distribuição por tipo de equipamento",
      "Últimas movimentações realizadas",
      "Alertas de ativos pendentes de revisão",
    ],
    dicasUso: [
      "Use o Dashboard como ponto de partida para verificar a saúde geral do inventário",
      "Clique nos cards para navegar diretamente para as páginas relacionadas",
    ],
  },
  {
    id: "ativos",
    titulo: "Ativos",
    icon: Monitor,
    descricao:
      "Cadastro e gerenciamento completo de todos os equipamentos de TI da empresa.",
    funcionalidades: [
      "Cadastro de novos ativos (notebooks, desktops, monitores, etc.)",
      "Edição de informações dos ativos existentes",
      "Visualização detalhada de cada ativo",
      "Filtros por tipo, marca, status, filial e colaborador",
      "Exportação para Excel/CSV",
      "Histórico de movimentações do ativo",
    ],
    dicasUso: [
      "Sempre preencha o número de patrimônio OU número de série para identificação única",
      "Use o campo 'Observações' para informações adicionais importantes",
      "Mantenha o status atualizado (em uso, estoque, manutenção, baixado)",
    ],
  },
  {
    id: "colaboradores",
    titulo: "Colaboradores",
    icon: Users,
    descricao:
      "Gerenciamento dos colaboradores que utilizam os equipamentos de TI.",
    funcionalidades: [
      "Cadastro de colaboradores com matrícula, cargo e área",
      "Vinculação com filial e centro de custo",
      "Definição de gestor direto",
      "Visualização dos ativos em posse de cada colaborador",
      "Histórico de equipamentos utilizados",
    ],
    dicasUso: [
      "A matrícula ajuda na identificação rápida durante importações",
      "Vincule sempre o gestor direto para facilitar aprovações",
      "Mantenha a filial atualizada para relatórios por localidade",
    ],
  },
  {
    id: "estoque",
    titulo: "Estoque",
    icon: Package,
    descricao:
      "Controle dos equipamentos disponíveis para entrega aos colaboradores.",
    funcionalidades: [
      "Lista de ativos com status 'em_estoque'",
      "Botão 'Novo Ativo' para cadastrar diretamente no estoque",
      "Botão 'Gerar Termo' para entregar equipamento com termo",
      "Filtros por tipo, marca, filial, pendências e duplicidades",
      "Cards com estatísticas do estoque",
    ],
    dicasUso: [
      "Use 'Gerar Termo' para entregar equipamento e criar o termo automaticamente",
      "Verifique periodicamente ativos marcados como 'pendente revisão'",
      "Equipamentos novos devem ser cadastrados primeiro no estoque",
    ],
  },
  {
    id: "movimentacoes",
    titulo: "Movimentações",
    icon: ArrowLeftRight,
    descricao:
      "Histórico de todas as transferências e mudanças de status dos ativos.",
    funcionalidades: [
      "Registro de entregas, devoluções e trocas",
      "Filtros por período, colaborador, ativo e tipo",
      "Visualização em formato timeline ou tabela",
      "Exportação do histórico",
    ],
    dicasUso: [
      "Toda entrega de equipamento gera uma movimentação automaticamente",
      "Use os filtros de data para auditorias periódicas",
      "A timeline mostra a ordem cronológica das movimentações",
    ],
  },
  {
    id: "termos",
    titulo: "Termos",
    icon: FileText,
    descricao:
      "Geração e gerenciamento dos termos de responsabilidade de equipamentos.",
    funcionalidades: [
      "Criação de termos de entrega, devolução e troca",
      "Seleção de múltiplos ativos por termo",
      "Cadastro rápido de colaborador novo",
      "Geração de PDF para impressão e assinatura",
      "Geração de DOCX para edição",
      "Vinculação de termos existentes (upload)",
    ],
    dicasUso: [
      "Sempre gere o termo ANTES de entregar o equipamento",
      "O termo PDF inclui logo da empresa (configure em Configurações)",
      "Use 'Cadastrar Novo' para colaboradores que ainda não estão no sistema",
    ],
  },
  {
    id: "revisao",
    titulo: "Revisão de Duplicidades",
    icon: AlertTriangle,
    descricao:
      "Análise e resolução de ativos com possíveis duplicidades ou dados incompletos.",
    funcionalidades: [
      "Lista de ativos importados com possível duplicidade",
      "Lista de ativos com dados pendentes de revisão",
      "Comparação lado a lado de registros",
      "Opções: mesclar, manter um, editar ou resolver",
    ],
    dicasUso: [
      "Revise sempre após importações em massa",
      "Duplicidades são detectadas por número de série ou patrimônio",
      "Ativos com dados incompletos são marcados automaticamente",
    ],
  },
  {
    id: "inventario",
    titulo: "Inventário",
    icon: ClipboardList,
    descricao: "Realização e controle de inventários periódicos dos ativos.",
    funcionalidades: [
      "Criação de campanhas de inventário",
      "Conferência de ativos por filial/área",
      "Registro de divergências encontradas",
      "Relatório de conclusão do inventário",
    ],
    dicasUso: [
      "Realize inventários pelo menos uma vez por ano",
      "Organize por filial para facilitar a conferência física",
      "Marque as divergências para posterior investigação",
    ],
  },
  {
    id: "relatorios",
    titulo: "Relatórios",
    icon: BarChart3,
    descricao: "Geração de relatórios analíticos e gerenciais do inventário.",
    funcionalidades: [
      "Relatório de ativos por colaborador",
      "Relatório de ativos por filial",
      "Relatório de ativos por status",
      "Relatório de movimentações por período",
      "Exportação para Excel e PDF",
    ],
    dicasUso: [
      "Use filtros para gerar relatórios específicos",
      "Exporte para Excel para análises adicionais",
      "Relatórios são úteis para auditorias e prestação de contas",
    ],
  },
  {
    id: "importacao",
    titulo: "Importação",
    icon: Upload,
    descricao: "Importação em massa de ativos através de arquivos CSV.",
    funcionalidades: [
      "Upload de arquivo CSV com dados dos ativos",
      "Preview dos dados antes de importar",
      "Mapeamento automático de colunas",
      "Detecção de duplicidades (não bloqueia, apenas marca)",
      "Reconhecimento automático de filiais por código",
      "Relatório de importação com resultados",
    ],
    dicasUso: [
      "Use o modelo CSV disponível para evitar erros",
      "Duplicidades são importadas e marcadas para revisão posterior",
      "Inclua o código da filial (ex: 010101) para vinculação automática",
    ],
  },
  {
    id: "configuracoes",
    titulo: "Configurações",
    icon: Settings,
    descricao: "Configurações gerais do sistema e dados auxiliares.",
    funcionalidades: [
      "Cadastro de filiais com códigos",
      "Cadastro de centros de custo",
      "Upload de logo para os termos PDF",
      "Configuração de textos padrão dos termos",
      "Backup e restauração do banco de dados",
      "Reset do banco (limpar todos os dados)",
    ],
    dicasUso: [
      "Configure as filiais ANTES de importar dados",
      "O logo aparece no cabeçalho dos termos PDF",
      "Faça backup regularmente para segurança dos dados",
    ],
  },
];

// Informações das filiais
const filiaisInfo = [
  { codigo: "010101", nome: "Ribeirão Preto", palavrasChave: ["ribeirao", "ribeirão", "rib", "010101"] },
  { codigo: "010102", nome: "Araraquara", palavrasChave: ["araraquara", "arara", "010102"] },
  { codigo: "010103", nome: "Barretos", palavrasChave: ["barretos", "010103"] },
  { codigo: "010104", nome: "Guaíra", palavrasChave: ["guaira", "guaíra", "010104"] },
  { codigo: "010105", nome: "Ituverava", palavrasChave: ["ituverava", "010105"] },
  { codigo: "010107", nome: "Orlândia", palavrasChave: ["orlandia", "orlândia", "010107"] },
  { codigo: "010109", nome: "Bebedouro", palavrasChave: ["bebedouro", "010109"] },
  { codigo: "010110", nome: "Monte Alto", palavrasChave: ["monte alto", "montealto", "010110"] },
  { codigo: "010111", nome: "Franca", palavrasChave: ["franca", "010111"] },
  { codigo: "010112", nome: "Itápolis", palavrasChave: ["itapolis", "itápolis", "010112"] },
  { codigo: "010113", nome: "Rio Preto", palavrasChave: ["rio preto", "riopreto", "sjrp", "são josé", "010113"] },
  { codigo: "010114", nome: "Catanduva", palavrasChave: ["catanduva", "010114"] },
  { codigo: "010115", nome: "Jales", palavrasChave: ["jales", "010115"] },
  { codigo: "010116", nome: "Votuporanga", palavrasChave: ["votuporanga", "votu", "010116"] },
  { codigo: "010117", nome: "Tupã", palavrasChave: ["tupa", "tupã", "010117"] },
  { codigo: "010118", nome: "Marília", palavrasChave: ["marilia", "marília", "010118"] },
];

export default function Instrucoes() {
  const [secaoAberta, setSecaoAberta] = useState<string | null>("dashboard");
  const [busca, setBusca] = useState("");

  const toggleSecao = (id: string) => {
    setSecaoAberta(secaoAberta === id ? null : id);
  };

  const secoesFiltradas = busca
    ? secoes.filter(
        (s) =>
          s.titulo.toLowerCase().includes(busca.toLowerCase()) ||
          s.descricao.toLowerCase().includes(busca.toLowerCase()) ||
          s.funcionalidades.some((f) =>
            f.toLowerCase().includes(busca.toLowerCase())
          )
      )
    : secoes;

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <HelpCircle className="w-7 h-7 text-primary-600" />
            Instruções de Uso
          </h1>
          <p className="text-gray-500 mt-1">
            Guia completo para utilização do sistema de Gestão de Ativos TI
          </p>
        </div>
      </div>

      {/* Busca */}
      <div className="card p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar nas instruções..."
            className="input pl-10"
          />
        </div>
      </div>

      {/* Seções de Instrução */}
      <div className="space-y-3">
        {secoesFiltradas.map((secao) => (
          <div key={secao.id} className="card overflow-hidden">
            <button
              onClick={() => toggleSecao(secao.id)}
              className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
                  <secao.icon className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{secao.titulo}</h3>
                  <p className="text-sm text-gray-500">{secao.descricao}</p>
                </div>
              </div>
              {secaoAberta === secao.id ? (
                <ChevronDown className="w-5 h-5 text-gray-400" />
              ) : (
                <ChevronRight className="w-5 h-5 text-gray-400" />
              )}
            </button>

            {secaoAberta === secao.id && (
              <div className="px-4 pb-4 border-t border-gray-100 pt-4">
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Funcionalidades */}
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                      <FileSpreadsheet className="w-4 h-4 text-primary-600" />
                      Funcionalidades
                    </h4>
                    <ul className="space-y-2">
                      {secao.funcionalidades.map((func, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-sm text-gray-600"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-2 flex-shrink-0" />
                          {func}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Dicas */}
                  {secao.dicasUso && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                        <Printer className="w-4 h-4 text-success-600" />
                        Dicas de Uso
                      </h4>
                      <ul className="space-y-2">
                        {secao.dicasUso.map((dica, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-sm text-gray-600 bg-success-50 p-2 rounded-lg"
                          >
                            <span className="text-success-600 font-bold">💡</span>
                            {dica}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Tabela de Filiais */}
      <div className="card">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary-600" />
            Códigos das Filiais para Importação
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Use estes códigos ou palavras-chave na coluna "Filial" do CSV para vinculação automática
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Código
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Filial
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Palavras-chave aceitas
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filiaisInfo.map((filial) => (
                <tr key={filial.codigo} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-mono text-sm font-medium text-primary-600">
                    {filial.codigo}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                    {filial.nome}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    <div className="flex flex-wrap gap-1">
                      {filial.palavrasChave.map((palavra) => (
                        <span
                          key={palavra}
                          className="px-2 py-0.5 bg-gray-100 rounded text-xs"
                        >
                          {palavra}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dicas Gerais */}
      <div className="card p-6 bg-primary-50 border-primary-200">
        <h3 className="font-semibold text-primary-900 mb-4">
          Fluxo Recomendado de Trabalho
        </h3>
        <div className="grid md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg p-4 text-center">
            <div className="w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center mx-auto mb-2 font-bold">
              1
            </div>
            <p className="text-sm font-medium text-gray-900">Configure Filiais</p>
            <p className="text-xs text-gray-500 mt-1">
              Cadastre as filiais em Configurações antes de importar
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 text-center">
            <div className="w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center mx-auto mb-2 font-bold">
              2
            </div>
            <p className="text-sm font-medium text-gray-900">Importe os Ativos</p>
            <p className="text-xs text-gray-500 mt-1">
              Use a tela de Importação para carregar o CSV
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 text-center">
            <div className="w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center mx-auto mb-2 font-bold">
              3
            </div>
            <p className="text-sm font-medium text-gray-900">Revise Duplicidades</p>
            <p className="text-xs text-gray-500 mt-1">
              Verifique e resolva possíveis duplicidades
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 text-center">
            <div className="w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center mx-auto mb-2 font-bold">
              4
            </div>
            <p className="text-sm font-medium text-gray-900">Gere os Termos</p>
            <p className="text-xs text-gray-500 mt-1">
              Crie termos de responsabilidade para entregas
            </p>
          </div>
        </div>
      </div>

      {/* Contato */}
      <div className="card p-4 bg-gray-50">
        <p className="text-sm text-gray-600 text-center">
          Dúvidas ou sugestões? Entre em contato com a equipe de TI.
        </p>
      </div>
    </div>
  );
}

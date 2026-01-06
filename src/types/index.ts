// Tipos base
export interface BaseEntity {
  id: string
  created_at: string
  updated_at: string
}

// Status do Ativo
export type StatusAtivo = 'em_estoque' | 'em_uso' | 'em_manutencao' | 'baixado'

// Tipo de Movimentação
export type TipoMovimentacao = 'entrega' | 'devolucao' | 'troca' | 'manutencao' | 'retorno_manutencao' | 'baixa'

// Status do Termo
export type StatusTermo = 'pendente' | 'assinado' | 'recusado'

// Tipo de Termo
export type TipoTermo = 'entrega' | 'devolucao' | 'troca'

// Filial
export interface Filial extends BaseEntity {
  codigo: string
  descricao: string
  palavras_chave: string | null
  ativo: number
}

// Centro de Custo
export interface CentroCusto extends BaseEntity {
  codigo: string
  descricao: string
  filial_id: string | null
  ativo: number
  filial_descricao?: string
}

// Colaborador
export interface Colaborador extends BaseEntity {
  nome: string
  cpf: string | null
  cargo: string | null
  email: string | null
  telefone: string | null
  matricula: string | null
  filial_id: string | null
  centro_custo_id: string | null
  gestor_id: string | null
  ativo: number
  data_admissao: string | null
  data_desligamento: string | null
  observacoes: string | null
  // Campos de join
  filial_codigo?: string
  filial_descricao?: string
  cc_codigo?: string
  cc_descricao?: string
  gestor_nome?: string
  qtd_ativos?: number
  ativos?: Ativo[]
}

// Ativo
export interface Ativo extends BaseEntity {
  tipo: string
  marca: string | null
  modelo: string | null
  numero_serie: string | null
  patrimonio: string | null
  ano: number | null
  acessorios: string | null
  status: StatusAtivo
  colaborador_id: string | null
  filial_id: string | null
  centro_custo_id: string | null
  data_aquisicao: string | null
  valor_aquisicao: number | null
  nota_fiscal: string | null
  garantia_ate: string | null
  observacoes: string | null
  termo_assinado: number
  data_ultimo_inventario: string | null
  inventario_conferido: number
  // Campos para revisão/duplicidade
  pendente_revisao: number
  motivo_pendencia: string | null
  revisao_ignorada: number
  possivel_duplicidade: number
  duplicidade_ref: string | null
  importacao_id: string | null
  // Campos de join
  colaborador_nome?: string
  colaborador_cpf?: string
  filial_codigo?: string
  filial_descricao?: string
  cc_codigo?: string
  cc_descricao?: string
}

// Movimentação
export interface Movimentacao {
  id: string
  ativo_id: string
  tipo: TipoMovimentacao
  colaborador_origem_id: string | null
  colaborador_destino_id: string | null
  responsavel: string
  data_movimentacao: string
  observacoes: string | null
  termo_id: string | null
  created_at: string
  // Campos de join
  ativo_tipo?: string
  ativo_marca?: string
  ativo_modelo?: string
  ativo_serial?: string
  ativo_patrimonio?: string
  colaborador_origem_nome?: string
  colaborador_destino_nome?: string
}

// Template de Termo
export interface TemplateTermo extends BaseEntity {
  nome: string
  tipo: TipoTermo
  conteudo: string
  ativo: number
}

// Termo
export interface Termo extends BaseEntity {
  template_id: string | null
  ativo_id: string | null  // Agora opcional (múltiplos ativos via termos_ativos)
  colaborador_id: string
  movimentacao_id: string | null
  tipo: TipoTermo
  status: StatusTermo
  data_geracao: string
  data_assinatura: string | null
  responsavel: string
  observacoes: string | null
  arquivo_gerado: string | null
  arquivo_assinado: string | null
  // Campos de join
  ativo_tipo?: string
  ativo_marca?: string
  ativo_modelo?: string
  ativo_serial?: string
  ativo_patrimonio?: string
  ativo_acessorios?: string
  colaborador_nome?: string
  colaborador_cpf?: string
  colaborador_cargo?: string
  colaborador_matricula?: string
  filial_descricao?: string
  cc_descricao?: string
  gestor_nome?: string
  template_nome?: string
  template_conteudo?: string
  // Múltiplos ativos
  ativos?: Ativo[]
}

// Relacionamento Termo-Ativo
export interface TermoAtivo {
  id: string
  termo_id: string
  ativo_id: string
  created_at: string
}

// Anexo
export interface Anexo {
  id: string
  tipo_referencia: string
  referencia_id: string
  nome_arquivo: string
  tipo_arquivo: string
  caminho: string
  tamanho: number | null
  descricao: string | null
  created_at: string
}

// Status do Empréstimo
export type StatusEmprestimo = 'ativo' | 'devolvido' | 'atrasado'

// Empréstimo
export interface Emprestimo extends BaseEntity {
  ativo_id: string
  colaborador_id: string | null
  destinatario_nome: string
  destinatario_documento: string | null
  destinatario_empresa: string | null
  destinatario_telefone: string | null
  motivo: string | null
  observacoes: string | null
  data_emprestimo: string
  data_previsao_devolucao: string | null
  data_devolucao: string | null
  status: StatusEmprestimo
  responsavel_emprestimo: string
  responsavel_devolucao: string | null
  // Campos de join
  ativo_tipo?: string
  ativo_marca?: string
  ativo_modelo?: string
  ativo_serial?: string
  ativo_patrimonio?: string
  colaborador_nome?: string
}

// Form data para Empréstimo
export interface EmprestimoFormData {
  ativo_id: string
  colaborador_id?: string
  destinatario_nome: string
  destinatario_documento?: string
  destinatario_empresa?: string
  destinatario_telefone?: string
  motivo?: string
  observacoes?: string
  data_emprestimo: string
  data_previsao_devolucao?: string
  responsavel_emprestimo: string
}

// Estatísticas do Dashboard
export interface DashboardStats {
  totalAtivos: number
  totalColaboradores: number
  ativosEmUso: number
  ativosEmEstoque: number
  ativosManutencao: number
  ativosBaixados: number
  termosPendentes: number
  ativosSemTermo: number
  ativosSemSerial: number
  ativosSemPatrimonio: number
  // Novos campos
  pendentesRevisao: number
  possivelDuplicidade: number
}

// Estatísticas de Revisão
export interface RevisaoStats {
  totalPendentes: number
  totalDuplicidades: number
  pendentePorMotivo: Array<{ motivo: string; total: number }>
}

// Estatísticas de Estoque
export interface EstoqueStats {
  total: number
  porTipo: Array<{ tipo: string; total: number }>
  porMarca: Array<{ marca: string; total: number }>
  porFilial: Array<{ filial: string; total: number }>
  pendentesRevisao: number
  comDuplicidade: number
}

// Alerta
export interface Alerta {
  tipo: 'info' | 'warning' | 'error' | 'success'
  mensagem: string
  quantidade: number
  prioridade: 'alta' | 'media' | 'baixa'
}

// Dados de Gráficos
export interface DadoGrafico {
  name: string
  value: number
}

export interface DadoAnoFilial {
  ano: string
  filial: string
  quantidade: number
}

export interface GraficosDashboard {
  porStatus: DadoGrafico[]
  porTipo: DadoGrafico[]
  porMarca: DadoGrafico[]
  porFilial: DadoGrafico[]
  porAno: DadoGrafico[]
  porAnoFilial: DadoAnoFilial[]
  movimentacoesPorMes: Array<{ mes: string; total: number }>
}

// Resultado de Importação
export interface ResultadoImportacao {
  id: string
  arquivo: string
  totalLinhas: number
  importados: number
  atualizados: number
  erros: number
  detalhes: string[]
  duplicidades: string[]
}

// Preview de CSV
export interface PreviewCSV {
  headers: string[]
  data: Record<string, string>[]
  totalRows: number
  errors: Array<{ message: string }>
}

// Backup
export interface Backup {
  nome: string
  caminho: string
  tamanho: number
  data: string
}

// Filtros de busca
export interface FiltrosAtivo {
  termo?: string
  status?: StatusAtivo
  tipo?: string
  marca?: string
  filial_id?: string
  colaborador_id?: string
  limit?: number
}

export interface FiltrosColaborador {
  termo?: string
  filial_id?: string
  ativo?: number
}

// Relatório de Inventário
export interface RelatorioInventario {
  total: number
  conferidos: number
  pendentes: number
  porcentagem: number
  porFilial: Array<{
    filial: string
    conferidos: number
    pendentes: number
    total: number
  }>
}

// Configuração
export interface Configuracao {
  chave: string
  valor: string
  tipo: 'string' | 'number' | 'boolean'
  descricao: string | null
  updated_at: string
}

// Form data types
export interface AtivoFormData {
  tipo: string
  marca?: string
  modelo?: string
  numero_serie?: string
  patrimonio?: string
  ano?: number
  acessorios?: string
  status?: StatusAtivo
  colaborador_id?: string
  filial_id?: string
  centro_custo_id?: string
  data_aquisicao?: string
  valor_aquisicao?: number
  nota_fiscal?: string
  garantia_ate?: string
  observacoes?: string
}

export interface ColaboradorFormData {
  nome: string
  cpf?: string
  cargo?: string
  email?: string
  telefone?: string
  matricula?: string
  filial_id?: string
  centro_custo_id?: string
  gestor_id?: string
  data_admissao?: string
  observacoes?: string
}

// Cadastro rápido de colaborador
export interface ColaboradorRapidoFormData {
  nome: string
  matricula?: string
  cargo?: string
  filial_id?: string
  centro_custo_id?: string
}

export interface MovimentacaoFormData {
  ativo_id: string
  tipo: TipoMovimentacao
  colaborador_origem_id?: string
  colaborador_destino_id?: string
  responsavel: string
  data_movimentacao?: string
  observacoes?: string
}

export interface TermoFormData {
  template_id?: string
  ativo_id?: string  // Opcional agora (pode ter múltiplos via ativo_ids)
  ativo_ids?: string[]  // Múltiplos ativos
  colaborador_id: string
  tipo: TipoTermo
  responsavel: string
  observacoes?: string
}

// Filtros de Estoque
export interface FiltrosEstoque {
  tipo?: string
  marca?: string
  filial_id?: string
  pendente_revisao?: boolean
  possivel_duplicidade?: boolean
  termo?: string
}

// Filtros de Movimentações
export interface FiltrosMovimentacao {
  ativo_id?: string
  colaborador_id?: string
  tipo?: TipoMovimentacao
  data_inicio?: string
  data_fim?: string
  filial_id?: string
}

import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Edit,
  ArrowLeftRight,
  FileText,
  Monitor,
  User,
  MapPin,
  Calendar,
  Tag,
  Package,
  History,
  Paperclip,
  ArrowRightLeft,
  Clock,
  CheckCircle,
  AlertTriangle
} from 'lucide-react'
import { useAtivo, useMovimentacoesByAtivo, useAnexos, useEmprestimosByAtivo } from '@/hooks/useApi'
import { PageLoader } from '@/components/ui/LoadingSpinner'
import { StatusAtivoBadge, TipoMovimentacaoBadge } from '@/components/ui/Badge'
import { formatarData, formatarDataHora, formatarMoeda, formatarCPF, cn } from '@/utils/helpers'

export default function AtivoDetalhes() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: ativo, isLoading } = useAtivo(id!)
  const { data: movimentacoes } = useMovimentacoesByAtivo(id!)
  const { data: anexos } = useAnexos('ativo', id!)
  const { data: emprestimos } = useEmprestimosByAtivo(id!)

  if (isLoading) {
    return <PageLoader />
  }

  if (!ativo) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Ativo não encontrado</p>
        <button onClick={() => navigate('/ativos')} className="btn-primary mt-4">
          Voltar para Ativos
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/ativos')} className="btn-icon" title="Voltar para lista de ativos" aria-label="Voltar">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">
                {ativo.marca} {ativo.modelo}
              </h1>
              <StatusAtivoBadge status={ativo.status} />
            </div>
            <p className="text-gray-500 mt-1">
              {ativo.tipo} • Patrimônio: {ativo.patrimonio || 'N/A'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-secondary">
            <Edit className="w-4 h-4" />
            Editar
          </button>
          <button className="btn-secondary">
            <ArrowLeftRight className="w-4 h-4" />
            Movimentar
          </button>
          <button className="btn-primary">
            <FileText className="w-4 h-4" />
            Gerar Termo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Coluna Principal */}
        <div className="lg:col-span-2 space-y-6">
          {/* Informações do Ativo */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <Monitor className="w-5 h-5 text-gray-500" />
                <h2 className="font-semibold text-gray-900">Informações do Ativo</h2>
              </div>
            </div>
            <div className="card-body">
              <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                <div>
                  <p className="text-sm text-gray-500">Tipo</p>
                  <p className="font-medium">{ativo.tipo}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Marca</p>
                  <p className="font-medium">{ativo.marca || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Modelo</p>
                  <p className="font-medium">{ativo.modelo || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Ano</p>
                  <p className="font-medium">{ativo.ano || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Número de Série</p>
                  <p className="font-mono">{ativo.numero_serie || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Patrimônio</p>
                  <p className="font-mono">{ativo.patrimonio || '-'}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-sm text-gray-500">Acessórios</p>
                  <p className="font-medium">{ativo.acessorios || 'Nenhum'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Informações Financeiras */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <Tag className="w-5 h-5 text-gray-500" />
                <h2 className="font-semibold text-gray-900">Informações Financeiras</h2>
              </div>
            </div>
            <div className="card-body">
              <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                <div>
                  <p className="text-sm text-gray-500">Data de Aquisição</p>
                  <p className="font-medium">{formatarData(ativo.data_aquisicao)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Valor de Aquisição</p>
                  <p className="font-medium">{formatarMoeda(ativo.valor_aquisicao)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Nota Fiscal</p>
                  <p className="font-medium">{ativo.nota_fiscal || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Garantia até</p>
                  <p className="font-medium">{formatarData(ativo.garantia_ate)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Histórico de Movimentações */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-gray-500" />
                <h2 className="font-semibold text-gray-900">Histórico de Movimentações</h2>
              </div>
            </div>
            <div className="card-body">
              {movimentacoes && movimentacoes.length > 0 ? (
                <div className="space-y-4">
                  {movimentacoes.map((mov, index) => (
                    <div
                      key={mov.id}
                      className={cn(
                        'timeline-item',
                        index === movimentacoes.length - 1 && 'border-l-0'
                      )}
                    >
                      <div className={cn('timeline-dot', {
                        'bg-success-500': mov.tipo === 'entrega',
                        'bg-primary-500': mov.tipo === 'devolucao' || mov.tipo === 'retorno_manutencao',
                        'bg-warning-500': mov.tipo === 'troca' || mov.tipo === 'manutencao',
                        'bg-gray-500': mov.tipo === 'baixa'
                      })} />

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <TipoMovimentacaoBadge tipo={mov.tipo} />
                            <span className="text-sm text-gray-500">
                              {formatarDataHora(mov.data_movimentacao)}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 mt-1">
                            {mov.colaborador_destino_nome
                              ? `Para: ${mov.colaborador_destino_nome}`
                              : mov.colaborador_origem_nome
                                ? `De: ${mov.colaborador_origem_nome}`
                                : '-'}
                          </p>
                          {mov.observacoes && (
                            <p className="text-sm text-gray-500 mt-1">{mov.observacoes}</p>
                          )}
                        </div>
                        <p className="text-xs text-gray-400">
                          por {mov.responsavel}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-4">Nenhuma movimentação registrada</p>
              )}
            </div>
          </div>

          {/* Histórico de Empréstimos */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ArrowRightLeft className="w-5 h-5 text-gray-500" />
                  <h2 className="font-semibold text-gray-900">Histórico de Empréstimos</h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/emprestimos')}
                  className="text-sm text-primary-600 hover:underline"
                >
                  Ver todos
                </button>
              </div>
            </div>
            <div className="card-body">
              {emprestimos && emprestimos.length > 0 ? (
                <div className="space-y-3">
                  {emprestimos.map((emp) => {
                    const isAtrasado = emp.status === 'ativo' &&
                      emp.data_previsao_devolucao &&
                      new Date(emp.data_previsao_devolucao) < new Date()

                    return (
                      <div key={emp.id} className="p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium text-gray-900">{emp.destinatario_nome}</p>
                            {emp.destinatario_empresa && (
                              <p className="text-sm text-gray-500">{emp.destinatario_empresa}</p>
                            )}
                          </div>
                          {isAtrasado ? (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                              <AlertTriangle className="w-3 h-3" />
                              Atrasado
                            </span>
                          ) : emp.status === 'devolvido' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                              <CheckCircle className="w-3 h-3" />
                              Devolvido
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                              <Clock className="w-3 h-3" />
                              Ativo
                            </span>
                          )}
                        </div>
                        <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
                          <span>Empréstimo: {formatarData(emp.data_emprestimo)}</span>
                          {emp.data_devolucao && (
                            <span>Devolução: {formatarData(emp.data_devolucao)}</span>
                          )}
                        </div>
                        {emp.observacoes && (
                          <p className="text-sm text-gray-600 mt-2">{emp.observacoes}</p>
                        )}
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-gray-500 text-center py-4">Nenhum empréstimo registrado</p>
              )}
            </div>
          </div>
        </div>

        {/* Coluna Lateral */}
        <div className="space-y-6">
          {/* Colaborador */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-gray-500" />
                <h2 className="font-semibold text-gray-900">Colaborador Responsável</h2>
              </div>
            </div>
            <div className="card-body">
              {ativo.colaborador_nome ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
                      <span className="text-primary-700 font-medium">
                        {ativo.colaborador_nome.split(' ').map(n => n[0]).slice(0, 2).join('')}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{ativo.colaborador_nome}</p>
                      <p className="text-sm text-gray-500">
                        {formatarCPF(ativo.colaborador_cpf)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate(`/colaboradores/${ativo.colaborador_id}`)}
                    className="text-sm text-primary-600 hover:underline"
                  >
                    Ver perfil completo
                  </button>
                </div>
              ) : (
                <div className="text-center py-4">
                  <Package className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">Ativo em estoque</p>
                  <p className="text-xs text-gray-400">Não alocado a nenhum colaborador</p>
                </div>
              )}
            </div>
          </div>

          {/* Localização */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-gray-500" />
                <h2 className="font-semibold text-gray-900">Localização</h2>
              </div>
            </div>
            <div className="card-body space-y-3">
              <div>
                <p className="text-sm text-gray-500">Filial</p>
                <p className="font-medium">
                  {ativo.filial_codigo ? `${ativo.filial_codigo} - ` : ''}
                  {ativo.filial_descricao || '-'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Centro de Custo</p>
                <p className="font-medium">
                  {ativo.cc_codigo ? `${ativo.cc_codigo} - ` : ''}
                  {ativo.cc_descricao || '-'}
                </p>
              </div>
            </div>
          </div>

          {/* Status do Termo */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-gray-500" />
                <h2 className="font-semibold text-gray-900">Termo de Responsabilidade</h2>
              </div>
            </div>
            <div className="card-body">
              <div className={cn(
                'p-3 rounded-lg text-center',
                ativo.termo_assinado ? 'bg-success-50' : 'bg-warning-50'
              )}>
                <p className={cn(
                  'font-medium',
                  ativo.termo_assinado ? 'text-success-700' : 'text-warning-700'
                )}>
                  {ativo.termo_assinado ? 'Termo Assinado' : 'Pendente de Assinatura'}
                </p>
              </div>
              {!ativo.termo_assinado && ativo.status === 'em_uso' && (
                <button className="btn-primary w-full mt-3">
                  <FileText className="w-4 h-4" />
                  Gerar Termo
                </button>
              )}
            </div>
          </div>

          {/* Inventário */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-gray-500" />
                <h2 className="font-semibold text-gray-900">Inventário</h2>
              </div>
            </div>
            <div className="card-body space-y-3">
              <div>
                <p className="text-sm text-gray-500">Última conferência</p>
                <p className="font-medium">{formatarData(ativo.data_ultimo_inventario)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Status</p>
                <p className={cn(
                  'font-medium',
                  ativo.inventario_conferido ? 'text-success-600' : 'text-gray-500'
                )}>
                  {ativo.inventario_conferido ? 'Conferido' : 'Pendente de conferência'}
                </p>
              </div>
            </div>
          </div>

          {/* Anexos */}
          <div className="card">
            <div className="card-header">
              <div className="flex items-center gap-2">
                <Paperclip className="w-5 h-5 text-gray-500" />
                <h2 className="font-semibold text-gray-900">Anexos</h2>
              </div>
            </div>
            <div className="card-body">
              {anexos && (anexos as unknown[]).length > 0 ? (
                <ul className="space-y-2">
                  {(anexos as Array<{ id: string; nome_arquivo: string }>).map((anexo) => (
                    <li key={anexo.id} className="flex items-center gap-2 text-sm">
                      <Paperclip className="w-4 h-4 text-gray-400" />
                      <span className="truncate">{anexo.nome_arquivo}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-500 text-center">Nenhum anexo</p>
              )}
              <button className="btn-secondary w-full mt-3 text-sm">
                Adicionar Anexo
              </button>
            </div>
          </div>

          {/* Observações */}
          {ativo.observacoes && (
            <div className="card">
              <div className="card-header">
                <h2 className="font-semibold text-gray-900">Observações</h2>
              </div>
              <div className="card-body">
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{ativo.observacoes}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

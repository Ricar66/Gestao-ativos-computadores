import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Edit, User, MapPin, Monitor, History } from 'lucide-react'
import toast from 'react-hot-toast'
import { useColaborador, useMovimentacoesByColaborador } from '@/hooks/useApi'
import { PageLoader } from '@/components/ui/LoadingSpinner'
import { StatusAtivoBadge, TipoMovimentacaoBadge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui'
import ColaboradorForm from '@/components/forms/ColaboradorForm'
import { formatarData, formatarCPF, cn } from '@/utils/helpers'
import type { Ativo } from '@/types'

export default function ColaboradorDetalhes() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: colaborador, isLoading } = useColaborador(id!)
  const { data: movimentacoes } = useMovimentacoesByColaborador(id!)
  const [modalEditarAberto, setModalEditarAberto] = useState(false)

  if (isLoading) return <PageLoader />

  if (!colaborador) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Colaborador não encontrado</p>
        <button onClick={() => navigate('/colaboradores')} className="btn-primary mt-4">Voltar</button>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/colaboradores')}
          className="btn-icon"
          title="Voltar para lista de colaboradores"
          aria-label="Voltar para lista de colaboradores"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900">{colaborador.nome}</h1>
          <p className="text-gray-500">{colaborador.cargo || 'Sem cargo'} • {formatarCPF(colaborador.cpf)}</p>
        </div>
        <button
          type="button"
          onClick={() => setModalEditarAberto(true)}
          className="btn-secondary"
        >
          <Edit className="w-4 h-4" /> Editar
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Informações */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <div className="card-header flex items-center gap-2">
              <User className="w-5 h-5 text-gray-500" />
              <h2 className="font-semibold">Informações</h2>
            </div>
            <div className="card-body grid grid-cols-2 gap-4">
              <div><p className="text-sm text-gray-500">Nome</p><p className="font-medium">{colaborador.nome}</p></div>
              <div><p className="text-sm text-gray-500">CPF</p><p className="font-mono">{formatarCPF(colaborador.cpf)}</p></div>
              <div><p className="text-sm text-gray-500">Cargo</p><p className="font-medium">{colaborador.cargo || '-'}</p></div>
              <div><p className="text-sm text-gray-500">Email</p><p>{colaborador.email || '-'}</p></div>
              <div><p className="text-sm text-gray-500">Telefone</p><p>{colaborador.telefone || '-'}</p></div>
              <div><p className="text-sm text-gray-500">Admissão</p><p>{formatarData(colaborador.data_admissao)}</p></div>
            </div>
          </div>

          {/* Ativos */}
          <div className="card">
            <div className="card-header flex items-center gap-2">
              <Monitor className="w-5 h-5 text-gray-500" />
              <h2 className="font-semibold">Ativos sob Responsabilidade</h2>
            </div>
            <div className="divide-y">
              {colaborador.ativos && colaborador.ativos.length > 0 ? (
                colaborador.ativos.map((ativo: Ativo) => (
                  <div key={ativo.id} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 cursor-pointer" onClick={() => navigate(`/ativos/${ativo.id}`)}>
                    <div>
                      <p className="font-medium">{ativo.marca} {ativo.modelo}</p>
                      <p className="text-sm text-gray-500">{ativo.tipo} • Pat: {ativo.patrimonio || 'N/A'}</p>
                    </div>
                    <StatusAtivoBadge status={ativo.status} />
                  </div>
                ))
              ) : (
                <div className="px-6 py-8 text-center text-gray-500">Nenhum ativo</div>
              )}
            </div>
          </div>

          {/* Movimentações */}
          <div className="card">
            <div className="card-header flex items-center gap-2">
              <History className="w-5 h-5 text-gray-500" />
              <h2 className="font-semibold">Histórico</h2>
            </div>
            <div className="card-body">
              {movimentacoes && movimentacoes.length > 0 ? (
                <div className="space-y-4">
                  {movimentacoes.slice(0, 10).map((mov) => (
                    <div key={mov.id} className="flex items-center gap-4 text-sm">
                      <TipoMovimentacaoBadge tipo={mov.tipo} />
                      <span>{mov.ativo_marca} {mov.ativo_modelo}</span>
                      <span className="text-gray-500 ml-auto">{formatarData(mov.data_movimentacao)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-center">Nenhuma movimentação</p>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="card">
            <div className="card-header flex items-center gap-2">
              <MapPin className="w-5 h-5 text-gray-500" />
              <h2 className="font-semibold">Lotação</h2>
            </div>
            <div className="card-body space-y-3">
              <div><p className="text-sm text-gray-500">Filial</p><p className="font-medium">{colaborador.filial_descricao || '-'}</p></div>
              <div><p className="text-sm text-gray-500">Centro de Custo</p><p className="font-medium">{colaborador.cc_descricao || '-'}</p></div>
              <div><p className="text-sm text-gray-500">Gestor</p><p className="font-medium">{colaborador.gestor_nome || '-'}</p></div>
            </div>
          </div>

          <div className="card p-6">
            <div className={cn('p-3 rounded-lg text-center', colaborador.ativo ? 'bg-success-50' : 'bg-gray-100')}>
              <p className={cn('font-medium', colaborador.ativo ? 'text-success-700' : 'text-gray-700')}>
                {colaborador.ativo ? 'Colaborador Ativo' : 'Colaborador Inativo'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Editar Colaborador */}
      <Modal
        open={modalEditarAberto}
        onClose={() => setModalEditarAberto(false)}
        title="Editar Colaborador"
        size="lg"
      >
        <ColaboradorForm
          colaborador={colaborador}
          onSuccess={() => {
            setModalEditarAberto(false)
            toast.success('Colaborador atualizado com sucesso')
          }}
          onCancel={() => setModalEditarAberto(false)}
        />
      </Modal>
    </div>
  )
}

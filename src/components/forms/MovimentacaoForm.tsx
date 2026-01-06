import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useCreateMovimentacao, useColaboradores } from '@/hooks/useApi'
import type { Ativo, MovimentacaoFormData, TipoMovimentacao } from '@/types'
import { statusAtivoLabels } from '@/utils/helpers'

const movimentacaoSchema = z.object({
  ativo_id: z.string().min(1, 'Ativo é obrigatório'),
  tipo: z.enum(['entrega', 'devolucao', 'troca', 'manutencao', 'retorno_manutencao', 'baixa']),
  colaborador_origem_id: z.string().optional(),
  colaborador_destino_id: z.string().optional(),
  responsavel: z.string().min(1, 'Responsável é obrigatório'),
  data_movimentacao: z.string().optional(),
  observacoes: z.string().optional()
})

interface MovimentacaoFormProps {
  ativo: Ativo
  onSuccess: () => void
  onCancel: () => void
}

export default function MovimentacaoForm({ ativo, onSuccess, onCancel }: MovimentacaoFormProps) {
  const createMovimentacao = useCreateMovimentacao()
  const { data: colaboradores } = useColaboradores()

  // Determinar tipos de movimentação disponíveis baseado no status atual
  const getTiposDisponiveis = (): Array<{ value: TipoMovimentacao; label: string }> => {
    switch (ativo.status) {
      case 'em_estoque':
        return [
          { value: 'entrega', label: 'Entrega para Colaborador' },
          { value: 'baixa', label: 'Baixa/Descarte' }
        ]
      case 'em_uso':
        return [
          { value: 'devolucao', label: 'Devolução para Estoque' },
          { value: 'troca', label: 'Troca de Colaborador' },
          { value: 'manutencao', label: 'Enviar para Manutenção' },
          { value: 'baixa', label: 'Baixa/Descarte' }
        ]
      case 'em_manutencao':
        return [
          { value: 'retorno_manutencao', label: 'Retorno da Manutenção' },
          { value: 'baixa', label: 'Baixa/Descarte' }
        ]
      default:
        return []
    }
  }

  const tiposDisponiveis = getTiposDisponiveis()

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<MovimentacaoFormData>({
    resolver: zodResolver(movimentacaoSchema),
    defaultValues: {
      ativo_id: ativo.id,
      tipo: tiposDisponiveis[0]?.value || 'entrega',
      colaborador_origem_id: ativo.colaborador_id || '',
      colaborador_destino_id: '',
      responsavel: '',
      data_movimentacao: new Date().toISOString().split('T')[0],
      observacoes: ''
    }
  })

  const tipoSelecionado = watch('tipo')

  // Determinar se precisa de colaborador destino
  const precisaDestinatario = ['entrega', 'troca'].includes(tipoSelecionado)

  const onSubmit = async (data: MovimentacaoFormData) => {
    try {
      await createMovimentacao.mutateAsync(data)
      onSuccess()
    } catch (error) {
      console.error('Erro ao criar movimentação:', error)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Info do Ativo */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h4 className="text-sm font-medium text-gray-700 mb-2">Ativo Selecionado</h4>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-gray-500">Patrimônio:</span>
            <span className="ml-2 font-mono">{ativo.patrimonio || '-'}</span>
          </div>
          <div>
            <span className="text-gray-500">Série:</span>
            <span className="ml-2 font-mono">{ativo.numero_serie || '-'}</span>
          </div>
          <div>
            <span className="text-gray-500">Tipo:</span>
            <span className="ml-2">{ativo.tipo}</span>
          </div>
          <div>
            <span className="text-gray-500">Marca/Modelo:</span>
            <span className="ml-2">{ativo.marca} {ativo.modelo}</span>
          </div>
          <div>
            <span className="text-gray-500">Status Atual:</span>
            <span className="ml-2 font-medium">{statusAtivoLabels[ativo.status]}</span>
          </div>
          {ativo.colaborador_nome && (
            <div>
              <span className="text-gray-500">Com:</span>
              <span className="ml-2">{ativo.colaborador_nome}</span>
            </div>
          )}
        </div>
      </div>

      <input type="hidden" {...register('ativo_id')} />

      {/* Tipo de Movimentação */}
      <div>
        <label className="label">Tipo de Movimentação *</label>
        <select {...register('tipo')} className="select">
          {tiposDisponiveis.map((tipo) => (
            <option key={tipo.value} value={tipo.value}>
              {tipo.label}
            </option>
          ))}
        </select>
      </div>

      {/* Colaborador Destino (se aplicável) */}
      {precisaDestinatario && (
        <div>
          <label className="label">Colaborador Destino *</label>
          <select
            {...register('colaborador_destino_id')}
            className={`select ${errors.colaborador_destino_id ? 'input-error' : ''}`}
          >
            <option value="">Selecione o colaborador...</option>
            {colaboradores
              ?.filter(c => c.ativo && c.id !== ativo.colaborador_id)
              .map((colab) => (
                <option key={colab.id} value={colab.id}>
                  {colab.nome} {colab.cargo ? `- ${colab.cargo}` : ''} {colab.filial_descricao ? `(${colab.filial_descricao})` : ''}
                </option>
              ))}
          </select>
          {errors.colaborador_destino_id && (
            <p className="text-sm text-danger-600 mt-1">{errors.colaborador_destino_id.message}</p>
          )}
        </div>
      )}

      {/* Data e Responsável */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="label">Data da Movimentação *</label>
          <input
            {...register('data_movimentacao')}
            type="date"
            className="input"
          />
        </div>

        <div>
          <label className="label">Responsável (TI) *</label>
          <input
            {...register('responsavel')}
            type="text"
            className={`input ${errors.responsavel ? 'input-error' : ''}`}
            placeholder="Nome do responsável pela movimentação"
          />
          {errors.responsavel && (
            <p className="text-sm text-danger-600 mt-1">{errors.responsavel.message}</p>
          )}
        </div>
      </div>

      {/* Observações */}
      <div>
        <label className="label">Observações</label>
        <textarea
          {...register('observacoes')}
          rows={3}
          className="input"
          placeholder="Motivo da movimentação, condições do equipamento, etc."
        />
      </div>

      {/* Aviso */}
      {tipoSelecionado === 'baixa' && (
        <div className="bg-warning-50 border border-warning-200 rounded-lg p-4">
          <p className="text-sm text-warning-800">
            <strong>Atenção:</strong> A baixa do ativo é uma ação irreversível.
            O ativo será marcado como "Baixado" e não poderá mais ser movimentado.
          </p>
        </div>
      )}

      {/* Botões */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t">
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancelar
        </button>
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? 'Registrando...' : 'Registrar Movimentação'}
        </button>
      </div>
    </form>
  )
}

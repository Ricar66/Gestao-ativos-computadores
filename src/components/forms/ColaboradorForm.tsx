import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useCreateColaborador, useUpdateColaborador, useFiliais, useCentrosCusto, useColaboradores } from '@/hooks/useApi'
import type { Colaborador, ColaboradorFormData } from '@/types'

const colaboradorSchema = z.object({
  nome: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  cpf: z.string().optional(),
  cargo: z.string().optional(),
  email: z.string().email('Email inválido').optional().or(z.literal('')),
  telefone: z.string().optional(),
  filial_id: z.string().optional(),
  centro_custo_id: z.string().optional(),
  gestor_id: z.string().optional(),
  data_admissao: z.string().optional(),
  observacoes: z.string().optional()
})

interface ColaboradorFormProps {
  colaborador?: Colaborador
  onSuccess: () => void
  onCancel: () => void
}

export default function ColaboradorForm({ colaborador, onSuccess, onCancel }: ColaboradorFormProps) {
  const createColaborador = useCreateColaborador()
  const updateColaborador = useUpdateColaborador()
  const { data: filiais } = useFiliais()
  const { data: centrosCusto } = useCentrosCusto()
  const { data: colaboradores } = useColaboradores()

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<ColaboradorFormData>({
    resolver: zodResolver(colaboradorSchema),
    defaultValues: {
      nome: colaborador?.nome || '',
      cpf: colaborador?.cpf || '',
      cargo: colaborador?.cargo || '',
      email: colaborador?.email || '',
      telefone: colaborador?.telefone || '',
      filial_id: colaborador?.filial_id || '',
      centro_custo_id: colaborador?.centro_custo_id || '',
      gestor_id: colaborador?.gestor_id || '',
      data_admissao: colaborador?.data_admissao?.split('T')[0] || '',
      observacoes: colaborador?.observacoes || ''
    }
  })

  const filialSelecionada = watch('filial_id')
  const ccFiltrados = centrosCusto?.filter(cc => !filialSelecionada || cc.filial_id === filialSelecionada)

  const onSubmit = async (data: ColaboradorFormData) => {
    try {
      if (colaborador) {
        await updateColaborador.mutateAsync({ id: colaborador.id, data })
      } else {
        await createColaborador.mutateAsync(data)
      }
      onSuccess()
    } catch (error) {
      console.error('Erro ao salvar colaborador:', error)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Dados Pessoais */}
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-4">Dados Pessoais</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="label">Nome Completo *</label>
            <input
              {...register('nome')}
              type="text"
              className={`input ${errors.nome ? 'input-error' : ''}`}
              placeholder="Nome do colaborador"
            />
            {errors.nome && <p className="text-sm text-danger-600 mt-1">{errors.nome.message}</p>}
          </div>

          <div>
            <label className="label">CPF</label>
            <input
              {...register('cpf')}
              type="text"
              className="input font-mono"
              placeholder="000.000.000-00"
            />
          </div>

          <div>
            <label className="label">Cargo</label>
            <input
              {...register('cargo')}
              type="text"
              className="input"
              placeholder="Ex: Analista, Gerente..."
            />
          </div>

          <div>
            <label className="label">Email</label>
            <input
              {...register('email')}
              type="email"
              className={`input ${errors.email ? 'input-error' : ''}`}
              placeholder="email@empresa.com"
            />
            {errors.email && <p className="text-sm text-danger-600 mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="label">Telefone</label>
            <input
              {...register('telefone')}
              type="text"
              className="input"
              placeholder="(00) 00000-0000"
            />
          </div>
        </div>
      </div>

      {/* Lotação */}
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-4">Lotação</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Filial</label>
            <select {...register('filial_id')} className="select">
              <option value="">Selecione...</option>
              {filiais?.map((filial) => (
                <option key={filial.id} value={filial.id}>
                  {filial.codigo} - {filial.descricao}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Centro de Custo</label>
            <select {...register('centro_custo_id')} className="select">
              <option value="">Selecione...</option>
              {ccFiltrados?.map((cc) => (
                <option key={cc.id} value={cc.id}>
                  {cc.codigo} - {cc.descricao}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Gestor</label>
            <select {...register('gestor_id')} className="select">
              <option value="">Selecione...</option>
              {colaboradores
                ?.filter(c => c.ativo && c.id !== colaborador?.id)
                .map((colab) => (
                  <option key={colab.id} value={colab.id}>
                    {colab.nome} {colab.cargo ? `- ${colab.cargo}` : ''}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="label">Data de Admissão</label>
            <input {...register('data_admissao')} type="date" className="input" />
          </div>
        </div>
      </div>

      {/* Observações */}
      <div>
        <label className="label">Observações</label>
        <textarea
          {...register('observacoes')}
          rows={3}
          className="input"
          placeholder="Informações adicionais..."
        />
      </div>

      {/* Botões */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t">
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancelar
        </button>
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? 'Salvando...' : colaborador ? 'Atualizar' : 'Cadastrar'}
        </button>
      </div>
    </form>
  )
}

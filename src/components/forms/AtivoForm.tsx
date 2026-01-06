import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useCreateAtivo, useUpdateAtivo, useFiliais, useCentrosCusto, useColaboradores } from '@/hooks/useApi'
import type { Ativo, AtivoFormData } from '@/types'

const ativoSchema = z.object({
  tipo: z.string().min(1, 'Tipo é obrigatório'),
  marca: z.string().optional(),
  modelo: z.string().optional(),
  numero_serie: z.string().optional(),
  patrimonio: z.string().optional(),
  ano: z.coerce.number().optional(),
  acessorios: z.string().optional(),
  status: z.enum(['em_estoque', 'em_uso', 'em_manutencao', 'baixado']).optional(),
  colaborador_id: z.string().optional(),
  filial_id: z.string().optional(),
  centro_custo_id: z.string().optional(),
  data_aquisicao: z.string().optional(),
  valor_aquisicao: z.coerce.number().optional(),
  nota_fiscal: z.string().optional(),
  garantia_ate: z.string().optional(),
  observacoes: z.string().optional()
})

interface AtivoFormProps {
  ativo?: Ativo
  onSuccess: () => void
  onCancel: () => void
  defaultStatus?: 'em_estoque' | 'em_uso' | 'em_manutencao' | 'baixado'
}

export default function AtivoForm({ ativo, onSuccess, onCancel, defaultStatus }: AtivoFormProps) {
  const createAtivo = useCreateAtivo()
  const updateAtivo = useUpdateAtivo()
  const { data: filiais } = useFiliais()
  const { data: centrosCusto } = useCentrosCusto()
  const { data: colaboradores } = useColaboradores()

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<AtivoFormData>({
    resolver: zodResolver(ativoSchema),
    defaultValues: {
      tipo: ativo?.tipo || '',
      marca: ativo?.marca || '',
      modelo: ativo?.modelo || '',
      numero_serie: ativo?.numero_serie || '',
      patrimonio: ativo?.patrimonio || '',
      ano: ativo?.ano || undefined,
      acessorios: ativo?.acessorios || '',
      status: ativo?.status || defaultStatus || 'em_estoque',
      colaborador_id: ativo?.colaborador_id || '',
      filial_id: ativo?.filial_id || '',
      centro_custo_id: ativo?.centro_custo_id || '',
      data_aquisicao: ativo?.data_aquisicao?.split('T')[0] || '',
      valor_aquisicao: ativo?.valor_aquisicao || undefined,
      nota_fiscal: ativo?.nota_fiscal || '',
      garantia_ate: ativo?.garantia_ate?.split('T')[0] || '',
      observacoes: ativo?.observacoes || ''
    }
  })

  const filialSelecionada = watch('filial_id')
  const ccFiltrados = centrosCusto?.filter(cc => !filialSelecionada || cc.filial_id === filialSelecionada)

  const onSubmit = async (data: AtivoFormData) => {
    try {
      if (ativo) {
        await updateAtivo.mutateAsync({ id: ativo.id, data })
      } else {
        await createAtivo.mutateAsync(data)
      }
      onSuccess()
    } catch (error) {
      console.error('Erro ao salvar ativo:', error)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Informações Básicas */}
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-4">Informações Básicas</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Tipo *</label>
            <select {...register('tipo')} className={`select ${errors.tipo ? 'input-error' : ''}`}>
              <option value="">Selecione...</option>
              <option value="Notebook">Notebook</option>
              <option value="Desktop">Desktop</option>
              <option value="Monitor">Monitor</option>
              <option value="Impressora">Impressora</option>
              <option value="Tablet">Tablet</option>
              <option value="Celular">Celular</option>
              <option value="Outros">Outros</option>
            </select>
            {errors.tipo && <p className="text-sm text-danger-600 mt-1">{errors.tipo.message}</p>}
          </div>

          <div>
            <label className="label">Status</label>
            <select {...register('status')} className="select">
              <option value="em_estoque">Em Estoque</option>
              <option value="em_uso">Em Uso</option>
              <option value="em_manutencao">Em Manutenção</option>
              <option value="baixado">Baixado</option>
            </select>
          </div>

          <div>
            <label className="label">Marca</label>
            <input {...register('marca')} type="text" className="input" placeholder="Ex: Dell, HP, Lenovo..." />
          </div>

          <div>
            <label className="label">Modelo</label>
            <input {...register('modelo')} type="text" className="input" placeholder="Ex: Latitude 5520" />
          </div>

          <div>
            <label className="label">Número de Série</label>
            <input {...register('numero_serie')} type="text" className="input font-mono" placeholder="Ex: ABC123456" />
          </div>

          <div>
            <label className="label">Patrimônio</label>
            <input {...register('patrimonio')} type="text" className="input font-mono" placeholder="Ex: PAT-0001" />
          </div>

          <div>
            <label className="label">Ano</label>
            <input {...register('ano')} type="number" className="input" placeholder="Ex: 2023" min="2000" max="2030" />
          </div>

          <div>
            <label className="label">Acessórios</label>
            <input {...register('acessorios')} type="text" className="input" placeholder="Ex: Mouse, Carregador, Bolsa" />
          </div>
        </div>
      </div>

      {/* Localização */}
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-4">Localização / Alocação</h3>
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

          <div className="sm:col-span-2">
            <label className="label">Colaborador Responsável</label>
            <select {...register('colaborador_id')} className="select">
              <option value="">Nenhum (em estoque)</option>
              {colaboradores?.filter(c => c.ativo).map((colab) => (
                <option key={colab.id} value={colab.id}>
                  {colab.nome} {colab.cpf ? `(${colab.cpf})` : ''}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Informações Financeiras */}
      <div>
        <h3 className="text-sm font-medium text-gray-900 mb-4">Informações Financeiras</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Data de Aquisição</label>
            <input {...register('data_aquisicao')} type="date" className="input" />
          </div>

          <div>
            <label className="label">Valor de Aquisição (R$)</label>
            <input {...register('valor_aquisicao')} type="number" step="0.01" className="input" placeholder="0,00" />
          </div>

          <div>
            <label className="label">Nota Fiscal</label>
            <input {...register('nota_fiscal')} type="text" className="input" placeholder="Número da NF" />
          </div>

          <div>
            <label className="label">Garantia até</label>
            <input {...register('garantia_ate')} type="date" className="input" />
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
          placeholder="Informações adicionais sobre o ativo..."
        />
      </div>

      {/* Botões */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t">
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancelar
        </button>
        <button type="submit" disabled={isSubmitting} className="btn-primary">
          {isSubmitting ? 'Salvando...' : ativo ? 'Atualizar' : 'Cadastrar'}
        </button>
      </div>
    </form>
  )
}

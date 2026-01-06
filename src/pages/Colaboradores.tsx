import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { createColumnHelper } from '@tanstack/react-table'
import { Plus, Eye, Edit, Trash2, MoreVertical } from 'lucide-react'
import { Menu } from '@headlessui/react'
import toast from 'react-hot-toast'
import { useColaboradores, useDeleteColaborador, useFiliais } from '@/hooks/useApi'
import { DataTable, Modal, ConfirmDialog } from '@/components/ui'
import { PageLoader } from '@/components/ui/LoadingSpinner'
import ColaboradorForm from '@/components/forms/ColaboradorForm'
import type { Colaborador } from '@/types'
import { cn, formatarCPF } from '@/utils/helpers'

const columnHelper = createColumnHelper<Colaborador>()

export default function Colaboradores() {
  const navigate = useNavigate()
  const { data: colaboradores, isLoading } = useColaboradores()
  const { data: filiais } = useFiliais()
  const deleteColaborador = useDeleteColaborador()

  const [modalNovoAberto, setModalNovoAberto] = useState(false)
  const [modalEditarAberto, setModalEditarAberto] = useState(false)
  const [colaboradorSelecionado, setColaboradorSelecionado] = useState<Colaborador | null>(null)
  const [confirmarExclusao, setConfirmarExclusao] = useState(false)

  // Filtros
  const [filtroFilial, setFiltroFilial] = useState('')
  const [filtroAtivo, setFiltroAtivo] = useState<'' | '1' | '0'>('')

  // Dados filtrados
  const dadosFiltrados = useMemo(() => {
    if (!colaboradores) return []

    return colaboradores.filter((colab) => {
      if (filtroFilial && colab.filial_id !== filtroFilial) return false
      if (filtroAtivo !== '' && colab.ativo !== Number(filtroAtivo)) return false
      return true
    })
  }, [colaboradores, filtroFilial, filtroAtivo])

  const columns = useMemo(() => [
    columnHelper.accessor('nome', {
      header: 'Nome',
      cell: (info) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
            <span className="text-primary-700 text-xs font-medium">
              {info.getValue()?.split(' ').map(n => n[0]).slice(0, 2).join('') || '??'}
            </span>
          </div>
          <div>
            <p className="font-medium text-gray-900">{info.getValue()}</p>
            <p className="text-xs text-gray-500">{info.row.original.cargo || '-'}</p>
          </div>
        </div>
      )
    }),
    columnHelper.accessor('cpf', {
      header: 'CPF',
      cell: (info) => (
        <span className="font-mono text-sm">{formatarCPF(info.getValue())}</span>
      )
    }),
    columnHelper.accessor('filial_descricao', {
      header: 'Filial',
      cell: (info) => info.getValue() || '-'
    }),
    columnHelper.accessor('cc_descricao', {
      header: 'Centro de Custo',
      cell: (info) => info.getValue() || '-'
    }),
    columnHelper.accessor('qtd_ativos', {
      header: 'Ativos',
      cell: (info) => (
        <span className={cn(
          'inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium',
          (info.getValue() || 0) > 0 ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-500'
        )}>
          {info.getValue() || 0}
        </span>
      )
    }),
    columnHelper.accessor('ativo', {
      header: 'Status',
      cell: (info) => (
        <span className={cn(
          'badge',
          info.getValue() ? 'badge-success' : 'badge-gray'
        )}>
          {info.getValue() ? 'Ativo' : 'Inativo'}
        </span>
      )
    }),
    columnHelper.display({
      id: 'acoes',
      header: '',
      cell: (info) => (
        <Menu as="div" className="relative">
          <Menu.Button className="btn-icon">
            <MoreVertical className="w-4 h-4" />
          </Menu.Button>
          <Menu.Items className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-100 py-1 z-10">
            <Menu.Item>
              {({ active }) => (
                <button
                  onClick={() => navigate(`/colaboradores/${info.row.original.id}`)}
                  className={cn('flex items-center gap-2 w-full px-4 py-2 text-sm', active && 'bg-gray-50')}
                >
                  <Eye className="w-4 h-4" />
                  Ver detalhes
                </button>
              )}
            </Menu.Item>
            <Menu.Item>
              {({ active }) => (
                <button
                  onClick={() => {
                    setColaboradorSelecionado(info.row.original)
                    setModalEditarAberto(true)
                  }}
                  className={cn('flex items-center gap-2 w-full px-4 py-2 text-sm', active && 'bg-gray-50')}
                >
                  <Edit className="w-4 h-4" />
                  Editar
                </button>
              )}
            </Menu.Item>
            <hr className="my-1" />
            <Menu.Item>
              {({ active }) => (
                <button
                  onClick={() => {
                    setColaboradorSelecionado(info.row.original)
                    setConfirmarExclusao(true)
                  }}
                  className={cn('flex items-center gap-2 w-full px-4 py-2 text-sm text-danger-600', active && 'bg-danger-50')}
                >
                  <Trash2 className="w-4 h-4" />
                  Excluir
                </button>
              )}
            </Menu.Item>
          </Menu.Items>
        </Menu>
      )
    })
  ], [navigate])

  const handleExcluir = async () => {
    if (!colaboradorSelecionado) return

    try {
      await deleteColaborador.mutateAsync(colaboradorSelecionado.id)
      toast.success('Colaborador excluído com sucesso')
      setConfirmarExclusao(false)
      setColaboradorSelecionado(null)
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Erro ao excluir colaborador'
      toast.error(errorMessage)
    }
  }

  const handleExportar = async () => {
    try {
      const path = await window.electron.exportacao.exportarExcel('colaboradores')
      toast.success('Arquivo exportado com sucesso')
      window.electron.shell.showItemInFolder(path as string)
    } catch (error) {
      toast.error('Erro ao exportar')
    }
  }

  if (isLoading) {
    return <PageLoader />
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Colaboradores</h1>
          <p className="text-gray-500 mt-1">
            {dadosFiltrados.length} de {colaboradores?.length || 0} colaboradores
          </p>
        </div>
        <button onClick={() => setModalNovoAberto(true)} className="btn-primary">
          <Plus className="w-4 h-4" />
          Novo Colaborador
        </button>
      </div>

      {/* Filtros */}
      <div className="card p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="filtro-filial">Filial</label>
            <select
              id="filtro-filial"
              value={filtroFilial}
              onChange={(e) => setFiltroFilial(e.target.value)}
              className="select"
              title="Filtrar por filial"
              aria-label="Filtrar por filial"
            >
              <option value="">Todas</option>
              {filiais?.map((filial) => (
                <option key={filial.id} value={filial.id}>{filial.descricao}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="filtro-status">Status</label>
            <select
              id="filtro-status"
              value={filtroAtivo}
              onChange={(e) => setFiltroAtivo(e.target.value as '' | '1' | '0')}
              className="select"
              title="Filtrar por status"
              aria-label="Filtrar por status"
            >
              <option value="">Todos</option>
              <option value="1">Ativos</option>
              <option value="0">Inativos</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabela */}
      <div className="card">
        <DataTable
          data={dadosFiltrados}
          columns={columns}
          searchPlaceholder="Buscar por nome, CPF, cargo..."
          onExport={handleExportar}
          emptyMessage="Nenhum colaborador encontrado"
          emptyDescription="Cadastre um novo colaborador ou ajuste os filtros."
        />
      </div>

      {/* Modal Novo */}
      <Modal
        open={modalNovoAberto}
        onClose={() => setModalNovoAberto(false)}
        title="Novo Colaborador"
        size="lg"
      >
        <ColaboradorForm
          onSuccess={() => {
            setModalNovoAberto(false)
            toast.success('Colaborador cadastrado com sucesso')
          }}
          onCancel={() => setModalNovoAberto(false)}
        />
      </Modal>

      {/* Modal Editar */}
      <Modal
        open={modalEditarAberto}
        onClose={() => {
          setModalEditarAberto(false)
          setColaboradorSelecionado(null)
        }}
        title="Editar Colaborador"
        size="lg"
      >
        {colaboradorSelecionado && (
          <ColaboradorForm
            colaborador={colaboradorSelecionado}
            onSuccess={() => {
              setModalEditarAberto(false)
              setColaboradorSelecionado(null)
              toast.success('Colaborador atualizado com sucesso')
            }}
            onCancel={() => {
              setModalEditarAberto(false)
              setColaboradorSelecionado(null)
            }}
          />
        )}
      </Modal>

      {/* Confirmar Exclusão */}
      <ConfirmDialog
        open={confirmarExclusao}
        onClose={() => {
          setConfirmarExclusao(false)
          setColaboradorSelecionado(null)
        }}
        onConfirm={handleExcluir}
        title="Excluir Colaborador"
        message={`Tem certeza que deseja excluir ${colaboradorSelecionado?.nome}? Esta ação não pode ser desfeita.`}
        confirmText="Excluir"
        type="danger"
        loading={deleteColaborador.isPending}
      />
    </div>
  )
}

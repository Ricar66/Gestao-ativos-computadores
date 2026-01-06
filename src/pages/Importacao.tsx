import { useState } from 'react'
import { Upload, FileSpreadsheet, CheckCircle, AlertTriangle, XCircle, ChevronRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { usePreviewCSV, useImportarCSV } from '@/hooks/useApi'
import type { PreviewCSV, ResultadoImportacao } from '@/types'
import { cn } from '@/utils/helpers'

type Etapa = 'selecao' | 'preview' | 'importando' | 'resultado'

export default function Importacao() {
  const [etapa, setEtapa] = useState<Etapa>('selecao')
  const [arquivo, setArquivo] = useState<string | null>(null)
  const [preview, setPreview] = useState<PreviewCSV | null>(null)
  const [resultado, setResultado] = useState<ResultadoImportacao | null>(null)

  const previewCSV = usePreviewCSV()
  const importarCSV = useImportarCSV()

  const handleSelecionarArquivo = async () => {
    const files = await window.electron.dialog.openFile({
      filters: [{ name: 'CSV', extensions: ['csv'] }],
      properties: ['openFile']
    })

    if (files && files[0]) {
      setArquivo(files[0])
      try {
        const result = await previewCSV.mutateAsync(files[0])
        setPreview(result)
        setEtapa('preview')
      } catch (error) {
        console.error('Erro ao ler CSV:', error)
        const mensagem = error instanceof Error ? error.message : 'Erro desconhecido'
        toast.error(`Erro ao ler arquivo CSV: ${mensagem}`)
      }
    }
  }

  const handleImportar = async () => {
    if (!arquivo) return

    setEtapa('importando')
    try {
      const result = await importarCSV.mutateAsync({ filePath: arquivo })
      setResultado(result)
      setEtapa('resultado')
      toast.success('Importação concluída!')
    } catch (error) {
      toast.error('Erro na importação')
      setEtapa('preview')
    }
  }

  const resetar = () => {
    setEtapa('selecao')
    setArquivo(null)
    setPreview(null)
    setResultado(null)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Importação de Dados</h1>
        <p className="text-gray-500 mt-1">Importe ativos e colaboradores de arquivo CSV</p>
      </div>

      {/* Stepper */}
      <div className="flex items-center justify-center gap-4">
        {['Selecionar Arquivo', 'Preview', 'Importar', 'Resultado'].map((label, i) => {
          const etapaIndex = ['selecao', 'preview', 'importando', 'resultado'].indexOf(etapa)
          const isAtual = i === etapaIndex
          const isConcluido = i < etapaIndex

          return (
            <div key={label} className="flex items-center gap-2">
              <div className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center font-medium',
                isAtual && 'bg-primary-600 text-white',
                isConcluido && 'bg-success-500 text-white',
                !isAtual && !isConcluido && 'bg-gray-200 text-gray-500'
              )}>
                {isConcluido ? <CheckCircle className="w-5 h-5" /> : i + 1}
              </div>
              <span className={cn('text-sm hidden sm:inline', isAtual && 'font-medium')}>{label}</span>
              {i < 3 && <ChevronRight className="w-4 h-4 text-gray-400" />}
            </div>
          )
        })}
      </div>

      {/* Etapa: Seleção */}
      {etapa === 'selecao' && (
        <div className="card p-8">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary-100 flex items-center justify-center">
              <Upload className="w-8 h-8 text-primary-600" />
            </div>
            <h2 className="text-lg font-semibold mb-2">Selecione o arquivo CSV</h2>
            <p className="text-gray-500 mb-6 max-w-md mx-auto">
              O arquivo deve estar no formato CSV exportado do SharePoint, com separador ponto e vírgula (;) e encoding Latin1/CP1252.
            </p>
            <button onClick={handleSelecionarArquivo} className="btn-primary">
              <FileSpreadsheet className="w-5 h-5" />
              Selecionar Arquivo CSV
            </button>
          </div>

          <div className="mt-8 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-medium mb-2">Colunas esperadas:</h3>
            <p className="text-sm text-gray-600 font-mono">
              NOME; CPF; CARGO; FILIAL; DESCRICAO FILIAL; CC; DESCRICAO CC; TIPO; MARCA; MODELO; NÚMERO DE SÉRIE; PATRIMONIO; ACESSÓRIOS; ANO; TERMO ASSINADO
            </p>
          </div>
        </div>
      )}

      {/* Etapa: Preview */}
      {etapa === 'preview' && preview && (
        <div className="space-y-4">
          <div className="card p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold">Preview do Arquivo</h2>
                <p className="text-sm text-gray-500">{preview.totalRows} linhas encontradas</p>
              </div>
              <div className="flex gap-2">
                <button onClick={resetar} className="btn-secondary">Cancelar</button>
                <button onClick={handleImportar} className="btn-primary">
                  Iniciar Importação
                </button>
              </div>
            </div>
          </div>

          {/* Colunas detectadas */}
          <div className="card p-4">
            <h3 className="font-medium mb-2">Colunas detectadas ({preview.headers?.length || 0}):</h3>
            <div className="flex flex-wrap gap-2">
              {preview.headers?.map((col, i) => (
                <span key={i} className="badge badge-primary">{col}</span>
              ))}
            </div>
          </div>

          {/* Preview dos dados */}
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="table text-xs">
                <thead>
                  <tr>
                    {preview.headers?.slice(0, 10).map((col, i) => (
                      <th key={i} className="whitespace-nowrap">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.data?.slice(0, 10).map((row, i) => (
                    <tr key={i}>
                      {preview.headers?.slice(0, 10).map((col, j) => (
                        <td key={j} className="max-w-[150px] truncate">{row[col] || '-'}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {preview.data && preview.data.length > 10 && (
              <div className="p-2 bg-gray-50 text-center text-sm text-gray-500">
                Mostrando 10 de {preview.totalRows} linhas
              </div>
            )}
          </div>
        </div>
      )}

      {/* Etapa: Importando */}
      {etapa === 'importando' && (
        <div className="card p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-4 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
          <h2 className="text-lg font-semibold mb-2">Importando dados...</h2>
          <p className="text-gray-500">Aguarde enquanto processamos o arquivo</p>
        </div>
      )}

      {/* Etapa: Resultado */}
      {etapa === 'resultado' && resultado && (
        <div className="space-y-4">
          <div className={cn('card p-6', resultado.erros > 0 ? 'border-warning-300' : 'border-success-300')}>
            <div className="flex items-center gap-4">
              <div className={cn(
                'w-16 h-16 rounded-full flex items-center justify-center',
                resultado.erros > 0 ? 'bg-warning-100' : 'bg-success-100'
              )}>
                {resultado.erros > 0 ? (
                  <AlertTriangle className="w-8 h-8 text-warning-600" />
                ) : (
                  <CheckCircle className="w-8 h-8 text-success-600" />
                )}
              </div>
              <div>
                <h2 className="text-xl font-semibold">
                  {resultado.erros > 0 ? 'Importação concluída com avisos' : 'Importação concluída com sucesso!'}
                </h2>
                <p className="text-gray-500">Arquivo: {resultado.arquivo}</p>
              </div>
            </div>
          </div>

          {/* Estatísticas */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="card p-4 text-center">
              <p className="text-3xl font-bold text-gray-900">{resultado.totalLinhas}</p>
              <p className="text-sm text-gray-500">Total de Linhas</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-3xl font-bold text-success-600">{resultado.importados}</p>
              <p className="text-sm text-gray-500">Novos Registros</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-3xl font-bold text-primary-600">{resultado.atualizados}</p>
              <p className="text-sm text-gray-500">Atualizados</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-3xl font-bold text-danger-600">{resultado.erros}</p>
              <p className="text-sm text-gray-500">Erros</p>
            </div>
          </div>

          {/* Duplicidades */}
          {resultado.duplicidades && resultado.duplicidades.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-warning-500" />
                  Duplicidades Detectadas ({resultado.duplicidades.length})
                </h3>
              </div>
              <div className="card-body max-h-48 overflow-y-auto">
                <ul className="space-y-1 text-sm">
                  {resultado.duplicidades.map((dup, i) => (
                    <li key={i} className="text-warning-700">{dup}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Erros */}
          {resultado.detalhes && resultado.detalhes.length > 0 && (
            <div className="card">
              <div className="card-header">
                <h3 className="font-semibold flex items-center gap-2">
                  <XCircle className="w-5 h-5 text-danger-500" />
                  Erros ({resultado.detalhes.length})
                </h3>
              </div>
              <div className="card-body max-h-48 overflow-y-auto">
                <ul className="space-y-1 text-sm">
                  {resultado.detalhes.map((err, i) => (
                    <li key={i} className="text-danger-700">{err}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="flex justify-center">
            <button onClick={resetar} className="btn-primary">Nova Importação</button>
          </div>
        </div>
      )}
    </div>
  )
}

import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { StatusAtivo, StatusTermo, TipoMovimentacao } from '@/types'

// Merge de classes Tailwind
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Formatação de data
export function formatarData(data: string | null | undefined, formato = 'dd/MM/yyyy'): string {
  if (!data) return '-'
  try {
    return format(parseISO(data), formato, { locale: ptBR })
  } catch {
    return '-'
  }
}

export function formatarDataHora(data: string | null | undefined): string {
  return formatarData(data, 'dd/MM/yyyy HH:mm')
}

export function formatarDataExtenso(data: string | null | undefined): string {
  return formatarData(data, "dd 'de' MMMM 'de' yyyy")
}

export function formatarTempoRelativo(data: string | null | undefined): string {
  if (!data) return '-'
  try {
    return formatDistanceToNow(parseISO(data), { addSuffix: true, locale: ptBR })
  } catch {
    return '-'
  }
}

// Formatação de valores
export function formatarMoeda(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '-'
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(valor)
}

export function formatarNumero(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '-'
  return new Intl.NumberFormat('pt-BR').format(valor)
}

// Formatação de tamanho de arquivo
export function formatarTamanhoArquivo(bytes: number | null | undefined): string {
  if (!bytes) return '-'
  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let unitIndex = 0

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }

  return `${size.toFixed(1)} ${units[unitIndex]}`
}

// Labels de Status
export const statusAtivoLabels: Record<StatusAtivo, string> = {
  em_estoque: 'Em Estoque',
  em_uso: 'Em Uso',
  em_manutencao: 'Em Manutenção',
  baixado: 'Baixado'
}

export const statusAtivoColors: Record<StatusAtivo, string> = {
  em_estoque: 'badge-primary',
  em_uso: 'badge-success',
  em_manutencao: 'badge-warning',
  baixado: 'badge-gray'
}

export const statusTermoLabels: Record<StatusTermo, string> = {
  pendente: 'Pendente',
  assinado: 'Assinado',
  recusado: 'Recusado'
}

export const statusTermoColors: Record<StatusTermo, string> = {
  pendente: 'badge-warning',
  assinado: 'badge-success',
  recusado: 'badge-danger'
}

export const tipoMovimentacaoLabels: Record<TipoMovimentacao, string> = {
  entrega: 'Entrega',
  devolucao: 'Devolução',
  troca: 'Troca',
  manutencao: 'Manutenção',
  retorno_manutencao: 'Retorno de Manutenção',
  baixa: 'Baixa'
}

export const tipoMovimentacaoColors: Record<TipoMovimentacao, string> = {
  entrega: 'bg-success-500',
  devolucao: 'bg-primary-500',
  troca: 'bg-warning-500',
  manutencao: 'bg-orange-500',
  retorno_manutencao: 'bg-teal-500',
  baixa: 'bg-gray-500'
}

// Formatação de CPF
export function formatarCPF(cpf: string | null | undefined): string {
  if (!cpf) return '-'
  const cleaned = cpf.replace(/\D/g, '')
  if (cleaned.length !== 11) return cpf
  return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4')
}

// Validação de CPF
export function validarCPF(cpf: string): boolean {
  const cleaned = cpf.replace(/\D/g, '')
  if (cleaned.length !== 11) return false
  if (/^(\d)\1+$/.test(cleaned)) return false

  let sum = 0
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cleaned[i]) * (10 - i)
  }
  let remainder = (sum * 10) % 11
  if (remainder === 10 || remainder === 11) remainder = 0
  if (remainder !== parseInt(cleaned[9])) return false

  sum = 0
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cleaned[i]) * (11 - i)
  }
  remainder = (sum * 10) % 11
  if (remainder === 10 || remainder === 11) remainder = 0
  if (remainder !== parseInt(cleaned[10])) return false

  return true
}

// Normalização de strings
export function normalizar(valor: string | null | undefined): string {
  if (!valor) return ''
  return valor.trim()
}

export function normalizarMaiusculo(valor: string | null | undefined): string {
  return normalizar(valor).toUpperCase()
}

// Truncar texto
export function truncar(texto: string | null | undefined, tamanho: number): string {
  if (!texto) return ''
  if (texto.length <= tamanho) return texto
  return texto.slice(0, tamanho) + '...'
}

// Gerar iniciais
export function gerarIniciais(nome: string | null | undefined): string {
  if (!nome) return '??'
  const partes = nome.trim().split(' ')
  if (partes.length === 1) return partes[0].substring(0, 2).toUpperCase()
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase()
}

// Cores para gráficos - John Deere
export const CORES_GRAFICOS = [
  '#367C2B', // Verde JD Principal
  '#FFDE00', // Amarelo JD Principal
  '#5A7A3F', // FAIRWAY
  '#C6990B', // HARVEST TIME
  '#9BB36B', // PUTTING GREEN
  '#385312', // DEEP ROUGH
  '#DCC060', // WHEAT FIELD
  '#415813', // PINE
  '#9DB053', // SOYBEAN
  '#FFE76C', // SUNNY SKY
  '#5C4D2A', // BOOT
  '#BDB596', // KHAKI
]

// Debounce
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null

  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}

// Download de arquivo
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

// Copiar para clipboard
export async function copiarParaClipboard(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    return false
  }
}

// Gerar ID único
export function gerarId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}

// Ordenação
export function ordenarPorChave<T>(array: T[], chave: keyof T, ordem: 'asc' | 'desc' = 'asc'): T[] {
  return [...array].sort((a, b) => {
    const valorA = a[chave]
    const valorB = b[chave]

    if (valorA === null || valorA === undefined) return ordem === 'asc' ? 1 : -1
    if (valorB === null || valorB === undefined) return ordem === 'asc' ? -1 : 1

    if (typeof valorA === 'string' && typeof valorB === 'string') {
      return ordem === 'asc'
        ? valorA.localeCompare(valorB, 'pt-BR')
        : valorB.localeCompare(valorA, 'pt-BR')
    }

    if (valorA < valorB) return ordem === 'asc' ? -1 : 1
    if (valorA > valorB) return ordem === 'asc' ? 1 : -1
    return 0
  })
}

// Agrupar por chave
export function agruparPorChave<T>(array: T[], chave: keyof T): Record<string, T[]> {
  return array.reduce((grupos, item) => {
    const valor = String(item[chave] || 'Sem valor')
    if (!grupos[valor]) grupos[valor] = []
    grupos[valor].push(item)
    return grupos
  }, {} as Record<string, T[]>)
}

// Filtrar valores únicos
export function valoresUnicos<T>(array: T[], chave: keyof T): string[] {
  const valores = array
    .map(item => item[chave])
    .filter((valor): valor is NonNullable<T[keyof T]> => valor !== null && valor !== undefined)

  return [...new Set(valores.map(String))].sort()
}

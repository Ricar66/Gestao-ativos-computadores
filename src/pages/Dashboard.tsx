import { useNavigate } from 'react-router-dom'
import {
  Monitor,
  Users,
  Package,
  Wrench,
  FileWarning,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Clock,
  Calendar,
  Building2,
  MapPin,
  X
} from 'lucide-react'
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  Legend,
} from 'recharts'
import { useDashboardStats, useDashboardAlertas, useDashboardGraficos, useMovimentacoesRecentes } from '@/hooks/useApi'
import { StatsCard } from '@/components/ui'
import { PageLoader } from '@/components/ui/LoadingSpinner'
import { TipoMovimentacaoBadge } from '@/components/ui/Badge'
import { formatarData, formatarTempoRelativo, CORES_GRAFICOS, cn } from '@/utils/helpers'
import { useState, useMemo } from 'react'

export default function Dashboard() {
  const navigate = useNavigate()
  const { data: stats, isLoading: loadingStats } = useDashboardStats()
  const { data: alertas } = useDashboardAlertas()
  const { data: graficos, isLoading: loadingGraficos } = useDashboardGraficos()
  const { data: movimentacoesRecentes } = useMovimentacoesRecentes(5)

  // Estados para filtros dos gráficos
  const [filtroFilialAno, setFiltroFilialAno] = useState<string>('')
  const [filtroAnoTabela, setFiltroAnoTabela] = useState<string>('')

  // Filiais disponíveis para filtro
  const filiaisDisponiveis = useMemo(() => {
    if (!graficos?.porAnoFilial) return []
    return [...new Set(graficos.porAnoFilial.map(item => item.filial))].sort()
  }, [graficos?.porAnoFilial])

  // Anos disponíveis para filtro
  const anosDisponiveis = useMemo(() => {
    if (!graficos?.porAnoFilial) return []
    return [...new Set(graficos.porAnoFilial.map(item => item.ano))]
      .filter(ano => ano !== 'Sem Ano' && ano !== 'Não informado')
      .sort((a, b) => parseInt(a) - parseInt(b))
  }, [graficos?.porAnoFilial])

  // Dados filtrados para o gráfico de área
  const dadosGraficoAno = useMemo(() => {
    if (!graficos?.porAno) return []
    let dados = graficos.porAno.filter(item => item.name !== 'Não informado')

    if (filtroFilialAno && graficos.porAnoFilial) {
      // Recalcular baseado na filial selecionada
      const dadosFiltrados = graficos.porAnoFilial
        .filter(item => item.filial === filtroFilialAno && item.ano !== 'Sem Ano')
        .reduce((acc, item) => {
          acc[item.ano] = (acc[item.ano] || 0) + item.quantidade
          return acc
        }, {} as Record<string, number>)

      dados = Object.entries(dadosFiltrados).map(([name, value]) => ({ name, value }))
    }

    return dados.sort((a, b) => parseInt(a.name) - parseInt(b.name))
  }, [graficos?.porAno, graficos?.porAnoFilial, filtroFilialAno])

  // Dados filtrados para a tabela cruzada
  const dadosTabelaCruzada = useMemo(() => {
    if (!graficos?.porAnoFilial) return []
    let dados = graficos.porAnoFilial

    if (filtroAnoTabela) {
      dados = dados.filter(item => item.ano === filtroAnoTabela)
    }

    return dados
  }, [graficos?.porAnoFilial, filtroAnoTabela])

  // Calcular total de ativos sem ano informado
  const ativosSemAno = useMemo(() => {
    if (!graficos?.porAnoFilial) return { total: 0, porFilial: [] as { filial: string; quantidade: number }[] }
    const semAno = graficos.porAnoFilial.filter(item => item.ano === 'Sem Ano')
    return {
      total: semAno.reduce((acc, item) => acc + item.quantidade, 0),
      porFilial: semAno
    }
  }, [graficos?.porAnoFilial])

  if (loadingStats || loadingGraficos) {
    return <PageLoader />
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total de Ativos"
          value={stats?.totalAtivos || 0}
          icon={<Monitor className="w-6 h-6 text-primary-600" />}
          iconBg="bg-primary-100"
          onClick={() => navigate('/ativos')}
        />
        <StatsCard
          title="Em Uso"
          value={stats?.ativosEmUso || 0}
          icon={<Users className="w-6 h-6 text-success-600" />}
          iconBg="bg-success-50"
          description={`${stats?.totalColaboradores || 0} colaboradores`}
        />
        <StatsCard
          title="Em Estoque"
          value={stats?.ativosEmEstoque || 0}
          icon={<Package className="w-6 h-6 text-primary-600" />}
          iconBg="bg-primary-50"
          description="Disponíveis para alocação"
        />
        <StatsCard
          title="Em Manutenção"
          value={stats?.ativosManutencao || 0}
          icon={<Wrench className="w-6 h-6 text-warning-600" />}
          iconBg="bg-warning-50"
        />
      </div>

      {/* Alertas */}
      {alertas && alertas.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-warning-500" />
            <h3 className="font-semibold text-gray-900">Alertas e Pendências</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {alertas.map((alerta, index) => (
              <div
                key={index}
                className={cn(
                  'p-3 rounded-lg flex items-center gap-3',
                  alerta.tipo === 'error' && 'bg-danger-50',
                  alerta.tipo === 'warning' && 'bg-warning-50',
                  alerta.tipo === 'info' && 'bg-primary-50'
                )}
              >
                <div
                  className={cn(
                    'w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg',
                    alerta.tipo === 'error' && 'bg-danger-100 text-danger-700',
                    alerta.tipo === 'warning' && 'bg-warning-100 text-warning-700',
                    alerta.tipo === 'info' && 'bg-primary-100 text-primary-700'
                  )}
                >
                  {alerta.quantidade}
                </div>
                <div>
                  <p className={cn(
                    'text-sm font-medium',
                    alerta.tipo === 'error' && 'text-danger-700',
                    alerta.tipo === 'warning' && 'text-warning-700',
                    alerta.tipo === 'info' && 'text-primary-700'
                  )}>
                    {alerta.mensagem}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Alerta de Ativos sem Ano */}
      {ativosSemAno.total > 0 && (
        <button
          type="button"
          onClick={() => navigate('/ativos?filter=sem_ano')}
          className="w-full card p-4 bg-gradient-to-r from-amber-50 to-orange-50 border-l-4 border-amber-500 hover:shadow-md transition-all group text-left"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Calendar className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-2xl font-bold text-amber-700">{ativosSemAno.total}</span>
                  <span className="text-amber-600 font-medium">ativos sem ano informado</span>
                </div>
                <p className="text-sm text-amber-600/80">
                  Distribuídos em {ativosSemAno.porFilial.length} filial(is) - Clique para revisar
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-amber-500 group-hover:translate-x-1 transition-transform" />
          </div>
        </button>
      )}

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Por Status */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Ativos por Status</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={graficos?.porStatus || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {(graficos?.porStatus || []).map((_, index) => (
                    <Cell key={`cell-${index}`} fill={CORES_GRAFICOS[index % CORES_GRAFICOS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Por Tipo */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Ativos por Tipo</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={graficos?.porTipo || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={100} />
                <Tooltip />
                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Por Marca */}
        <div className="card p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Top 5 Marcas</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={graficos?.porMarca || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Por Filial */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Ativos por Filial</h3>
            <span className="text-sm text-gray-500">{graficos?.porFilial?.length || 0} filiais</span>
          </div>
          <div className="overflow-y-auto max-h-[280px]">
            <ResponsiveContainer
              width="100%"
              height={Math.max(280, (graficos?.porFilial?.length || 0) * 40)}
            >
              <BarChart data={graficos?.porFilial || []} layout="vertical" margin={{ left: 10, right: 30 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                <XAxis type="number" />
                <YAxis
                  dataKey="name"
                    type="category"
                    width={120}
                    tick={{ fontSize: 11 }}
                    tickFormatter={(value) => value.length > 15 ? value.substring(0, 15) + '...' : value}
                  />
                  <Tooltip
                    formatter={(value: number) => [`${value} ativos`, 'Quantidade']}
                    labelFormatter={(label) => label}
                  />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {(graficos?.porFilial || []).map((_, index) => (
                      <Cell key={`cell-${index}`} fill={CORES_GRAFICOS[index % CORES_GRAFICOS.length]} />
                    ))}
                  </Bar>
                </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Gráfico Destaque - Computadores por Ano */}
      <div className="card overflow-hidden">
        <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Computadores por Ano de Fabricação</h3>
                <p className="text-white/80 text-sm">
                  {filtroFilialAno ? `Filial: ${filtroFilialAno}` : 'Todas as filiais'} - {dadosGraficoAno.reduce((acc, item) => acc + item.value, 0)} máquinas
                </p>
              </div>
            </div>
            {/* Filtro por Filial */}
            <div className="flex items-center gap-2">
              <select
                value={filtroFilialAno}
                onChange={(e) => setFiltroFilialAno(e.target.value)}
                className="bg-white/20 text-white border border-white/30 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
                aria-label="Filtrar por filial"
              >
                <option value="" className="text-gray-900">Todas as Filiais</option>
                {filiaisDisponiveis.map(filial => (
                  <option key={filial} value={filial} className="text-gray-900">{filial}</option>
                ))}
              </select>
              {filtroFilialAno && (
                <button
                  type="button"
                  onClick={() => setFiltroFilialAno('')}
                  className="p-1.5 bg-white/20 rounded-lg hover:bg-white/30 transition-colors"
                  title="Limpar filtro"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="p-6 bg-gradient-to-b from-gray-50 to-white">
          {/* Gráfico com scroll horizontal se necessário */}
          <div className="overflow-x-auto">
              <div className="h-80">
                <ResponsiveContainer
                  width={Math.max(800, dadosGraficoAno.length * 80)}
                  height="100%"
                >
                  <AreaChart
                    data={dadosGraficoAno}
                    margin={{ top: 20, right: 30, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="colorAno" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                        <stop offset="50%" stopColor="#8b5cf6" stopOpacity={0.5}/>
                        <stop offset="95%" stopColor="#a855f7" stopOpacity={0.1}/>
                      </linearGradient>
                      <linearGradient id="strokeGradient" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#6366f1" />
                        <stop offset="50%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#a855f7" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#6b7280', fontSize: 12, fontWeight: 500 }}
                      axisLine={{ stroke: '#e5e7eb' }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#6b7280', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'white',
                        border: 'none',
                        borderRadius: '12px',
                        boxShadow: '0 10px 40px -10px rgba(0, 0, 0, 0.2)',
                        padding: '12px 16px'
                      }}
                      labelStyle={{ color: '#1f2937', fontWeight: 600, marginBottom: '4px' }}
                      itemStyle={{ color: '#6366f1' }}
                      formatter={(value: number) => [`${value} máquinas`, 'Quantidade']}
                      labelFormatter={(label) => `Ano ${label}`}
                    />
                    <Legend
                      verticalAlign="top"
                      height={36}
                      formatter={() => 'Quantidade de Máquinas'}
                      wrapperStyle={{ paddingBottom: '20px' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="url(#strokeGradient)"
                      strokeWidth={3}
                      fill="url(#colorAno)"
                      dot={{ fill: '#6366f1', strokeWidth: 2, r: 5, stroke: 'white' }}
                      activeDot={{ r: 8, stroke: '#6366f1', strokeWidth: 2, fill: 'white' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
          </div>

          {/* Sumário de Anos - Todos com scroll */}
          {dadosGraficoAno.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-gray-700">Resumo por Ano ({dadosGraficoAno.length} anos)</span>
              </div>
              <div className="overflow-x-auto pb-2">
                <div className="flex gap-3 min-w-max">
                  {dadosGraficoAno
                    .sort((a, b) => parseInt(b.name) - parseInt(a.name))
                    .map((item, index) => {
                      const colors = [
                        'from-indigo-500 to-indigo-600',
                        'from-purple-500 to-purple-600',
                        'from-pink-500 to-pink-600',
                        'from-violet-500 to-violet-600',
                        'from-fuchsia-500 to-fuchsia-600'
                      ]
                      return (
                        <div
                          key={item.name}
                          className={cn(
                            'rounded-xl p-4 text-white bg-gradient-to-br shadow-lg transform transition-all hover:scale-105 min-w-[100px]',
                            colors[index % colors.length]
                          )}
                        >
                          <p className="text-2xl font-bold">{item.value}</p>
                          <p className="text-white/90 text-sm font-medium">Ano {item.name}</p>
                        </div>
                      )
                    })}
                </div>
              </div>
            </div>
          )}

          {/* Indicador de máquinas sem ano */}
          {graficos?.porAno?.find(item => item.name === 'Não informado') && (
            <div className="mt-4 flex items-center gap-2 text-amber-600 bg-amber-50 rounded-lg px-4 py-2">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm">
                {graficos.porAno.find(item => item.name === 'Não informado')?.value || 0} máquinas sem ano informado
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Gráfico Cruzado - Computadores por Ano e Filial */}
      {graficos?.porAnoFilial && graficos.porAnoFilial.length > 0 && (
        <div className="card overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-500 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Distribuição por Ano e Filial</h3>
                  <p className="text-white/80 text-sm">
                    {filtroAnoTabela ? `Ano: ${filtroAnoTabela}` : 'Todos os anos'} - {dadosTabelaCruzada.reduce((acc, item) => acc + item.quantidade, 0)} máquinas
                  </p>
                </div>
              </div>
              {/* Filtro por Ano */}
              <div className="flex items-center gap-2">
                <select
                  value={filtroAnoTabela}
                  onChange={(e) => setFiltroAnoTabela(e.target.value)}
                  className="bg-white/20 text-white border border-white/30 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-white/50"
                  aria-label="Filtrar por ano"
                >
                  <option value="" className="text-gray-900">Todos os Anos</option>
                  {anosDisponiveis.map(ano => (
                    <option key={ano} value={ano} className="text-gray-900">{ano}</option>
                  ))}
                </select>
                {filtroAnoTabela && (
                  <button
                    type="button"
                    onClick={() => setFiltroAnoTabela('')}
                    className="p-1.5 bg-white/20 rounded-lg hover:bg-white/30 transition-colors"
                    title="Limpar filtro"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="p-6 bg-gradient-to-b from-gray-50 to-white">
            {/* Tabela Cruzada Ano x Filial */}
            {(() => {
              // Processar dados para criar a tabela cruzada (usa dadosTabelaCruzada filtrado)
              const anosRaw = [...new Set(dadosTabelaCruzada.map(item => item.ano))]
              // Separar anos numéricos e "Sem Ano" para ordenação correta
              const anosNumericos = anosRaw.filter(a => a !== 'Sem Ano').sort((a, b) => parseInt(b) - parseInt(a))
              const temSemAno = anosRaw.includes('Sem Ano')
              // Colocar "Sem Ano" no final
              const anos = temSemAno ? [...anosNumericos, 'Sem Ano'] : anosNumericos
              const filiais = [...new Set(dadosTabelaCruzada.map(item => item.filial))]

              // Criar mapa de dados
              const dataMap = new Map<string, number>()
              dadosTabelaCruzada.forEach(item => {
                dataMap.set(`${item.ano}-${item.filial}`, item.quantidade)
              })

              // Calcular totais por filial
              const totaisPorFilial = new Map<string, number>()
              filiais.forEach(filial => {
                let total = 0
                anos.forEach(ano => {
                  total += dataMap.get(`${ano}-${filial}`) || 0
                })
                totaisPorFilial.set(filial, total)
              })

              // Ordenar filiais por total (maior primeiro)
              const filiaisOrdenadas = [...filiais].sort((a, b) => (totaisPorFilial.get(b) || 0) - (totaisPorFilial.get(a) || 0))

              // Calcular totais por ano
              const totaisPorAno = new Map<string, number>()
              anos.forEach(ano => {
                let total = 0
                filiais.forEach(filial => {
                  total += dataMap.get(`${ano}-${filial}`) || 0
                })
                totaisPorAno.set(ano, total)
              })

              // Cores para as células baseadas na quantidade
              const getColorIntensity = (value: number, maxValue: number) => {
                if (value === 0) return 'bg-gray-50'
                const intensity = Math.min((value / maxValue) * 100, 100)
                if (intensity > 75) return 'bg-emerald-500 text-white'
                if (intensity > 50) return 'bg-emerald-400 text-white'
                if (intensity > 25) return 'bg-emerald-300 text-emerald-900'
                return 'bg-emerald-100 text-emerald-800'
              }

              const maxValue = Math.max(...dadosTabelaCruzada.map(item => item.quantidade), 1)

              return (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className="px-3 py-3 text-left font-semibold text-gray-700 bg-gray-100 rounded-tl-lg sticky left-0">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4" />
                            Filial
                          </div>
                        </th>
                        {anos.map(ano => (
                          <th
                            key={ano}
                            className={cn(
                              "px-3 py-3 text-center font-semibold min-w-[80px]",
                              ano === 'Sem Ano'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-gray-100 text-gray-700'
                            )}
                          >
                            {ano}
                          </th>
                        ))}
                        <th className="px-3 py-3 text-center font-bold text-gray-900 bg-gray-200 rounded-tr-lg min-w-[80px]">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filiaisOrdenadas.map((filial, idx) => (
                        <tr key={filial} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                          <td className="px-3 py-2 font-medium text-gray-800 sticky left-0 bg-inherit border-r border-gray-100">
                            <span className="truncate max-w-[150px] block" title={filial}>
                              {filial.length > 20 ? filial.substring(0, 20) + '...' : filial}
                            </span>
                          </td>
                          {anos.map(ano => {
                            const value = dataMap.get(`${ano}-${filial}`) || 0
                            const isSemAno = ano === 'Sem Ano'
                            return (
                              <td key={ano} className={cn("px-3 py-2 text-center", isSemAno && 'bg-amber-50/50')}>
                                <span className={cn(
                                  'inline-flex items-center justify-center min-w-[40px] px-2 py-1 rounded-lg font-medium text-sm transition-all',
                                  isSemAno && value > 0
                                    ? 'bg-amber-500 text-white'
                                    : getColorIntensity(value, maxValue)
                                )}>
                                  {value > 0 ? value : '-'}
                                </span>
                              </td>
                            )
                          })}
                          <td className="px-3 py-2 text-center font-bold text-gray-900 bg-gray-100">
                            {totaisPorFilial.get(filial) || 0}
                          </td>
                        </tr>
                      ))}
                      {/* Linha de totais */}
                      <tr className="border-t-2 border-gray-300">
                        <td className="px-3 py-3 font-bold text-gray-900 sticky left-0 bg-gray-100">
                          Total
                        </td>
                        {anos.map(ano => (
                          <td
                            key={ano}
                            className={cn(
                              "px-3 py-3 text-center font-bold",
                              ano === 'Sem Ano'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-gray-100 text-gray-900'
                            )}
                          >
                            {totaisPorAno.get(ano) || 0}
                          </td>
                        ))}
                        <td className="px-3 py-3 text-center font-bold text-white bg-emerald-600 rounded-br-lg">
                          {dadosTabelaCruzada.reduce((acc, item) => acc + item.quantidade, 0)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )
            })()}

            {/* Legenda */}
            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-gray-600">
              <span className="font-medium">Legenda:</span>
              <div className="flex items-center gap-1">
                <span className="w-6 h-6 rounded bg-gray-50 border border-gray-200"></span>
                <span>0</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-6 h-6 rounded bg-amber-500"></span>
                <span>Sem Ano</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-6 h-6 rounded bg-emerald-100"></span>
                <span>Baixo</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-6 h-6 rounded bg-emerald-300"></span>
                <span>Médio</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-6 h-6 rounded bg-emerald-400"></span>
                <span>Alto</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-6 h-6 rounded bg-emerald-500"></span>
                <span>Muito Alto</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Movimentações Recentes */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-gray-500" />
            <h3 className="font-semibold text-gray-900">Movimentações Recentes</h3>
          </div>
          <button
            onClick={() => navigate('/movimentacoes')}
            className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1"
          >
            Ver todas
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="divide-y divide-gray-100">
          {movimentacoesRecentes && movimentacoesRecentes.length > 0 ? (
            movimentacoesRecentes.map((mov) => (
              <div key={mov.id} className="px-6 py-4 flex items-center gap-4 hover:bg-gray-50">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <TipoMovimentacaoBadge tipo={mov.tipo} />
                    <span className="text-sm font-medium text-gray-900">
                      {mov.ativo_marca} {mov.ativo_modelo}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    {mov.colaborador_destino_nome
                      ? `Para: ${mov.colaborador_destino_nome}`
                      : mov.colaborador_origem_nome
                        ? `De: ${mov.colaborador_origem_nome}`
                        : '-'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">
                    {formatarTempoRelativo(mov.data_movimentacao)}
                  </p>
                  <p className="text-xs text-gray-400">
                    {formatarData(mov.data_movimentacao)}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <div className="px-6 py-8 text-center text-gray-500">
              Nenhuma movimentação recente
            </div>
          )}
        </div>
      </div>

      {/* Cards de Ação Rápida */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card Pendentes de Revisão - Destaque */}
        {(stats?.pendentesRevisao || 0) > 0 && (
          <button
            type="button"
            onClick={() => navigate('/revisao')}
            className="card p-6 text-left hover:shadow-md transition-shadow group bg-gradient-to-br from-amber-50 to-orange-50 border-l-4 border-amber-500"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center group-hover:scale-110 transition-transform">
                <AlertTriangle className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-amber-700">{stats?.pendentesRevisao || 0}</p>
                <p className="text-sm text-amber-600">Pendentes de Revisão</p>
              </div>
            </div>
          </button>
        )}

        <button
          type="button"
          onClick={() => navigate('/termos')}
          className="card p-6 text-left hover:shadow-md transition-shadow group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-warning-50 flex items-center justify-center group-hover:scale-110 transition-transform">
              <FileWarning className="w-6 h-6 text-warning-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats?.termosPendentes || 0}</p>
              <p className="text-sm text-gray-500">Termos Pendentes</p>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/ativos?filter=sem_termo')}
          className="card p-6 text-left hover:shadow-md transition-shadow group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-danger-50 flex items-center justify-center group-hover:scale-110 transition-transform">
              <AlertTriangle className="w-6 h-6 text-danger-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats?.ativosSemTermo || 0}</p>
              <p className="text-sm text-gray-500">Ativos sem Termo</p>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/inventario')}
          className="card p-6 text-left hover:shadow-md transition-shadow group"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary-50 flex items-center justify-center group-hover:scale-110 transition-transform">
              <TrendingUp className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {stats?.ativosSemSerial || 0} / {stats?.ativosSemPatrimonio || 0}
              </p>
              <p className="text-sm text-gray-500">Sem Serial / Sem Patrimônio</p>
            </div>
          </div>
        </button>
      </div>
    </div>
  )
}

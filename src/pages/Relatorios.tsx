import { useState } from "react";
import { FileSpreadsheet, Download } from "lucide-react";
import toast from "react-hot-toast";
import { useExportarExcel, useDashboardGraficos } from "@/hooks/useApi";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { CORES_GRAFICOS } from "@/utils/helpers";

export default function Relatorios() {
  const exportarExcel = useExportarExcel();
  const { data: graficos } = useDashboardGraficos();
  const [exportando, setExportando] = useState<string | null>(null);

  const handleExportar = async (tipo: string) => {
    setExportando(tipo);
    try {
      const path = await exportarExcel.mutateAsync({ tipo });
      toast.success("Arquivo exportado!");
      window.electron.shell.showItemInFolder(path);
    } catch (error) {
      toast.error("Erro ao exportar");
    } finally {
      setExportando(null);
    }
  };

  const relatorios = [
    {
      id: "ativos",
      titulo: "Ativos",
      descricao: "Lista completa de ativos com status e alocação",
      icon: FileSpreadsheet,
    },
    {
      id: "colaboradores",
      titulo: "Colaboradores",
      descricao: "Lista de colaboradores com quantidade de ativos",
      icon: FileSpreadsheet,
    },
    {
      id: "movimentacoes",
      titulo: "Movimentações",
      descricao: "Histórico de todas as movimentações",
      icon: FileSpreadsheet,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Relatórios</h1>
        <p className="text-gray-500 mt-1">
          Exportação de dados e visualizações
        </p>
      </div>

      {/* Cards de Exportação */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {relatorios.map((rel) => (
          <div key={rel.id} className="card p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center">
                <rel.icon className="w-6 h-6 text-primary-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">{rel.titulo}</h3>
                <p className="text-sm text-gray-500 mt-1">{rel.descricao}</p>
              </div>
            </div>
            <button
              onClick={() => handleExportar(rel.id)}
              disabled={exportando === rel.id}
              className="btn-primary w-full mt-4"
            >
              <Download className="w-4 h-4" />
              {exportando === rel.id ? "Exportando..." : "Exportar Excel"}
            </button>
          </div>
        ))}
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="font-semibold mb-4">Ativos por Tipo</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={graficos?.porTipo || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#367C2B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="font-semibold mb-4">Ativos por Status</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={graficos?.porStatus || []}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                >
                  {(graficos?.porStatus || []).map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={CORES_GRAFICOS[index % CORES_GRAFICOS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="font-semibold mb-4">Ativos por Marca</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={graficos?.porMarca || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={100} />
                <Tooltip />
                <Bar dataKey="value" fill="#5A7A3F" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Ativos por Filial</h3>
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
    </div>
  );
}

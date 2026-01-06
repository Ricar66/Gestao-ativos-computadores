import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Ativos from './pages/Ativos'
import AtivoDetalhes from './pages/AtivoDetalhes'
import Colaboradores from './pages/Colaboradores'
import ColaboradorDetalhes from './pages/ColaboradorDetalhes'
import Movimentacoes from './pages/Movimentacoes'
import Termos from './pages/Termos'
import Inventario from './pages/Inventario'
import Relatorios from './pages/Relatorios'
import Importacao from './pages/Importacao'
import Configuracoes from './pages/Configuracoes'
import Estoque from './pages/Estoque'
import RevisaoDuplicidades from './pages/RevisaoDuplicidades'
import Instrucoes from './pages/Instrucoes'
import Emprestimos from './pages/Emprestimos'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="ativos" element={<Ativos />} />
          <Route path="ativos/:id" element={<AtivoDetalhes />} />
          <Route path="colaboradores" element={<Colaboradores />} />
          <Route path="colaboradores/:id" element={<ColaboradorDetalhes />} />
          <Route path="estoque" element={<Estoque />} />
          <Route path="movimentacoes" element={<Movimentacoes />} />
          <Route path="termos" element={<Termos />} />
          <Route path="revisao" element={<RevisaoDuplicidades />} />
          <Route path="inventario" element={<Inventario />} />
          <Route path="relatorios" element={<Relatorios />} />
          <Route path="importacao" element={<Importacao />} />
          <Route path="configuracoes" element={<Configuracoes />} />
          <Route path="instrucoes" element={<Instrucoes />} />
          <Route path="emprestimos" element={<Emprestimos />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

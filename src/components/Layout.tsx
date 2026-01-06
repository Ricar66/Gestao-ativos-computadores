import { useState } from 'react'
import { Outlet, NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Monitor,
  Users,
  FileText,
  ClipboardCheck,
  BarChart3,
  Upload,
  Settings,
  Menu,
  X,
  ChevronRight,
  Database,
  Package,
  AlertTriangle,
  History,
  HelpCircle,
  ArrowRightLeft
} from 'lucide-react'
import { cn } from '@/utils/helpers'

const menuItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/ativos', label: 'Ativos', icon: Monitor },
  { path: '/colaboradores', label: 'Colaboradores', icon: Users },
  { path: '/estoque', label: 'Estoque', icon: Package },
  { path: '/movimentacoes', label: 'Movimentacoes', icon: History },
  { path: '/emprestimos', label: 'Emprestimos', icon: ArrowRightLeft },
  { path: '/termos', label: 'Termos', icon: FileText },
  { path: '/revisao', label: 'Revisao', icon: AlertTriangle, badge: true },
  { path: '/inventario', label: 'Inventario', icon: ClipboardCheck },
  { path: '/relatorios', label: 'Relatorios', icon: BarChart3 },
  { path: '/importacao', label: 'Importacao', icon: Upload },
  { path: '/configuracoes', label: 'Configuracoes', icon: Settings },
  { path: '/instrucoes', label: 'Instruções', icon: HelpCircle }
]

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const location = useLocation()

  const currentPage = menuItems.find(item => location.pathname.startsWith(item.path))

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar Desktop */}
      <aside
        className={cn(
          'hidden lg:flex flex-col bg-white border-r border-gray-200 transition-all duration-300',
          sidebarOpen ? 'w-64' : 'w-20'
        )}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-100">
          {sidebarOpen && (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                <Database className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-gray-900 text-sm">Gestão de Ativos</h1>
                <p className="text-xs text-gray-500">TI Asset Management</p>
              </div>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            title={sidebarOpen ? "Recolher menu" : "Expandir menu"}
            aria-label={sidebarOpen ? "Recolher menu" : "Expandir menu"}
          >
            <ChevronRight
              className={cn(
                'w-5 h-5 text-gray-500 transition-transform',
                sidebarOpen && 'rotate-180'
              )}
            />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  'sidebar-item',
                  isActive && 'active',
                  !sidebarOpen && 'justify-center px-2'
                )
              }
              title={!sidebarOpen ? item.label : undefined}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {sidebarOpen && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100">
          {sidebarOpen ? (
            <div className="text-xs text-gray-500 text-center">
              <p>Versão 1.0.0</p>
              <p className="mt-1">100% Offline</p>
            </div>
          ) : (
            <div className="w-3 h-3 bg-green-500 rounded-full mx-auto" title="Offline" />
          )}
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 w-64 bg-white z-50 transform transition-transform lg:hidden',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
              <Database className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-gray-900">Gestão TI</span>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="p-2 rounded-lg hover:bg-gray-100"
            title="Fechar menu"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <nav className="p-4 space-y-1">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) => cn('sidebar-item', isActive && 'active')}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-lg hover:bg-gray-100 lg:hidden"
              title="Abrir menu"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5 text-gray-600" />
            </button>

            {currentPage && (
              <div className="flex items-center gap-2">
                <currentPage.icon className="w-5 h-5 text-primary-600" />
                <h2 className="text-lg font-semibold text-gray-900">
                  {currentPage.label}
                </h2>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-green-50 rounded-full">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-xs font-medium text-green-700">Offline</span>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

import { ReactNode } from 'react'
import { cn } from '@/utils/helpers'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface StatsCardProps {
  title: string
  value: string | number
  icon: ReactNode
  iconBg?: string
  change?: number
  changeLabel?: string
  description?: string
  onClick?: () => void
}

export default function StatsCard({
  title,
  value,
  icon,
  iconBg = 'bg-primary-100',
  change,
  changeLabel,
  description,
  onClick
}: StatsCardProps) {
  const hasChange = change !== undefined

  return (
    <div
      className={cn(
        'stat-card',
        onClick && 'cursor-pointer hover:shadow-md transition-shadow'
      )}
      onClick={onClick}
    >
      <div className={cn('stat-icon', iconBg)}>
        {icon}
      </div>

      <div className="flex-1 min-w-0">
        <p className="stat-label truncate">{title}</p>
        <p className="stat-value">{value}</p>

        {hasChange && (
          <div className="flex items-center gap-1.5 mt-1">
            {change > 0 ? (
              <TrendingUp className="w-4 h-4 text-success-500" />
            ) : change < 0 ? (
              <TrendingDown className="w-4 h-4 text-danger-500" />
            ) : (
              <Minus className="w-4 h-4 text-gray-400" />
            )}
            <span
              className={cn(
                'text-sm font-medium',
                change > 0 && 'text-success-600',
                change < 0 && 'text-danger-600',
                change === 0 && 'text-gray-500'
              )}
            >
              {change > 0 ? '+' : ''}{change}%
            </span>
            {changeLabel && (
              <span className="text-xs text-gray-500">{changeLabel}</span>
            )}
          </div>
        )}

        {description && (
          <p className="text-xs text-gray-500 mt-1 truncate">{description}</p>
        )}
      </div>
    </div>
  )
}

// Variante compacta
export function StatsCardCompact({
  title,
  value,
  icon,
  color = 'primary'
}: {
  title: string
  value: string | number
  icon: ReactNode
  color?: 'primary' | 'success' | 'warning' | 'danger' | 'gray'
}) {
  const colorClasses = {
    primary: 'bg-primary-50 text-primary-600',
    success: 'bg-success-50 text-success-600',
    warning: 'bg-warning-50 text-warning-600',
    danger: 'bg-danger-50 text-danger-600',
    gray: 'bg-gray-100 text-gray-600'
  }

  return (
    <div className="flex items-center gap-3 p-4 bg-white rounded-xl border border-gray-100">
      <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center', colorClasses[color])}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-sm text-gray-500">{title}</p>
      </div>
    </div>
  )
}

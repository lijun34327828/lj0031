import { useState, useEffect } from 'react'
import {
  ShoppingCart,
  DollarSign,
  AlertTriangle,
  Clock,
  Package,
} from 'lucide-react'
import { adminApi, partsApi, ordersApi } from '@/lib/api'
import LoadingSpinner from '@/components/LoadingSpinner'
import StatusBadge from '@/components/StatusBadge'
import { useUserStore } from '@/store/userStore'
import type { DashboardStats, Part, Order } from '@shared/types'
import { cn } from '@/lib/utils'

function formatDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const weekDays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  return `${year}年${month}月${day}日 ${weekDays[date.getDay()]}`
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${month}-${day} ${hours}:${minutes}`
}

const categoryLabels: Record<string, string> = {
  necklace: '项链',
  bracelet: '手链',
  earring: '耳环',
  ring: '戒指',
  set: '套装',
  accessory: '配件',
  pendant: '吊坠',
  rope: '绳款',
}

const categoryColors = [
  'bg-gradient-to-r from-rose-gold to-rose-gold-dark',
  'bg-gradient-to-r from-warm-gold to-warm-gold-light',
  'bg-gradient-to-r from-blue-500 to-blue-600',
  'bg-gradient-to-r from-green-500 to-green-600',
  'bg-gradient-to-r from-purple-500 to-purple-600',
  'bg-gradient-to-r from-cyan-500 to-cyan-600',
]

interface StatCardProps {
  title: string
  value: number | string
  icon: React.ReactNode
  gradientClass: string
  prefix?: string
  suffix?: string
}

function StatCard({ title, value, icon, gradientClass, prefix = '', suffix = '' }: StatCardProps) {
  return (
    <div className={cn(
      'relative overflow-hidden rounded-xl p-6 text-white',
      gradientClass
    )}>
      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <span className="text-white/80 text-sm font-medium">{title}</span>
          <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
            {icon}
          </div>
        </div>
        <div className="animate-fade-in">
          <span className="text-3xl font-bold font-display">
            {prefix}{typeof value === 'number' ? value.toLocaleString() : value}{suffix}
          </span>
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { user } = useUserStore()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [lowStockParts, setLowStockParts] = useState<Part[]>([])
  const [recentOrders, setRecentOrders] = useState<Order[]>([])
  const [currentDate, setCurrentDate] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setCurrentDate(new Date()), 60000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    setLoading(true)
    try {
      const [statsData, partsData, ordersData] = await Promise.all([
        adminApi.getDashboardStats(),
        partsApi.getLowStockParts(),
        ordersApi.getAllOrders(),
      ])
      setStats(statsData)
      setLowStockParts(partsData)
      setRecentOrders(ordersData.slice(0, 5))
    } catch (error) {
      console.error('获取仪表盘数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  const maxSales = Math.max(...(stats?.salesTrend.map(s => s.amount) || [1]), 1)
  const totalCategorySales = stats?.categorySales.reduce((sum, c) => sum + c.amount, 0) || 1

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold gold-text mb-2">
            欢迎回来，{user?.username || '管理员'}
          </h1>
          <p className="text-ivory/60">{formatDate(currentDate)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="今日订单数"
          value={stats?.todayOrders || 0}
          icon={<ShoppingCart className="w-5 h-5" />}
          gradientClass="bg-gradient-to-br from-blue-500 to-blue-700"
        />
        <StatCard
          title="今日销售额"
          value={stats?.todaySales || 0}
          prefix="¥"
          icon={<DollarSign className="w-5 h-5" />}
          gradientClass="bg-gradient-to-br from-green-500 to-green-700"
        />
        <StatCard
          title="库存预警数"
          value={stats?.lowStockCount || 0}
          icon={<AlertTriangle className="w-5 h-5" />}
          gradientClass={
            (stats?.lowStockCount || 0) > 0
              ? 'bg-gradient-to-br from-red-500 to-red-700'
              : 'bg-gradient-to-br from-orange-500 to-orange-700'
          }
        />
        <StatCard
          title="待处理订单数"
          value={stats?.pendingOrders || 0}
          icon={<Clock className="w-5 h-5" />}
          gradientClass="bg-gradient-to-br from-purple-500 to-purple-700"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-display text-xl font-bold gold-text mb-6 flex items-center gap-2">
            <DollarSign className="w-5 h-5" />
            近7天销售趋势
          </h2>
          <div className="h-64 flex items-end justify-around gap-2 px-4">
            {stats?.salesTrend.map((item, index) => {
              const height = maxSales > 0 ? (item.amount / maxSales) * 100 : 0
              const dateLabel = item.date.slice(5)
              return (
                <div key={index} className="flex flex-col items-center gap-2 flex-1">
                  <div className="text-xs text-ivory/60 font-medium">
                    {item.amount > 0 ? `¥${item.amount.toLocaleString()}` : ''}
                  </div>
                  <div
                    className="w-full max-w-12 rounded-t-lg bg-gradient-to-t from-warm-gold to-warm-gold-light transition-all duration-500 animate-fade-in relative group"
                    style={{ height: `${Math.max(height, 4)}%` }}
                  >
                    <div className="absolute inset-0 bg-white/20 rounded-t-lg opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div className="text-xs text-ivory/50">{dateLabel}</div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="card">
          <h2 className="font-display text-xl font-bold gold-text mb-6 flex items-center gap-2">
            <Package className="w-5 h-5" />
            分类销售占比
          </h2>
          <div className="space-y-4">
            {stats?.categorySales.length === 0 ? (
              <div className="text-center py-8 text-ivory/50">暂无销售数据</div>
            ) : (
              stats?.categorySales.map((item, index) => {
                const percentage = totalCategorySales > 0 ? (item.amount / totalCategorySales) * 100 : 0
                return (
                  <div key={item.category}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-ivory/80 font-medium">
                        {categoryLabels[item.category] || item.category}
                      </span>
                      <span className="text-warm-gold font-semibold">
                        ¥{item.amount.toLocaleString()} ({percentage.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="h-3 rounded-full bg-ink-light overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-700 animate-fade-in',
                          categoryColors[index % categoryColors.length]
                        )}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-display text-xl font-bold gold-text mb-6 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            缺货预警列表
          </h2>
          {lowStockParts.length === 0 ? (
            <div className="text-center py-8 text-ivory/50">
              <AlertTriangle className="w-12 h-12 mx-auto mb-3 text-ivory/30" />
              <p>库存充足，暂无预警</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-warm-gold/20">
                    <th className="text-left py-3 px-4 text-ivory/60 text-sm font-medium">配件名称</th>
                    <th className="text-center py-3 px-4 text-ivory/60 text-sm font-medium">当前库存</th>
                    <th className="text-center py-3 px-4 text-ivory/60 text-sm font-medium">预警阈值</th>
                    <th className="text-center py-3 px-4 text-ivory/60 text-sm font-medium">状态</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockParts.map((part) => {
                    const isOutOfStock = part.stock === 0
                    const isWarning = part.stock > 0 && part.stock <= part.warningThreshold
                    return (
                      <tr key={part.id} className="border-b border-warm-gold/10 hover:bg-warm-gold/5 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={part.image}
                              alt={part.name}
                              className="w-10 h-10 rounded-lg object-cover border border-warm-gold/20"
                            />
                            <span className="text-ivory font-medium">{part.name}</span>
                          </div>
                        </td>
                        <td className={cn(
                          'text-center py-3 px-4 font-semibold',
                          isOutOfStock ? 'text-red-400' : isWarning ? 'text-orange-400' : 'text-green-400'
                        )}>
                          {part.stock}
                        </td>
                        <td className="text-center py-3 px-4 text-ivory/70">{part.warningThreshold}</td>
                        <td className="text-center py-3 px-4">
                          <span className={cn(
                            'px-3 py-1 rounded-full text-xs font-medium border',
                            isOutOfStock
                              ? 'bg-red-500/15 text-red-400 border-red-500/30'
                              : 'bg-orange-500/15 text-orange-400 border-orange-500/30'
                          )}>
                            {isOutOfStock ? '缺货' : '预警'}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="font-display text-xl font-bold gold-text mb-6 flex items-center gap-2">
            <ShoppingCart className="w-5 h-5" />
            最近订单
          </h2>
          {recentOrders.length === 0 ? (
            <div className="text-center py-8 text-ivory/50">
              <ShoppingCart className="w-12 h-12 mx-auto mb-3 text-ivory/30" />
              <p>暂无订单数据</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-warm-gold/20">
                    <th className="text-left py-3 px-4 text-ivory/60 text-sm font-medium">订单号</th>
                    <th className="text-left py-3 px-4 text-ivory/60 text-sm font-medium">用户</th>
                    <th className="text-right py-3 px-4 text-ivory/60 text-sm font-medium">金额</th>
                    <th className="text-center py-3 px-4 text-ivory/60 text-sm font-medium">状态</th>
                    <th className="text-right py-3 px-4 text-ivory/60 text-sm font-medium">时间</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="border-b border-warm-gold/10 hover:bg-warm-gold/5 transition-colors">
                      <td className="py-3 px-4 text-ivory font-mono text-sm">{order.orderNo}</td>
                      <td className="py-3 px-4 text-ivory/80">{order.address?.name || '-'}</td>
                      <td className="py-3 px-4 text-right">
                        <span className="gold-text font-semibold">¥{order.totalAmount.toLocaleString()}</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="py-3 px-4 text-right text-ivory/60 text-sm">
                        {formatTime(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

import { orderRepository } from '../data/OrderRepository'
import { partRepository, type Part } from '../data/PartRepository'
import { productRepository } from '../data/ProductRepository'

export interface DashboardStats {
  todayOrders: number
  todaySales: number
  lowStockCount: number
  pendingOrders: number
  salesTrend: { date: string; amount: number }[]
  categorySales: { category: string; amount: number }[]
}

function startOfToday(): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

function formatDate(date: Date): string {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

const NON_SALES_STATUSES = new Set(['refunded', 'refunding', 'cancelled'])

class AdminService {
  async getDashboardStats(): Promise<DashboardStats> {
    const [orders, parts, products] = await Promise.all([
      orderRepository.findAll(),
      partRepository.findAll(),
      productRepository.findAll(),
    ])

    const todayStart = startOfToday()
    const todayAllOrders = orders.filter((o) => new Date(o.createdAt) >= todayStart)
    const todayOrders = todayAllOrders.filter((o) => !NON_SALES_STATUSES.has(o.status))

    const todaySales = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0)

    const lowStockCount = parts.filter((p) => p.stock <= 10).length

    const pendingOrders = orders.filter(
      (o) => o.status === 'pending_making' || o.status === 'making' || o.status === 'pending_shipment'
    ).length

    const last7Days: { date: string; amount: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const day = new Date(todayStart)
      day.setDate(day.getDate() - i)
      const dayEnd = new Date(day)
      dayEnd.setDate(dayEnd.getDate() + 1)

      const dayAmount = orders
        .filter((o) => {
          const createdAt = new Date(o.createdAt)
          return createdAt >= day && createdAt < dayEnd && !NON_SALES_STATUSES.has(o.status)
        })
        .reduce((sum, o) => sum + o.totalAmount, 0)

      last7Days.push({ date: formatDate(day), amount: dayAmount })
    }

    const categorySalesMap = new Map<string, number>()
    for (const order of orders) {
      if (NON_SALES_STATUSES.has(order.status)) continue
      for (const item of order.items) {
        const product = products.find((p) => p.id === item.productId)
        if (product) {
          const current = categorySalesMap.get(product.category) || 0
          categorySalesMap.set(product.category, current + item.price * item.quantity)
        }
      }
    }

    const categorySales = Array.from(categorySalesMap.entries()).map(([category, amount]) => ({
      category,
      amount,
    }))

    return {
      todayOrders: todayOrders.length,
      todaySales,
      lowStockCount,
      pendingOrders,
      salesTrend: last7Days,
      categorySales,
    }
  }

  async getLowStock(threshold?: number): Promise<Part[]> {
    const parts = await partRepository.findAll()
    const limit = threshold ?? 10
    return parts.filter((p) => p.stock <= limit)
  }
}

export const adminService = new AdminService()

import { orderRepository, type Order, type OrderItem, type OrderStatus } from '../data/OrderRepository'
import { partService } from './PartService'
import { productService } from './ProductService'

export interface LogisticsInfo {
  company: string
  trackingNo: string
  timeline: { time: string; status: string; location?: string }[]
}

export interface AfterSalesInfo {
  reason: string
  description: string
  status: 'pending' | 'processing' | 'resolved' | 'rejected'
  messages: { sender: 'user' | 'admin'; content: string; time: string }[]
  createdAt: string
}

export interface CreateOrderItem {
  type: 'product' | 'custom'
  productId?: string
  customConfig?: {
    accessoryId: string
    pendantId: string
    ropeId: string
  }
  name: string
  image: string
  price: number
  quantity: number
}

export interface CreateOrderParams {
  userId: string
  items: CreateOrderItem[]
  totalAmount: number
  address: {
    name: string
    phone: string
    address: string
  }
}

const CANCELABLE_STATUSES = new Set<OrderStatus>(['pending_making', 'making'])
const REFUNDABLE_STATUSES = new Set<OrderStatus>(['refunding'])
const STOCK_DEDUCTED_STATUSES = new Set<OrderStatus>([
  'pending_making',
  'making',
  'pending_shipment',
  'shipped',
  'delivered',
  'refunding',
])

class OrderService {
  async getOrders(userId?: string, status?: OrderStatus): Promise<Order[]> {
    let orders: Order[]

    if (userId) {
      orders = await orderRepository.findByUser(userId)
    } else {
      orders = await orderRepository.findAll()
    }

    if (status) {
      orders = orders.filter((o) => o.status === status)
    }

    return orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }

  async getOrderById(id: string): Promise<Order | null> {
    return orderRepository.findById(id)
  }

  private async adjustStockForItems(items: OrderItem[], direction: -1 | 1): Promise<void> {
    const errors: string[] = []

    for (const item of items) {
      if (item.type === 'product' && item.productId) {
        const result = await productService.updateStock(item.productId, direction * item.quantity)
        if (!result.success) {
          errors.push(`${item.name}: ${result.message}`)
        }
      } else if (item.type === 'custom' && item.customConfig) {
        const { accessoryId, pendantId, ropeId } = item.customConfig
        const parts = [accessoryId, pendantId, ropeId].filter(Boolean)
        for (const partId of parts) {
          const result = await partService.updateStock(partId, direction * item.quantity)
          if (!result.success) {
            errors.push(`${item.name} (配件${partId}): ${result.message}`)
          }
        }
      }
    }

    if (errors.length > 0) {
      throw new Error(errors.join('; '))
    }
  }

  async createOrder(params: CreateOrderParams): Promise<Order> {
    const items: OrderItem[] = params.items.map((item) => ({
      type: item.type,
      productId: item.productId,
      customConfig: item.customConfig,
      name: item.name,
      image: item.image,
      price: item.price,
      quantity: item.quantity,
    }))

    try {
      await this.adjustStockForItems(items, -1)
    } catch (error) {
      throw new Error(`下单失败：${(error as Error).message}`)
    }

    try {
      return await orderRepository.createOrder({
        userId: params.userId,
        items,
        totalAmount: params.totalAmount,
        address: params.address,
      })
    } catch (error) {
      await this.adjustStockForItems(items, 1).catch(() => {})
      throw error
    }
  }

  async updateStatus(id: string, status: OrderStatus): Promise<Order | null> {
    return orderRepository.updateStatus(id, status)
  }

  async updateLogistics(id: string, logistics: LogisticsInfo): Promise<Order | null> {
    const order = await orderRepository.findById(id)
    if (!order) return null
    return orderRepository.update(id, { logistics })
  }

  async cancelOrder(id: string): Promise<Order | null> {
    const order = await orderRepository.findById(id)
    if (!order) return null

    if (!CANCELABLE_STATUSES.has(order.status)) {
      throw new Error('当前订单状态不允许取消')
    }

    if (STOCK_DEDUCTED_STATUSES.has(order.status)) {
      try {
        await this.adjustStockForItems(order.items, 1)
      } catch (error) {
        throw new Error(`取消订单失败：${(error as Error).message}`)
      }
    }

    return orderRepository.updateStatus(id, 'cancelled')
  }

  async applyRefund(id: string, reason: string, description: string): Promise<Order | null> {
    const order = await orderRepository.findById(id)
    if (!order) return null

    if (order.status !== 'delivered') {
      throw new Error('只有已签收的订单才能申请售后退款')
    }

    const afterSales: AfterSalesInfo = {
      reason,
      description,
      status: 'pending',
      messages: [
        {
          sender: 'user',
          content: description,
          time: new Date().toISOString(),
        },
      ],
      createdAt: new Date().toISOString(),
    }

    return orderRepository.update(id, {
      status: 'refunding',
      afterSales,
    })
  }

  async completeRefund(id: string): Promise<Order | null> {
    const order = await orderRepository.findById(id)
    if (!order) return null

    if (!REFUNDABLE_STATUSES.has(order.status)) {
      throw new Error('当前订单状态不允许完成退款')
    }

    try {
      await this.adjustStockForItems(order.items, 1)
    } catch (error) {
      throw new Error(`退款失败：${(error as Error).message}`)
    }

    const afterSales: AfterSalesInfo = order.afterSales || {
      reason: '',
      description: '',
      status: 'resolved',
      messages: [],
      createdAt: new Date().toISOString(),
    }

    afterSales.status = 'resolved'
    afterSales.messages.push({
      sender: 'admin',
      content: '退款已完成，库存已返还',
      time: new Date().toISOString(),
    })

    return orderRepository.update(id, {
      status: 'refunded',
      afterSales,
    })
  }

  async addAfterSalesMessage(id: string, sender: 'user' | 'admin', content: string): Promise<Order | null> {
    const order = await orderRepository.findById(id)
    if (!order) return null

    const afterSales: AfterSalesInfo = order.afterSales || {
      reason: '',
      description: '',
      status: 'pending',
      messages: [],
      createdAt: new Date().toISOString(),
    }

    afterSales.messages.push({
      sender,
      content,
      time: new Date().toISOString(),
    })

    return orderRepository.update(id, { afterSales })
  }
}

export const orderService = new OrderService()

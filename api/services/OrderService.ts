import { orderRepository, type Order, type OrderItem, type OrderStatus } from '../data/OrderRepository'
import { partRepository } from '../data/PartRepository'
import type { OrderItemPart } from '../data/OrderRepository'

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
  productId: string
  productName: string
  templateId?: string
  quantity: number
  unitPrice: number
  parts: OrderItemPart[]
}

export interface CreateOrderParams {
  userId: string
  items: CreateOrderItem[]
  totalAmount: number
  shippingAddress: {
    name: string
    phone: string
    address: string
    city: string
    province: string
    zipCode?: string
  }
  remark?: string
}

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

  async createOrder(params: CreateOrderParams): Promise<Order> {
    const stockRequirements = new Map<string, { name: string; required: number }>()

    for (const item of params.items) {
      for (const part of item.parts) {
        const existing = stockRequirements.get(part.partId)
        if (existing) {
          existing.required += part.quantity
        } else {
          stockRequirements.set(part.partId, { name: part.partName, required: part.quantity })
        }
      }
    }

    const insufficientStock: string[] = []
    for (const [partId, req] of stockRequirements) {
      const part = await partRepository.findById(partId)
      if (!part || part.stock < req.required) {
        insufficientStock.push(`${req.name}(需要${req.required}，现有${part?.stock ?? 0})`)
      }
    }

    if (insufficientStock.length > 0) {
      throw new Error(`库存不足：${insufficientStock.join('，')}`)
    }

    for (const [partId, req] of stockRequirements) {
      const part = await partRepository.findById(partId)
      if (part) {
        await partRepository.update(partId, { stock: part.stock - req.required })
      }
    }

    return orderRepository.createOrder({
      userId: params.userId,
      items: params.items,
      totalAmount: params.totalAmount,
      shippingAddress: params.shippingAddress,
      remark: params.remark,
    })
  }

  async updateStatus(id: string, status: OrderStatus): Promise<Order | null> {
    return orderRepository.updateStatus(id, status)
  }

  async updateLogistics(id: string, logistics: LogisticsInfo): Promise<Order | null> {
    const order = await orderRepository.findById(id)
    if (!order) return null
    return orderRepository.update(id, { logistics } as any as Parameters<typeof orderRepository.update>[1])
  }

  async applyRefund(id: string, reason: string, description: string): Promise<Order | null> {
    const order = await orderRepository.findById(id)
    if (!order) return null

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
      status: 'cancelled' as OrderStatus,
      afterSales: afterSales as any,
    } as any as Parameters<typeof orderRepository.update>[1])
  }

  async addAfterSalesMessage(id: string, sender: 'user' | 'admin', content: string): Promise<Order | null> {
    const order = await orderRepository.findById(id)
    if (!order) return null

    const anyOrder = order as any
    const afterSales: AfterSalesInfo = anyOrder.afterSales || {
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

    return orderRepository.update(id, { afterSales: afterSales as any } as any as Parameters<typeof orderRepository.update>[1])
  }
}

export const orderService = new OrderService()

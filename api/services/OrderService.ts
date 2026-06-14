import { orderRepository, type Order, type OrderItem, type OrderStatus } from '../data/OrderRepository'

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
    const items: OrderItem[] = params.items.map((item) => ({
      type: item.type,
      productId: item.productId,
      customConfig: item.customConfig,
      name: item.name,
      image: item.image,
      price: item.price,
      quantity: item.quantity,
    }))

    return orderRepository.createOrder({
      userId: params.userId,
      items,
      totalAmount: params.totalAmount,
      address: params.address,
    })
  }

  async updateStatus(id: string, status: OrderStatus): Promise<Order | null> {
    return orderRepository.updateStatus(id, status)
  }

  async updateLogistics(id: string, logistics: LogisticsInfo): Promise<Order | null> {
    const order = await orderRepository.findById(id)
    if (!order) return null
    return orderRepository.update(id, { logistics })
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
      status: 'refunding',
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

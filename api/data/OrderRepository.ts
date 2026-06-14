import { Repository, BaseEntity } from './repository'

export interface OrderItemPart {
  partId: string
  partName: string
  quantity: number
  unitPrice: number
}

export interface OrderItem {
  productId: string
  productName: string
  templateId?: string
  quantity: number
  unitPrice: number
  parts: OrderItemPart[]
}

export type OrderStatus = 'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled'

export interface Order extends BaseEntity {
  orderNo: string
  userId: string
  items: OrderItem[]
  totalAmount: number
  status: OrderStatus
  shippingAddress: {
    name: string
    phone: string
    address: string
    city: string
    province: string
    zipCode?: string
  }
  paidAt?: string
  shippedAt?: string
  deliveredAt?: string
  remark?: string
}

class OrderRepository extends Repository<Order> {
  constructor() {
    super('orders')
  }

  async findByUser(userId: string): Promise<Order[]> {
    const items = await this.findAll()
    return items
      .filter((item) => item.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }

  async findByStatus(status: OrderStatus): Promise<Order[]> {
    const items = await this.findAll()
    return items.filter((item) => item.status === status)
  }

  async findByOrderNo(orderNo: string): Promise<Order | null> {
    const items = await this.findAll()
    return items.find((item) => item.orderNo === orderNo) || null
  }

  async updateStatus(id: string, status: OrderStatus): Promise<Order | null> {
    const now = new Date().toISOString()
    const data: Partial<Order> = { status }
    if (status === 'paid') data.paidAt = now
    if (status === 'shipped') data.shippedAt = now
    if (status === 'delivered') data.deliveredAt = now
    return this.update(id, data)
  }

  protected generateOrderNo(): string {
    const date = new Date()
    const yyyy = date.getFullYear()
    const mm = String(date.getMonth() + 1).padStart(2, '0')
    const dd = String(date.getDate()).padStart(2, '0')
    const random = Math.random().toString(36).slice(2, 8).toUpperCase()
    return `${yyyy}${mm}${dd}${random}`
  }

  async createOrder(data: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'orderNo' | 'status'>): Promise<Order> {
    return this.create({
      ...data,
      orderNo: this.generateOrderNo(),
      status: 'pending',
    })
  }
}

export const orderRepository = new OrderRepository()

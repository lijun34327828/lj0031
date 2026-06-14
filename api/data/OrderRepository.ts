import { Repository, BaseEntity } from './repository'

export interface OrderItemCustomConfig {
  accessoryId: string
  pendantId: string
  ropeId: string
}

export interface OrderItem {
  type: 'product' | 'custom'
  productId?: string
  customConfig?: OrderItemCustomConfig
  name: string
  image: string
  price: number
  quantity: number
}

export type OrderStatus =
  | 'pending_making'
  | 'making'
  | 'pending_shipment'
  | 'shipped'
  | 'delivered'
  | 'refunding'
  | 'refunded'
  | 'cancelled'

export interface Logistics {
  company: string
  trackingNo: string
  timeline: { time: string; status: string; location?: string }[]
}

export interface AfterSales {
  reason: string
  description: string
  status: 'pending' | 'processing' | 'resolved' | 'rejected'
  messages: { sender: 'user' | 'admin'; content: string; time: string }[]
  createdAt: string
}

export interface Order extends BaseEntity {
  orderNo: string
  userId: string
  items: OrderItem[]
  totalAmount: number
  status: OrderStatus
  logistics?: Logistics
  afterSales?: AfterSales
  address: {
    name: string
    phone: string
    address: string
  }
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
    return this.update(id, { status })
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
      status: 'pending_making',
    })
  }
}

export const orderRepository = new OrderRepository()

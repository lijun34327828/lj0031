import { orderRepository } from '../data/OrderRepository'
import { partRepository } from '../data/PartRepository'
import { productRepository } from '../data/ProductRepository'

export type ExportFormat = 'csv' | 'json'

export interface ExportOrdersParams {
  format?: ExportFormat
  startDate?: string
  endDate?: string
}

export interface ExportResult {
  filename: string
  format: ExportFormat
  content: string
}

function escapeCSV(value: any): string {
  if (value === null || value === undefined) return ''
  const str = String(value)
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function objectsToCSV(rows: Record<string, any>[]): string {
  if (rows.length === 0) return ''
  const headers = Object.keys(rows[0])
  const headerLine = headers.map(escapeCSV).join(',')
  const dataLines = rows.map((row) =>
    headers.map((h) => escapeCSV(row[h])).join(',')
  )
  return [headerLine, ...dataLines].join('\n')
}

function formatData(data: any[], format: ExportFormat): string {
  if (format === 'json') {
    return JSON.stringify(data, null, 2)
  }
  return objectsToCSV(data)
}

function getExtension(format: ExportFormat): string {
  return format === 'json' ? 'json' : 'csv'
}

function getDateStamp(): string {
  const now = new Date()
  const yyyy = now.getFullYear()
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  return `${yyyy}${mm}${dd}`
}

function filterByDate<T extends { createdAt: string }>(items: T[], startDate?: string, endDate?: string): T[] {
  return items.filter((item) => {
    const createdAt = new Date(item.createdAt).getTime()
    if (startDate && createdAt < new Date(startDate).getTime()) return false
    if (endDate && createdAt > new Date(endDate).getTime() + 86400000) return false
    return true
  })
}

class ExportService {
  async exportOrders(params: ExportOrdersParams = {}): Promise<ExportResult> {
    const { format = 'csv', startDate, endDate } = params
    let orders = await orderRepository.findAll()
    orders = filterByDate(orders, startDate, endDate)

    const flatOrders = orders.map((order) => ({
      orderId: order.id,
      orderNo: order.orderNo,
      userId: order.userId,
      status: order.status,
      totalAmount: order.totalAmount,
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
      recipient: order.shippingAddress?.name ?? '',
      phone: order.shippingAddress?.phone ?? '',
      address: order.shippingAddress?.address ?? '',
      city: order.shippingAddress?.city ?? '',
      province: order.shippingAddress?.province ?? '',
      remark: order.remark ?? '',
      createdAt: order.createdAt,
      paidAt: order.paidAt ?? '',
      shippedAt: order.shippedAt ?? '',
      deliveredAt: order.deliveredAt ?? '',
    }))

    const content = formatData(flatOrders, format)
    const ext = getExtension(format)
    const stamp = getDateStamp()

    return {
      filename: `orders_${stamp}.${ext}`,
      format,
      content,
    }
  }

  async exportInventory(): Promise<ExportResult> {
    const parts = await partRepository.findAll()
    const format: ExportFormat = 'csv'

    const flatParts = parts.map((part) => ({
      partId: part.id,
      name: part.name,
      category: part.category,
      price: part.price,
      stock: part.stock,
      status: part.stock <= 0 ? '缺货' : part.stock <= 10 ? '库存紧张' : '充足',
      description: part.description ?? '',
      image: part.image ?? '',
      createdAt: part.createdAt,
      updatedAt: part.updatedAt,
    }))

    const content = formatData(flatParts, format)
    const ext = getExtension(format)
    const stamp = getDateStamp()

    return {
      filename: `inventory_${stamp}.${ext}`,
      format,
      content,
    }
  }

  async exportSales(startDate?: string, endDate?: string): Promise<ExportResult> {
    let [orders, products] = await Promise.all([
      orderRepository.findAll(),
      productRepository.findAll(),
    ])
    orders = filterByDate(orders, startDate, endDate)
    const format: ExportFormat = 'csv'

    const validOrders = orders.filter((o) => o.status !== 'cancelled')
    const salesRows: Record<string, any>[] = []

    for (const order of validOrders) {
      for (const item of order.items) {
        const product = products.find((p) => p.id === item.productId)
        salesRows.push({
          orderId: order.id,
          orderNo: order.orderNo,
          orderStatus: order.status,
          productId: item.productId,
          productName: product?.name ?? item.productName,
          category: product?.category ?? '',
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.unitPrice * item.quantity,
          orderDate: order.createdAt,
        })
      }
    }

    const content = formatData(salesRows, format)
    const ext = getExtension(format)
    const stamp = getDateStamp()

    return {
      filename: `sales_${stamp}.${ext}`,
      format,
      content,
    }
  }
}

export const exportService = new ExportService()

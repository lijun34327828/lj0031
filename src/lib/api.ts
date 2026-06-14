import type { User, CartItem, Part, PartCategory, CustomTemplate, Product, Order, OrderStatus, DashboardStats } from '@shared/types'

interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

const BASE_URL = '/api'

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  })
  const json: ApiResponse<T> = await res.json()
  if (!json.success) {
    throw new Error(json.error || '请求失败')
  }
  return json.data as T
}

export const authApi = {
  login: async (username: string): Promise<User> => {
    return request<User>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username }),
    })
  },
  adminLogin: async (username: string): Promise<User> => {
    return request<User>('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username }),
    })
  },
  logout: async (): Promise<void> => {
    await request<void>('/auth/logout', { method: 'POST' })
  },
}

export interface CartAddData {
  userId: string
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

export interface PriceDetails {
  total: number
  breakdown: Array<{
    partId: string
    partName: string
    price: number
  }>
}

export const cartApi = {
  fetchCart: async (userId: string): Promise<{ items: CartItem[] }> => {
    return request<{ items: CartItem[] }>(`/cart?userId=${userId}`)
  },
  addToCart: async (data: CartAddData): Promise<{ items: CartItem[] }> => {
    return request<{ items: CartItem[] }>('/cart', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
  updateQuantity: async (
    userId: string,
    itemId: string,
    quantity: number
  ): Promise<{ items: CartItem[] }> => {
    return request<{ items: CartItem[] }>(`/cart/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify({ userId, quantity }),
    })
  },
  removeItem: async (userId: string, itemId: string): Promise<{ items: CartItem[] }> => {
    return request<{ items: CartItem[] }>(`/cart/${itemId}?userId=${userId}`, {
      method: 'DELETE',
    })
  },
  clearCart: async (userId: string): Promise<{ items: CartItem[] }> => {
    const cart = await cartApi.fetchCart(userId)
    for (const item of cart.items) {
      await cartApi.removeItem(userId, item.id)
    }
    return { items: [] }
  },
}

export interface GetPartsParams {
  category?: string
  keyword?: string
}

export interface CreatePartData {
  name: string
  category: PartCategory
  price: number
  stock: number
  warningThreshold: number
  image: string
  description: string
  color?: string
  material?: string
}

export type UpdatePartData = Partial<CreatePartData>

export const partsApi = {
  getParts: async (params?: GetPartsParams): Promise<Part[]> => {
    const searchParams = new URLSearchParams()
    if (params?.category) searchParams.append('category', params.category)
    if (params?.keyword) searchParams.append('keyword', params.keyword)
    const query = searchParams.toString() ? `?${searchParams.toString()}` : ''
    return request<Part[]>(`/parts${query}`)
  },
  getPartById: async (id: string): Promise<Part> => {
    return request<Part>(`/parts/${id}`)
  },
  createPart: async (data: CreatePartData): Promise<Part> => {
    return request<Part>('/parts', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
  updatePart: async (id: string, data: UpdatePartData): Promise<Part> => {
    return request<Part>(`/parts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },
  deletePart: async (id: string): Promise<void> => {
    return request<void>(`/parts/${id}`, {
      method: 'DELETE',
    })
  },
  updateStock: async (id: string, stock: number): Promise<Part> => {
    return request<Part>(`/parts/${id}/stock`, {
      method: 'PUT',
      body: JSON.stringify({ stock }),
    })
  },
  getLowStockParts: async (threshold?: number): Promise<Part[]> => {
    const query = threshold !== undefined ? `?threshold=${threshold}` : ''
    return request<Part[]>(`/admin/low-stock${query}`)
  },
}

export interface CreateTemplateData {
  name: string
  accessoryId: string
  pendantId: string
  ropeId: string
  totalPrice: number
}

export interface UpdateTemplateData {
  name?: string
  accessoryId?: string
  pendantId?: string
  ropeId?: string
  totalPrice?: number
  isPublished?: boolean
}

function normalizeTemplate(tpl: any): CustomTemplate {
  return {
    ...tpl,
    isPublished: tpl.isPublished ?? tpl.isPublic ?? false,
  } as CustomTemplate
}

export const templatesApi = {
  getTemplates: async (): Promise<CustomTemplate[]> => {
    const templates = await request<any[]>('/templates')
    return templates.map(normalizeTemplate)
  },
  getTemplateById: async (id: string): Promise<CustomTemplate> => {
    const templates = await templatesApi.getTemplates()
    const template = templates.find((t) => t.id === id)
    if (!template) throw new Error('模板不存在')
    return template
  },
  createTemplate: async (data: CreateTemplateData): Promise<CustomTemplate> => {
    const tpl = await request<any>('/templates', {
      method: 'POST',
      body: JSON.stringify(data),
    })
    return normalizeTemplate(tpl)
  },
  updateTemplate: async (id: string, data: UpdateTemplateData): Promise<CustomTemplate> => {
    const tpl = await request<any>(`/templates/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
    return normalizeTemplate(tpl)
  },
  deleteTemplate: async (id: string): Promise<void> => {
    await request<void>(`/templates/${id}`, {
      method: 'DELETE',
    })
  },
  togglePublish: async (id: string): Promise<CustomTemplate> => {
    const tpl = await request<any>(`/templates/${id}/publish`, {
      method: 'PUT',
    })
    return normalizeTemplate(tpl)
  },
}

export const customizeApi = {
  calculatePrice: async (
    accessoryId?: string,
    pendantId?: string,
    ropeId?: string
  ): Promise<PriceDetails> => {
    return request<PriceDetails>('/customize/calculate', {
      method: 'POST',
      body: JSON.stringify({ accessoryId, pendantId, ropeId }),
    })
  },
}

export interface GetProductsParams {
  category?: string
  keyword?: string
  sort?: string
  order?: string
}

export const productsApi = {
  getProducts: async (params?: GetProductsParams): Promise<Product[]> => {
    const searchParams = new URLSearchParams()
    if (params?.category) searchParams.append('category', params.category)
    if (params?.keyword) searchParams.append('keyword', params.keyword)
    if (params?.sort) searchParams.append('sort', params.sort)
    const query = searchParams.toString() ? `?${searchParams.toString()}` : ''
    return request<Product[]>(`/products${query}`)
  },

  getProductById: async (id: string): Promise<Product> => {
    return request<Product>(`/products/${id}`)
  },

  createProduct: async (data: Partial<Product>): Promise<Product> => {
    return request<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  updateProduct: async (id: string, data: Partial<Product>): Promise<Product> => {
    return request<Product>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  },

  deleteProduct: async (id: string): Promise<void> => {
    return request<void>(`/products/${id}`, {
      method: 'DELETE',
    })
  },
}

export interface UpdateOrderStatusData {
  status: OrderStatus
}

export interface AfterSalesMessageData {
  sender: 'user' | 'admin'
  content: string
}

export interface ApplyRefundData {
  reason: string
  description: string
}

export interface CreateOrderAddress {
  name: string
  phone: string
  address: string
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
  address: CreateOrderAddress
}

export interface UpdateLogisticsData {
  company: string
  trackingNo: string
}

export interface AdminGetOrdersParams {
  status?: OrderStatus
  keyword?: string
  startDate?: string
  endDate?: string
}

function normalizeStatus(status: string): OrderStatus {
  const statusMap: Record<string, OrderStatus> = {
    pending: 'pending_making',
    pending_making: 'pending_making',
    making: 'making',
    ready: 'pending_shipment',
    pending_shipment: 'pending_shipment',
    shipped: 'shipped',
    delivered: 'delivered',
    aftersales: 'refunding',
    refunding: 'refunding',
    refunded: 'refunded',
    cancelled: 'cancelled',
  }
  return statusMap[status] || 'pending_making'
}

function normalizeOrder(order: any): Order {
  return {
    ...order,
    status: normalizeStatus(order.status),
    address: order.address || order.shippingAddress,
    items: (order.items || []).map((item: any) => ({
      type: item.type || 'product',
      productId: item.productId,
      customConfig: item.customConfig
        ? item.customConfig
        : item.accessoryId
        ? {
            accessoryId: item.accessoryId,
            pendantId: item.pendantId,
            ropeId: item.ropeId,
          }
        : undefined,
      name: item.name || item.productName,
      image:
        item.image ||
        (item.customConfig
          ? `https://picsum.photos/seed/${item.id || 'custom'}/400/400`
          : `https://picsum.photos/seed/${item.productId || item.id || 'product'}/400/400`),
      price: item.price || item.unitPrice || 0,
      quantity: item.quantity || 1,
    })),
  } as Order
}

export const ordersApi = {
  getOrders: async (userId: string, status?: OrderStatus): Promise<Order[]> => {
    const params = new URLSearchParams()
    params.append('userId', userId)
    if (status) params.append('status', status)
    const raw = await request<any[]>(`/orders?${params.toString()}`)
    return raw.map(normalizeOrder)
  },

  getAllOrders: async (params?: AdminGetOrdersParams): Promise<Order[]> => {
    const query = new URLSearchParams()
    if (params?.status) query.append('status', params.status)
    const raw = await request<any[]>(`/orders?${query.toString()}`)
    let orders = raw.map(normalizeOrder)
    if (params?.keyword) {
      const kw = params.keyword.toLowerCase()
      orders = orders.filter(
        (o) =>
          o.orderNo.toLowerCase().includes(kw) ||
          o.address?.name?.toLowerCase().includes(kw)
      )
    }
    if (params?.startDate) {
      const start = new Date(params.startDate).getTime()
      orders = orders.filter((o) => new Date(o.createdAt).getTime() >= start)
    }
    if (params?.endDate) {
      const end = new Date(params.endDate).getTime() + 86400000
      orders = orders.filter((o) => new Date(o.createdAt).getTime() <= end)
    }
    return orders
  },

  getOrderById: async (id: string): Promise<Order> => {
    const raw = await request<any>(`/orders/${id}`)
    return normalizeOrder(raw)
  },

  createOrder: async (params: CreateOrderParams): Promise<Order> => {
    const raw = await request<any>('/orders', {
      method: 'POST',
      body: JSON.stringify({
        userId: params.userId,
        items: params.items,
        totalAmount: params.totalAmount,
        shippingAddress: {
          name: params.address.name,
          phone: params.address.phone,
          address: params.address.address,
          city: '',
          province: '',
        },
      }),
    })
    return normalizeOrder(raw)
  },

  updateStatus: async (id: string, status: OrderStatus): Promise<Order> => {
    const raw = await request<any>(`/orders/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    })
    return normalizeOrder(raw)
  },

  updateLogistics: async (id: string, data: UpdateLogisticsData): Promise<Order> => {
    const raw = await request<any>(`/orders/${id}/logistics`, {
      method: 'PUT',
      body: JSON.stringify({
        company: data.company,
        trackingNo: data.trackingNo,
        timeline: [
          {
            time: new Date().toISOString(),
            status: '已发货',
            location: '商家已发货',
          },
        ],
      }),
    })
    return normalizeOrder(raw)
  },

  applyRefund: async (id: string, reason: string, description: string): Promise<Order> => {
    const raw = await request<any>(`/orders/${id}/refund`, {
      method: 'POST',
      body: JSON.stringify({ reason, description }),
    })
    return normalizeOrder(raw)
  },

  addAfterSalesMessage: async (
    id: string,
    sender: 'user' | 'admin',
    content: string
  ): Promise<Order> => {
    const raw = await request<any>(`/orders/${id}/aftersales-message`, {
      method: 'POST',
      body: JSON.stringify({ sender, content }),
    })
    return normalizeOrder(raw)
  },

  cancelOrder: async (id: string): Promise<Order> => {
    const raw = await request<any>(`/orders/${id}/cancel`, {
      method: 'POST',
    })
    return normalizeOrder(raw)
  },

  completeRefund: async (id: string): Promise<Order> => {
    const raw = await request<any>(`/orders/${id}/complete-refund`, {
      method: 'POST',
    })
    return normalizeOrder(raw)
  },
}

export const exportApi = {
  exportOrders: async (format: 'csv' | 'json' = 'csv', startDate?: string, endDate?: string): Promise<Blob> => {
    const params = new URLSearchParams()
    params.append('format', format)
    if (startDate) params.append('startDate', startDate)
    if (endDate) params.append('endDate', endDate)
    const res = await fetch(`${BASE_URL}/export/orders?${params.toString()}`)
    if (!res.ok) {
      const json = await res.json().catch(() => ({}))
      throw new Error(json.error || '导出失败')
    }
    return res.blob()
  },

  exportInventory: async (): Promise<Blob> => {
    const res = await fetch(`${BASE_URL}/export/inventory`)
    if (!res.ok) {
      const json = await res.json().catch(() => ({}))
      throw new Error(json.error || '导出失败')
    }
    return res.blob()
  },

  exportSales: async (startDate?: string, endDate?: string): Promise<Blob> => {
    const params = new URLSearchParams()
    if (startDate) params.append('startDate', startDate)
    if (endDate) params.append('endDate', endDate)
    const res = await fetch(`${BASE_URL}/export/sales?${params.toString()}`)
    if (!res.ok) {
      const json = await res.json().catch(() => ({}))
      throw new Error(json.error || '导出失败')
    }
    return res.blob()
  },
}

export const adminApi = {
  getDashboardStats: async (): Promise<DashboardStats> => {
    return request<DashboardStats>('/admin/stats')
  },
}

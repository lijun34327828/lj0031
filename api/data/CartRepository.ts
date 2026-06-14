import { Repository, BaseEntity } from './repository'

export interface CartItemCustomConfig {
  accessoryId: string
  pendantId: string
  ropeId: string
}

export interface CartItem {
  id: string
  type: 'product' | 'custom'
  productId?: string
  customConfig?: CartItemCustomConfig
  name: string
  image: string
  price: number
  quantity: number
  addedAt: string
}

export interface Cart extends BaseEntity {
  userId: string
  items: CartItem[]
}

class CartRepository extends Repository<Cart> {
  constructor() {
    super('carts')
  }

  async findByUser(userId: string): Promise<Cart | null> {
    const items = await this.findAll()
    return items.find((item) => item.userId === userId) || null
  }

  async getOrCreateByUser(userId: string): Promise<Cart> {
    const cart = await this.findByUser(userId)
    if (cart) return cart
    return this.create({ userId, items: [] })
  }

  async addItem(userId: string, item: Omit<CartItem, 'id' | 'addedAt'>): Promise<Cart> {
    const cart = await this.getOrCreateByUser(userId)
    const cartItem: CartItem = {
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      addedAt: new Date().toISOString(),
    }
    cart.items.push(cartItem)
    await this.update(cart.id, { items: cart.items })
    return cart
  }

  async removeItem(userId: string, itemId: string): Promise<Cart | null> {
    const cart = await this.findByUser(userId)
    if (!cart) return null
    cart.items = cart.items.filter((item) => item.id !== itemId)
    await this.update(cart.id, { items: cart.items })
    return cart
  }

  async updateItemQuantity(userId: string, itemId: string, quantity: number): Promise<Cart | null> {
    const cart = await this.findByUser(userId)
    if (!cart) return null
    const item = cart.items.find((i) => i.id === itemId)
    if (item) {
      item.quantity = quantity
      await this.update(cart.id, { items: cart.items })
    }
    return cart
  }

  async clear(userId: string): Promise<Cart | null> {
    const cart = await this.findByUser(userId)
    if (!cart) return null
    await this.update(cart.id, { items: [] })
    return { ...cart, items: [] }
  }
}

export const cartRepository = new CartRepository()

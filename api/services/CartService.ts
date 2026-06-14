import { cartRepository, type Cart, type CartItem } from '../data/CartRepository'

export interface AddCartItemParams {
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

class CartService {
  async getCart(userId: string): Promise<Cart> {
    return cartRepository.getOrCreateByUser(userId)
  }

  async addItem(params: AddCartItemParams): Promise<Cart> {
    const { userId, type, productId, customConfig, name, image, price, quantity } = params

    const itemData: Omit<CartItem, 'id' | 'addedAt'> = {
      type,
      productId: productId || undefined,
      customConfig: customConfig || undefined,
      name,
      image,
      price,
      quantity,
    }

    return cartRepository.addItem(userId, itemData)
  }

  async updateItemQuantity(userId: string, itemId: string, quantity: number): Promise<Cart | null> {
    if (quantity <= 0) {
      return cartRepository.removeItem(userId, itemId)
    }
    return cartRepository.updateItemQuantity(userId, itemId, quantity)
  }

  async removeItem(userId: string, itemId: string): Promise<Cart | null> {
    return cartRepository.removeItem(userId, itemId)
  }

  async clearCart(userId: string): Promise<Cart | null> {
    return cartRepository.clear(userId)
  }
}

export const cartService = new CartService()

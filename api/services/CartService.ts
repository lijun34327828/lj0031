import { cartRepository, type Cart, type CartItem, type CartItemPart } from '../data/CartRepository'
import { productRepository } from '../data/ProductRepository'

export interface AddCartItemParams {
  userId: string
  type: 'product' | 'custom'
  productId?: string
  templateId?: string
  customConfig?: {
    parts: Array<{ partId: string; quantity: number }>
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
    const { userId, productId, templateId, customConfig, price, quantity } = params

    let parts: CartItemPart[] = []
    if (customConfig?.parts) {
      parts = customConfig.parts
    } else if (productId) {
      const product = await productRepository.findById(productId)
      if (product) {
        parts = product.parts.map((p) => ({
          partId: p.partId,
          quantity: p.quantity * quantity,
        }))
      }
    }

    return cartRepository.addItem(userId, {
      productId: productId ?? '',
      templateId,
      quantity,
      unitPrice: price,
      parts,
    })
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

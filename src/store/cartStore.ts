import { create } from 'zustand'
import { cartApi, type CartAddData } from '@/lib/api'
import type { CartItem } from '@shared/types'

interface CartStore {
  items: CartItem[]
  loading: boolean
  cartCount: number
  fetchCart: (userId: string) => Promise<void>
  addToCart: (data: CartAddData) => Promise<void>
  updateQuantity: (userId: string, itemId: string, quantity: number) => Promise<void>
  removeItem: (userId: string, itemId: string) => Promise<void>
  clearCart: (userId: string) => Promise<void>
}

function calculateCartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0)
}

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],
  loading: false,
  cartCount: 0,

  fetchCart: async (userId: string) => {
    set({ loading: true })
    try {
      const result = await cartApi.fetchCart(userId)
      set({
        items: result.items || [],
        cartCount: calculateCartCount(result.items || []),
      })
    } finally {
      set({ loading: false })
    }
  },

  addToCart: async (data: CartAddData) => {
    set({ loading: true })
    try {
      const result = await cartApi.addToCart(data)
      set({
        items: result.items || [],
        cartCount: calculateCartCount(result.items || []),
      })
    } finally {
      set({ loading: false })
    }
  },

  updateQuantity: async (userId: string, itemId: string, quantity: number) => {
    set({ loading: true })
    try {
      const result = await cartApi.updateQuantity(userId, itemId, quantity)
      set({
        items: result.items || [],
        cartCount: calculateCartCount(result.items || []),
      })
    } finally {
      set({ loading: false })
    }
  },

  removeItem: async (userId: string, itemId: string) => {
    set({ loading: true })
    try {
      const result = await cartApi.removeItem(userId, itemId)
      set({
        items: result.items || [],
        cartCount: calculateCartCount(result.items || []),
      })
    } finally {
      set({ loading: false })
    }
  },

  clearCart: async (userId: string) => {
    set({ loading: true })
    try {
      await cartApi.clearCart(userId)
      set({ items: [], cartCount: 0 })
    } finally {
      set({ loading: false })
    }
  },
}))

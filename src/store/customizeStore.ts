import { create } from 'zustand'
import { customizeApi, partsApi, templatesApi, type PriceDetails } from '@/lib/api'
import type { Part, CustomTemplate } from '@shared/types'

interface CustomizeStore {
  accessory: Part | null
  pendant: Part | null
  rope: Part | null
  priceDetails: PriceDetails | null
  totalPrice: number
  selectAccessory: (part: Part) => void
  selectPendant: (part: Part) => void
  selectRope: (part: Part) => void
  calculatePrice: () => Promise<void>
  clearSelection: () => void
  loadFromTemplate: (template: CustomTemplate) => Promise<void>
}

export const useCustomizeStore = create<CustomizeStore>((set, get) => ({
  accessory: null,
  pendant: null,
  rope: null,
  priceDetails: null,
  totalPrice: 0,

  selectAccessory: (part: Part) => {
    set({ accessory: part })
  },

  selectPendant: (part: Part) => {
    set({ pendant: part })
  },

  selectRope: (part: Part) => {
    set({ rope: part })
  },

  calculatePrice: async () => {
    const { accessory, pendant, rope } = get()
    const result = await customizeApi.calculatePrice(
      accessory?.id,
      pendant?.id,
      rope?.id
    )
    set({
      priceDetails: result,
      totalPrice: result.total,
    })
  },

  clearSelection: () => {
    set({
      accessory: null,
      pendant: null,
      rope: null,
      priceDetails: null,
      totalPrice: 0,
    })
  },

  loadFromTemplate: async (template: CustomTemplate) => {
    const [accessory, pendant, rope] = await Promise.all([
      template.accessoryId ? partsApi.getPartById(template.accessoryId) : Promise.resolve(null),
      template.pendantId ? partsApi.getPartById(template.pendantId) : Promise.resolve(null),
      template.ropeId ? partsApi.getPartById(template.ropeId) : Promise.resolve(null),
    ])

    set({
      accessory,
      pendant,
      rope,
      totalPrice: template.totalPrice,
      priceDetails: null,
    })
  },
}))

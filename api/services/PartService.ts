import { partRepository, type Part } from '../data/PartRepository'

export interface GetPartsParams {
  category?: string
  keyword?: string
}

export interface UpdateStockResult {
  success: boolean
  message: string
  part?: Part
}

class PartService {
  async getParts(params: GetPartsParams = {}): Promise<Part[]> {
    const { category, keyword } = params
    let parts = await partRepository.findAll()

    if (category) {
      parts = parts.filter((p) => p.category === category)
    }

    if (keyword) {
      const kw = keyword.toLowerCase()
      parts = parts.filter(
        (p) =>
          p.name.toLowerCase().includes(kw) ||
          p.description?.toLowerCase().includes(kw) ||
          p.category.toLowerCase().includes(kw)
      )
    }

    return parts
  }

  async getPartById(id: string): Promise<Part | null> {
    return partRepository.findById(id)
  }

  async createPart(data: Omit<Part, 'id' | 'createdAt' | 'updatedAt'>): Promise<Part> {
    return partRepository.create(data)
  }

  async updatePart(id: string, data: Partial<Omit<Part, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Part | null> {
    return partRepository.update(id, data)
  }

  async deletePart(id: string): Promise<boolean> {
    return partRepository.delete(id)
  }

  async updateStock(id: string, quantity: number): Promise<UpdateStockResult> {
    const part = await partRepository.findById(id)
    if (!part) {
      return { success: false, message: '配件不存在' }
    }
    const newStock = part.stock + quantity
    if (newStock < 0) {
      return { success: false, message: '库存不足' }
    }
    const updatedPart = await partRepository.update(id, { stock: newStock })
    return { success: true, message: '库存调整成功', part: updatedPart || undefined }
  }

  async getLowStock(threshold?: number): Promise<Part[]> {
    const parts = await partRepository.findAll()
    return parts.filter((p) => {
      const limit = threshold ?? 10
      return p.stock <= limit
    })
  }
}

export const partService = new PartService()

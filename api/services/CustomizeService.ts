import { partService } from './PartService'

export interface CalculatePriceParams {
  accessoryId?: string
  pendantId?: string
  ropeId?: string
}

export interface CalculatePriceResult {
  total: number
  breakdown: Array<{
    partId: string
    partName: string
    price: number
  }>
}

class CustomizeService {
  async calculatePrice(params: CalculatePriceParams): Promise<CalculatePriceResult> {
    const { accessoryId, pendantId, ropeId } = params
    const partIds = [accessoryId, pendantId, ropeId].filter(Boolean) as string[]
    const breakdown: CalculatePriceResult['breakdown'] = []
    let total = 0

    for (const partId of partIds) {
      const part = await partService.getPartById(partId)
      if (part) {
        breakdown.push({
          partId: part.id,
          partName: part.name,
          price: part.price,
        })
        total += part.price
      }
    }

    return { total, breakdown }
  }
}

export const customizeService = new CustomizeService()

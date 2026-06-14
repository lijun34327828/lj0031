import { Repository, BaseEntity } from './repository'

export interface TemplatePart {
  partId: string
  quantity: number
}

export interface Template extends BaseEntity {
  name: string
  description?: string
  productId: string
  userId?: string
  parts: TemplatePart[]
  thumbnail?: string
  isPublic: boolean
}

class TemplateRepository extends Repository<Template> {
  constructor() {
    super('templates')
  }

  async findByProduct(productId: string): Promise<Template[]> {
    const items = await this.findAll()
    return items.filter((item) => item.productId === productId && item.isPublic)
  }

  async findByUser(userId: string): Promise<Template[]> {
    const items = await this.findAll()
    return items.filter((item) => item.userId === userId)
  }

  async findPublic(): Promise<Template[]> {
    const items = await this.findAll()
    return items.filter((item) => item.isPublic)
  }
}

export const templateRepository = new TemplateRepository()

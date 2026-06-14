import { Repository, BaseEntity } from './repository'

export interface ProductPart {
  partId: string
  quantity: number
}

export interface Product extends BaseEntity {
  name: string
  description?: string
  category: string
  basePrice: number
  image?: string
  parts: ProductPart[]
  isCustomizable: boolean
  tags?: string[]
}

class ProductRepository extends Repository<Product> {
  constructor() {
    super('products')
  }

  async findByCategory(category: string): Promise<Product[]> {
    const items = await this.findAll()
    return items.filter((item) => item.category === category)
  }

  async findCustomizable(): Promise<Product[]> {
    const items = await this.findAll()
    return items.filter((item) => item.isCustomizable)
  }

  async search(keyword: string): Promise<Product[]> {
    const items = await this.findAll()
    const kw = keyword.toLowerCase()
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(kw) ||
        item.description?.toLowerCase().includes(kw) ||
        item.category.toLowerCase().includes(kw) ||
        item.tags?.some((tag) => tag.toLowerCase().includes(kw))
    )
  }
}

export const productRepository = new ProductRepository()

import { Repository, BaseEntity } from './repository'

export interface ProductSpec {
  name: string
  value: string
}

export interface Product extends BaseEntity {
  name: string
  category: string
  price: number
  stock: number
  images: string[]
  description: string
  specs: ProductSpec[]
  sales: number
  isHot: boolean
}

class ProductRepository extends Repository<Product> {
  constructor() {
    super('products')
  }

  async findByCategory(category: string): Promise<Product[]> {
    const items = await this.findAll()
    return items.filter((item) => item.category === category)
  }

  async search(keyword: string): Promise<Product[]> {
    const items = await this.findAll()
    const kw = keyword.toLowerCase()
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(kw) ||
        item.description?.toLowerCase().includes(kw) ||
        item.category.toLowerCase().includes(kw)
    )
  }
}

export const productRepository = new ProductRepository()

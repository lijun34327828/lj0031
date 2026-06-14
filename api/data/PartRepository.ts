import { Repository, BaseEntity } from './repository'

export interface Part extends BaseEntity {
  name: string
  description?: string
  category: string
  price: number
  image?: string
  stock: number
  specs?: Record<string, string>
}

class PartRepository extends Repository<Part> {
  constructor() {
    super('parts')
  }

  async findByCategory(category: string): Promise<Part[]> {
    const items = await this.findAll()
    return items.filter((item) => item.category === category)
  }

  async search(keyword: string): Promise<Part[]> {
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

export const partRepository = new PartRepository()

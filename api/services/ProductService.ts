import { productRepository, type Product } from '../data/ProductRepository'

export type ProductSortField = 'createdAt' | 'price' | 'name' | 'sales'
export type ProductSortOrder = 'asc' | 'desc'

export interface GetProductsParams {
  category?: string
  keyword?: string
  sort?: ProductSortField
  order?: ProductSortOrder
}

class ProductService {
  async getProducts(params: GetProductsParams = {}): Promise<Product[]> {
    const { category, keyword, sort = 'createdAt', order = 'desc' } = params
    let products = await productRepository.findAll()

    if (category) {
      products = products.filter((p) => p.category === category)
    }

    if (keyword) {
      const kw = keyword.toLowerCase()
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(kw) ||
          p.description?.toLowerCase().includes(kw) ||
          p.category.toLowerCase().includes(kw)
      )
    }

    products.sort((a, b) => {
      let comparison = 0
      switch (sort) {
        case 'name':
          comparison = a.name.localeCompare(b.name)
          break
        case 'price':
          comparison = a.price - b.price
          break
        case 'sales':
          comparison = a.sales - b.sales
          break
        case 'createdAt':
        default:
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          break
      }
      return order === 'asc' ? comparison : -comparison
    })

    return products
  }

  async getProductById(id: string): Promise<Product | null> {
    return productRepository.findById(id)
  }

  async createProduct(data: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
    return productRepository.create(data)
  }

  async updateProduct(id: string, data: Partial<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Product | null> {
    return productRepository.update(id, data)
  }

  async deleteProduct(id: string): Promise<boolean> {
    return productRepository.delete(id)
  }
}

export const productService = new ProductService()

import { Router, type Request, type Response } from 'express'
import { productService } from '../services/ProductService.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { category, keyword, sort } = req.query
    const products = await productService.getProducts({
      category: category as string,
      keyword: keyword as string,
      sort: sort as 'createdAt' | 'price' | 'name' | 'sales',
    })
    res.json({ success: true, data: products })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await productService.getProductById(req.params.id)
    if (!product) {
      res.status(404).json({ success: false, error: '商品不存在' })
      return
    }
    res.json({ success: true, data: product })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await productService.createProduct(req.body)
    res.json({ success: true, data: product })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await productService.updateProduct(req.params.id, req.body)
    if (!product) {
      res.status(404).json({ success: false, error: '商品不存在' })
      return
    }
    res.json({ success: true, data: product })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const deleted = await productService.deleteProduct(req.params.id)
    if (!deleted) {
      res.status(404).json({ success: false, error: '商品不存在' })
      return
    }
    res.json({ success: true, data: null })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:id/stock', async (req: Request, res: Response): Promise<void> => {
  try {
    const { stock } = req.body
    const result = await productService.updateStock(req.params.id, stock)
    if (!result.success) {
      res.status(400).json({ success: false, error: result.message })
      return
    }
    res.json({ success: true, data: result.product })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router

import { Router, type Request, type Response } from 'express'
import { cartService } from '../services/CartService.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.query
    if (!userId) {
      res.status(400).json({ success: false, error: '缺少 userId 参数' })
      return
    }
    const cart = await cartService.getCart(userId as string)
    res.json({ success: true, data: cart })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const cart = await cartService.addItem(req.body)
    res.json({ success: true, data: cart })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:itemId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, quantity } = req.body
    if (!userId) {
      res.status(400).json({ success: false, error: '缺少 userId 参数' })
      return
    }
    const cart = await cartService.updateItemQuantity(userId, req.params.itemId, quantity)
    if (!cart) {
      res.status(404).json({ success: false, error: '购物车或商品不存在' })
      return
    }
    res.json({ success: true, data: cart })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.delete('/:itemId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId } = req.query
    if (!userId) {
      res.status(400).json({ success: false, error: '缺少 userId 参数' })
      return
    }
    const cart = await cartService.removeItem(userId as string, req.params.itemId)
    if (!cart) {
      res.status(404).json({ success: false, error: '购物车或商品不存在' })
      return
    }
    res.json({ success: true, data: cart })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router

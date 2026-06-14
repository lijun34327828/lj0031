import { Router, type Request, type Response } from 'express'
import { orderService } from '../services/OrderService.js'
import type { OrderStatus } from '../data/OrderRepository.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, status } = req.query
    const orders = await orderService.getOrders(
      userId as string,
      status as OrderStatus
    )
    res.json({ success: true, data: orders })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const order = await orderService.getOrderById(req.params.id)
    if (!order) {
      res.status(404).json({ success: false, error: '订单不存在' })
      return
    }
    res.json({ success: true, data: order })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const order = await orderService.createOrder(req.body)
    res.json({ success: true, data: order })
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:id/status', async (req: Request, res: Response): Promise<void> => {
  try {
    const { status } = req.body
    const order = await orderService.updateStatus(req.params.id, status)
    if (!order) {
      res.status(404).json({ success: false, error: '订单不存在' })
      return
    }
    res.json({ success: true, data: order })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:id/logistics', async (req: Request, res: Response): Promise<void> => {
  try {
    const order = await orderService.updateLogistics(req.params.id, req.body)
    if (!order) {
      res.status(404).json({ success: false, error: '订单不存在' })
      return
    }
    res.json({ success: true, data: order })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/:id/refund', async (req: Request, res: Response): Promise<void> => {
  try {
    const { reason, description } = req.body
    const result = await orderService.applyRefund(req.params.id, reason, description)
    if (!result) {
      res.status(404).json({ success: false, error: '订单不存在' })
      return
    }
    res.json({ success: true, data: result })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/:id/aftersales-message', async (req: Request, res: Response): Promise<void> => {
  try {
    const { sender, content } = req.body
    const order = await orderService.addAfterSalesMessage(req.params.id, sender, content)
    if (!order) {
      res.status(404).json({ success: false, error: '订单不存在' })
      return
    }
    res.json({ success: true, data: order })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/:id/cancel', async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await orderService.cancelOrder(req.params.id)
    if (!result) {
      res.status(404).json({ success: false, error: '订单不存在' })
      return
    }
    res.json({ success: true, data: result })
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message })
  }
})

router.post('/:id/complete-refund', async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await orderService.completeRefund(req.params.id)
    if (!result) {
      res.status(404).json({ success: false, error: '订单不存在' })
      return
    }
    res.json({ success: true, data: result })
  } catch (error) {
    res.status(400).json({ success: false, error: (error as Error).message })
  }
})

export default router

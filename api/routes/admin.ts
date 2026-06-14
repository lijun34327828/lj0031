import { Router, type Request, type Response } from 'express'
import { adminService } from '../services/AdminService.js'

const router = Router()

router.get('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const stats = await adminService.getDashboardStats()
    res.json({ success: true, data: stats })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/low-stock', async (req: Request, res: Response): Promise<void> => {
  try {
    const { threshold } = req.query
    const parts = await adminService.getLowStock(
      threshold ? Number(threshold) : undefined
    )
    res.json({ success: true, data: parts })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router

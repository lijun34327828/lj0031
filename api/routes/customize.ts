import { Router, type Request, type Response } from 'express'
import { customizeService } from '../services/CustomizeService.js'

const router = Router()

router.post('/calculate', async (req: Request, res: Response): Promise<void> => {
  try {
    const { accessoryId, pendantId, ropeId } = req.body
    const result = await customizeService.calculatePrice({ accessoryId, pendantId, ropeId })
    res.json({ success: true, data: result })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router

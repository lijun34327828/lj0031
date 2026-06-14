import { Router, type Request, type Response } from 'express'
import { partService } from '../services/PartService.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { category, keyword } = req.query
    const parts = await partService.getParts({
      category: category as string,
      keyword: keyword as string,
    })
    res.json({ success: true, data: parts })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const part = await partService.getPartById(req.params.id)
    if (!part) {
      res.status(404).json({ success: false, error: '配件不存在' })
      return
    }
    res.json({ success: true, data: part })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const part = await partService.createPart(req.body)
    res.json({ success: true, data: part })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const part = await partService.updatePart(req.params.id, req.body)
    if (!part) {
      res.status(404).json({ success: false, error: '配件不存在' })
      return
    }
    res.json({ success: true, data: part })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const deleted = await partService.deletePart(req.params.id)
    if (!deleted) {
      res.status(404).json({ success: false, error: '配件不存在' })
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
    const result = await partService.updateStock(req.params.id, stock)
    if (!result.success) {
      res.status(400).json({ success: false, error: result.message })
      return
    }
    res.json({ success: true, data: result.part })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router

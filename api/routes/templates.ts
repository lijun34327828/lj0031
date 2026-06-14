import { Router, type Request, type Response } from 'express'
import { templateService } from '../services/TemplateService.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const templates = await templateService.getTemplates()
    res.json({ success: true, data: templates })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const template = await templateService.createTemplate(req.body)
    res.json({ success: true, data: template })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const template = await templateService.updateTemplate(req.params.id, req.body)
    if (!template) {
      res.status(404).json({ success: false, error: '模板不存在' })
      return
    }
    res.json({ success: true, data: template })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const deleted = await templateService.deleteTemplate(req.params.id)
    if (!deleted) {
      res.status(404).json({ success: false, error: '模板不存在' })
      return
    }
    res.json({ success: true, data: null })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.put('/:id/publish', async (req: Request, res: Response): Promise<void> => {
  try {
    const template = await templateService.togglePublish(req.params.id)
    if (!template) {
      res.status(404).json({ success: false, error: '模板不存在' })
      return
    }
    res.json({ success: true, data: template })
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router

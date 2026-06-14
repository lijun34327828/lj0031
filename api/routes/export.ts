import { Router, type Request, type Response } from 'express'
import { exportService, type ExportFormat } from '../services/ExportService.js'

const router = Router()

router.get('/orders', async (req: Request, res: Response): Promise<void> => {
  try {
    const { format, startDate, endDate } = req.query
    const result = await exportService.exportOrders({
      format: format as ExportFormat,
      startDate: startDate as string,
      endDate: endDate as string,
    })
    res.setHeader('Content-Type', result.format === 'csv' ? 'text/csv; charset=utf-8' : 'application/json; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`)
    res.send(result.content)
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/inventory', async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await exportService.exportInventory()
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`)
    res.send(result.content)
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

router.get('/sales', async (req: Request, res: Response): Promise<void> => {
  try {
    const { startDate, endDate } = req.query
    const result = await exportService.exportSales(
      startDate as string,
      endDate as string
    )
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`)
    res.send(result.content)
  } catch (error) {
    res.status(500).json({ success: false, error: (error as Error).message })
  }
})

export default router

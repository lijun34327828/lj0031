import { Router, type Request, type Response } from 'express'
import { userRepository } from '../data/UserRepository.js'

const router = Router()

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username } = req.body
    if (!username) {
      res.status(400).json({ success: false, error: '请输入用户名' })
      return
    }

    const users = await userRepository.findAll()
    const user = users.find(
      (u: any) => u.username === username && u.role === 'user'
    )

    if (!user) {
      res.status(401).json({ success: false, error: '用户不存在' })
      return
    }

    const { password, ...userWithoutPassword } = user as any
    res.status(200).json({ success: true, data: userWithoutPassword })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/admin/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username } = req.body
    if (!username) {
      res.status(400).json({ success: false, error: '请输入用户名' })
      return
    }

    const users = await userRepository.findAll()
    const user = users.find(
      (u: any) => u.username === username && u.role === 'admin'
    )

    if (!user) {
      res.status(401).json({ success: false, error: '管理员不存在' })
      return
    }

    const { password, ...userWithoutPassword } = user as any
    res.status(200).json({ success: true, data: userWithoutPassword })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/logout', async (_req: Request, res: Response): Promise<void> => {
  try {
    res.status(200).json({ success: true, data: { message: '登出成功' } })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router

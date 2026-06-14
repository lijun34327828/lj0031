import { userRepository, type User, type UserRole } from '../data/UserRepository'

export interface LoginResult {
  success: boolean
  message: string
  user?: User
}

class AuthService {
  async login(username: string): Promise<LoginResult> {
    const user = await userRepository.findByUsername(username)
    if (!user) {
      return { success: false, message: '用户不存在' }
    }
    if (user.role !== 'user') {
      return { success: false, message: '该账号非用户账号' }
    }
    return { success: true, message: '登录成功', user }
  }

  async adminLogin(username: string): Promise<LoginResult> {
    const user = await userRepository.findByUsername(username)
    if (!user) {
      return { success: false, message: '管理员不存在' }
    }
    if (user.role !== 'admin') {
      return { success: false, message: '该账号非管理员账号' }
    }
    return { success: true, message: '管理员登录成功', user }
  }
}

export const authService = new AuthService()

import { userRepository, type User } from '../data/UserRepository'

export interface LoginResult {
  success: boolean
  message: string
  user?: Omit<User, 'password'>
}

class AuthService {
  async login(username: string, password: string): Promise<LoginResult> {
    const user = await userRepository.findByUsername(username)
    if (!user) {
      return { success: false, message: '用户不存在' }
    }
    if (user.password !== password) {
      return { success: false, message: '密码错误' }
    }
    if (user.role !== 'customer') {
      return { success: false, message: '该账号非用户账号' }
    }
    const { password: _, ...userWithoutPassword } = user
    return { success: true, message: '登录成功', user: userWithoutPassword }
  }

  async adminLogin(username: string, password: string): Promise<LoginResult> {
    const user = await userRepository.findByUsername(username)
    if (!user) {
      return { success: false, message: '管理员不存在' }
    }
    if (user.password !== password) {
      return { success: false, message: '密码错误' }
    }
    if (user.role !== 'admin') {
      return { success: false, message: '该账号非管理员账号' }
    }
    const { password: _, ...userWithoutPassword } = user
    return { success: true, message: '管理员登录成功', user: userWithoutPassword }
  }
}

export const authService = new AuthService()

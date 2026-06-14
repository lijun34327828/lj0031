import { Repository, BaseEntity } from './repository'

export type UserRole = 'user' | 'admin'

export interface User extends BaseEntity {
  username: string
  role: UserRole
}

class UserRepository extends Repository<User> {
  constructor() {
    super('users')
  }

  async findByUsername(username: string): Promise<User | null> {
    const items = await this.findAll()
    return items.find((item) => item.username === username) || null
  }
}

export const userRepository = new UserRepository()

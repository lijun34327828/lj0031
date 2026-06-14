import { Repository, BaseEntity } from './repository'

export type UserRole = 'customer' | 'admin'

export interface UserAddress {
  id: string
  name: string
  phone: string
  address: string
  city: string
  province: string
  zipCode?: string
  isDefault: boolean
}

export interface User extends BaseEntity {
  username: string
  email: string
  password: string
  phone?: string
  avatar?: string
  role: UserRole
  addresses: UserAddress[]
}

class UserRepository extends Repository<User> {
  constructor() {
    super('users')
  }

  async findByEmail(email: string): Promise<User | null> {
    const items = await this.findAll()
    return items.find((item) => item.email === email) || null
  }

  async findByUsername(username: string): Promise<User | null> {
    const items = await this.findAll()
    return items.find((item) => item.username === username) || null
  }

  async findByEmailOrUsername(identifier: string): Promise<User | null> {
    const items = await this.findAll()
    return (
      items.find((item) => item.email === identifier || item.username === identifier) || null
    )
  }

  async addAddress(userId: string, address: Omit<UserAddress, 'id'>): Promise<User | null> {
    const user = await this.findById(userId)
    if (!user) return null
    if (address.isDefault) {
      user.addresses = user.addresses.map((a) => ({ ...a, isDefault: false }))
    }
    const newAddress: UserAddress = {
      ...address,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    }
    user.addresses.push(newAddress)
    await this.update(userId, { addresses: user.addresses })
    return user
  }

  async updateAddress(userId: string, addressId: string, address: Partial<Omit<UserAddress, 'id'>>): Promise<User | null> {
    const user = await this.findById(userId)
    if (!user) return null
    const idx = user.addresses.findIndex((a) => a.id === addressId)
    if (idx === -1) return null
    if (address.isDefault) {
      user.addresses = user.addresses.map((a) => ({ ...a, isDefault: false }))
    }
    user.addresses[idx] = { ...user.addresses[idx], ...address }
    await this.update(userId, { addresses: user.addresses })
    return user
  }

  async removeAddress(userId: string, addressId: string): Promise<User | null> {
    const user = await this.findById(userId)
    if (!user) return null
    user.addresses = user.addresses.filter((a) => a.id !== addressId)
    await this.update(userId, { addresses: user.addresses })
    return user
  }

  async setDefaultAddress(userId: string, addressId: string): Promise<User | null> {
    const user = await this.findById(userId)
    if (!user) return null
    user.addresses = user.addresses.map((a) => ({
      ...a,
      isDefault: a.id === addressId,
    }))
    await this.update(userId, { addresses: user.addresses })
    return user
  }
}

export const userRepository = new UserRepository()

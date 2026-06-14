import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export interface BaseEntity {
  id: string
  createdAt: string
  updatedAt: string
}

export class Repository<T extends BaseEntity> {
  protected readonly filePath: string

  constructor(filename: string) {
    this.filePath = path.resolve(__dirname, '..', '..', 'data', `${filename}.json`)
  }

  protected async readJSON(): Promise<T[]> {
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8')
      return JSON.parse(raw) as T[]
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
        await fs.mkdir(path.dirname(this.filePath), { recursive: true })
        await fs.writeFile(this.filePath, '[]', 'utf-8')
        return []
      }
      throw err
    }
  }

  protected async writeJSON(data: T[]): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true })
    await fs.writeFile(this.filePath, JSON.stringify(data, null, 2), 'utf-8')
  }

  protected generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  }

  async findAll(): Promise<T[]> {
    return this.readJSON()
  }

  async findById(id: string): Promise<T | null> {
    const items = await this.readJSON()
    return items.find((item) => item.id === id) || null
  }

  async create(data: Omit<T, 'id' | 'createdAt' | 'updatedAt'>): Promise<T> {
    const items = await this.readJSON()
    const now = new Date().toISOString()
    const entity = {
      ...(data as object),
      id: this.generateId(),
      createdAt: now,
      updatedAt: now,
    } as T
    items.push(entity)
    await this.writeJSON(items)
    return entity
  }

  async update(id: string, data: Partial<Omit<T, 'id' | 'createdAt' | 'updatedAt'>>): Promise<T | null> {
    const items = await this.readJSON()
    const index = items.findIndex((item) => item.id === id)
    if (index === -1) return null
    items[index] = {
      ...items[index],
      ...(data as object),
      id: items[index].id,
      createdAt: items[index].createdAt,
      updatedAt: new Date().toISOString(),
    } as T
    await this.writeJSON(items)
    return items[index]
  }

  async delete(id: string): Promise<boolean> {
    const items = await this.readJSON()
    const index = items.findIndex((item) => item.id === id)
    if (index === -1) return false
    items.splice(index, 1)
    await this.writeJSON(items)
    return true
  }
}

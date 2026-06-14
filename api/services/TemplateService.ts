import { templateRepository, type Template } from '../data/TemplateRepository'

class TemplateService {
  async getTemplates(isPublic?: boolean): Promise<Template[]> {
    if (isPublic !== undefined) {
      if (isPublic) {
        return templateRepository.findPublic()
      }
      const all = await templateRepository.findAll()
      return all.filter((t) => !t.isPublic)
    }
    return templateRepository.findAll()
  }

  async getTemplateById(id: string): Promise<Template | null> {
    return templateRepository.findById(id)
  }

  async createTemplate(data: Omit<Template, 'id' | 'createdAt' | 'updatedAt'>): Promise<Template> {
    return templateRepository.create(data)
  }

  async updateTemplate(id: string, data: Partial<Omit<Template, 'id' | 'createdAt' | 'updatedAt'>>): Promise<Template | null> {
    return templateRepository.update(id, data)
  }

  async deleteTemplate(id: string): Promise<boolean> {
    return templateRepository.delete(id)
  }

  async togglePublish(id: string): Promise<Template | null> {
    const template = await templateRepository.findById(id)
    if (!template) return null
    return templateRepository.update(id, { isPublic: !template.isPublic })
  }
}

export const templateService = new TemplateService()

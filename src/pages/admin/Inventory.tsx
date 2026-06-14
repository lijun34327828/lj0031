import { useState, useEffect, useMemo } from 'react'
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Package,
  AlertTriangle,
  CheckCircle,
  XCircle,
  X,
  Save,
  Minus,
  ArrowLeftRight,
} from 'lucide-react'
import { partsApi, type CreatePartData, type UpdatePartData, type GetPartsParams } from '@/lib/api'
import LoadingSpinner from '@/components/LoadingSpinner'
import EmptyState from '@/components/EmptyState'
import type { Part, PartCategory } from '@shared/types'
import { cn } from '@/lib/utils'

const CATEGORY_FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'accessory', label: '配件' },
  { key: 'pendant', label: '吊坠' },
  { key: 'rope', label: '绳款' },
]

const CATEGORY_OPTIONS = [
  { value: 'accessory', label: '配件' },
  { value: 'pendant', label: '吊坠' },
  { value: 'rope', label: '绳款' },
]

type StockAdjustType = 'increase' | 'decrease' | 'set'

interface PartFormData {
  name: string
  category: PartCategory
  price: string
  stock: string
  warningThreshold: string
  image: string
  color: string
  material: string
  description: string
}

const defaultFormData: PartFormData = {
  name: '',
  category: 'accessory',
  price: '',
  stock: '',
  warningThreshold: '10',
  image: '',
  color: '',
  material: '',
  description: '',
}

function getStockStatus(stock: number, threshold: number) {
  if (stock === 0) return { label: '缺货', className: 'bg-red-500/15 text-red-400 border-red-500/30', textColor: 'text-red-400' }
  if (stock <= threshold) return { label: '预警', className: 'bg-orange-500/15 text-orange-400 border-orange-500/30', textColor: 'text-orange-400' }
  return { label: '正常', className: 'bg-green-500/15 text-green-400 border-green-500/30', textColor: 'text-green-400' }
}

function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  maxWidth?: string
}) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className={cn(
        'relative w-full bg-ink-light border border-warm-gold/30 rounded-2xl shadow-gold animate-scale-in',
        maxWidth
      )}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-warm-gold/20">
          <h3 className="font-display text-xl font-bold gold-text">{title}</h3>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-ivory/60 hover:text-warm-gold hover:bg-warm-gold/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

export default function Inventory() {
  const [loading, setLoading] = useState(true)
  const [parts, setParts] = useState<Part[]>([])
  const [category, setCategory] = useState('all')
  const [searchInput, setSearchInput] = useState('')
  const [keyword, setKeyword] = useState('')

  const [formModalOpen, setFormModalOpen] = useState(false)
  const [editingPart, setEditingPart] = useState<Part | null>(null)
  const [formData, setFormData] = useState<PartFormData>(defaultFormData)
  const [formSubmitting, setFormSubmitting] = useState(false)

  const [stockModalOpen, setStockModalOpen] = useState(false)
  const [stockPart, setStockPart] = useState<Part | null>(null)
  const [adjustType, setAdjustType] = useState<StockAdjustType>('increase')
  const [adjustQuantity, setAdjustQuantity] = useState('')
  const [stockSubmitting, setStockSubmitting] = useState(false)

  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [deletingPart, setDeletingPart] = useState<Part | null>(null)
  const [deleteSubmitting, setDeleteSubmitting] = useState(false)

  useEffect(() => {
    fetchParts()
  }, [category, keyword])

  async function fetchParts() {
    setLoading(true)
    try {
      const params: GetPartsParams = {}
      if (category !== 'all') params.category = category
      if (keyword) params.keyword = keyword
      const data = await partsApi.getParts(params)
      setParts(data)
    } catch (error) {
      console.error('获取配件列表失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredParts = useMemo(() => parts, [parts])

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    setKeyword(searchInput.trim())
  }

  function openCreateModal() {
    setEditingPart(null)
    setFormData(defaultFormData)
    setFormModalOpen(true)
  }

  function openEditModal(part: Part) {
    setEditingPart(part)
    setFormData({
      name: part.name,
      category: part.category,
      price: String(part.price),
      stock: String(part.stock),
      warningThreshold: String(part.warningThreshold),
      image: part.image,
      color: part.color || '',
      material: part.material || '',
      description: part.description,
    })
    setFormModalOpen(true)
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formData.name || !formData.price || !formData.stock) return

    setFormSubmitting(true)
    try {
      if (editingPart) {
        const data: UpdatePartData = {
          name: formData.name,
          category: formData.category,
          price: parseFloat(formData.price),
          stock: parseInt(formData.stock),
          warningThreshold: parseInt(formData.warningThreshold) || 10,
          image: formData.image,
          color: formData.color || undefined,
          material: formData.material || undefined,
          description: formData.description,
        }
        await partsApi.updatePart(editingPart.id, data)
      } else {
        const data: CreatePartData = {
          name: formData.name,
          category: formData.category,
          price: parseFloat(formData.price),
          stock: parseInt(formData.stock),
          warningThreshold: parseInt(formData.warningThreshold) || 10,
          image: formData.image || `https://picsum.photos/seed/${Date.now()}/400/400`,
          color: formData.color || undefined,
          material: formData.material || undefined,
          description: formData.description,
        }
        await partsApi.createPart(data)
      }
      setFormModalOpen(false)
      fetchParts()
    } catch (error) {
      console.error('保存配件失败:', error)
      alert('保存失败，请重试')
    } finally {
      setFormSubmitting(false)
    }
  }

  function openStockModal(part: Part) {
    setStockPart(part)
    setAdjustType('increase')
    setAdjustQuantity('')
    setStockModalOpen(true)
  }

  async function handleStockAdjust() {
    if (!stockPart || !adjustQuantity) return
    const qty = parseInt(adjustQuantity)
    if (isNaN(qty) || qty < 0) {
      alert('请输入有效的数量')
      return
    }

    setStockSubmitting(true)
    try {
      let finalStock: number
      switch (adjustType) {
        case 'increase':
          finalStock = stockPart.stock + qty
          break
        case 'decrease':
          if (qty > stockPart.stock) {
            alert('减少数量不能大于当前库存')
            setStockSubmitting(false)
            return
          }
          finalStock = stockPart.stock - qty
          break
        case 'set':
        default:
          finalStock = qty
      }
      await partsApi.updateStock(stockPart.id, finalStock - stockPart.stock)
      setStockModalOpen(false)
      fetchParts()
    } catch (error) {
      console.error('调整库存失败:', error)
      alert('调整失败，请重试')
    } finally {
      setStockSubmitting(false)
    }
  }

  function openDeleteModal(part: Part) {
    setDeletingPart(part)
    setDeleteModalOpen(true)
  }

  async function handleDelete() {
    if (!deletingPart) return
    setDeleteSubmitting(true)
    try {
      await partsApi.deletePart(deletingPart.id)
      setDeleteModalOpen(false)
      fetchParts()
    } catch (error) {
      console.error('删除配件失败:', error)
      alert('删除失败，请重试')
    } finally {
      setDeleteSubmitting(false)
    }
  }

  const currentCategoryLabel = CATEGORY_FILTERS.find((c) => c.key === category)?.label || '全部'

  return (
    <div className="p-8 space-y-6">
      <div className="card">
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center">
          <div className="flex items-center gap-4 flex-1">
            <h1 className="font-display text-2xl font-bold gold-text whitespace-nowrap">配件库存管理</h1>
            <span className="text-ivory/50 text-sm">
              共 <span className="text-warm-gold font-semibold">{filteredParts.length}</span> 个配件
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 flex-1">
            <form onSubmit={handleSearch} className="flex-1">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ivory/40" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="搜索配件名称..."
                  className="input-field pl-12"
                />
              </div>
            </form>
            <button onClick={openCreateModal} className="btn-gold inline-flex items-center justify-center gap-2">
              <Plus className="w-5 h-5" />
              新增配件
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {CATEGORY_FILTERS.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setCategory(cat.key)}
              className={cn(
                'px-5 py-2 rounded-lg font-medium transition-all duration-300',
                category === cat.key
                  ? 'bg-gradient-to-r from-rose-gold to-rose-gold-dark text-white shadow-rose'
                  : 'bg-ink-light/50 text-ivory/70 hover:text-warm-gold hover:bg-warm-gold/10 border border-warm-gold/20'
              )}
            >
              {cat.label}
              {cat.key !== 'all' && (
                <span className="ml-2 text-xs opacity-70">
                  ({parts.filter((p) => p.category === cat.key).length})
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <LoadingSpinner size="lg" />
        </div>
      ) : filteredParts.length === 0 ? (
        <EmptyState
          icon={Package}
          title="暂无配件数据"
          description={keyword ? '没有找到匹配的配件，试试其他关键词' : `当前"${currentCategoryLabel}"分类暂无配件`}
          action={
            <button onClick={openCreateModal} className="btn-gold inline-flex items-center gap-2">
              <Plus className="w-5 h-5" />
              新增配件
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-ink-light/50 border-b border-warm-gold/20">
                  <th className="text-left py-4 px-6 text-ivory/60 text-sm font-medium">配件信息</th>
                  <th className="text-left py-4 px-6 text-ivory/60 text-sm font-medium">分类</th>
                  <th className="text-right py-4 px-6 text-ivory/60 text-sm font-medium">价格</th>
                  <th className="text-center py-4 px-6 text-ivory/60 text-sm font-medium">库存</th>
                  <th className="text-center py-4 px-6 text-ivory/60 text-sm font-medium">预警阈值</th>
                  <th className="text-center py-4 px-6 text-ivory/60 text-sm font-medium">状态</th>
                  <th className="text-center py-4 px-6 text-ivory/60 text-sm font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredParts.map((part, index) => {
                  const status = getStockStatus(part.stock, part.warningThreshold)
                  return (
                    <tr
                      key={part.id}
                      className={cn(
                        'border-b border-warm-gold/10 transition-colors duration-200',
                        index % 2 === 0 ? 'bg-ink/30' : 'bg-transparent',
                        'hover:bg-warm-gold/10'
                      )}
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-4">
                          <img
                            src={part.image}
                            alt={part.name}
                            className="w-14 h-14 rounded-lg object-cover border border-warm-gold/20"
                          />
                          <div className="min-w-0">
                            <div className="text-ivory font-medium truncate max-w-[200px]">{part.name}</div>
                            {part.description && (
                              <div className="text-ivory/50 text-sm truncate max-w-[200px] mt-0.5">{part.description}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="px-3 py-1 rounded-lg bg-warm-gold/10 text-warm-gold text-sm font-medium">
                          {CATEGORY_OPTIONS.find((c) => c.value === part.category)?.label || part.category}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className="gold-text font-semibold">¥{part.price.toFixed(2)}</span>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span className={cn('font-bold text-lg', status.textColor)}>
                          {part.stock}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center text-ivory/70">{part.warningThreshold}</td>
                      <td className="py-4 px-6 text-center">
                        <span className={cn('px-3 py-1 rounded-full text-xs font-medium border', status.className)}>
                          {status.label}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openEditModal(part)}
                            className="p-2 rounded-lg text-blue-400 hover:bg-blue-500/10 transition-colors"
                            title="编辑"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openStockModal(part)}
                            className="p-2 rounded-lg text-warm-gold hover:bg-warm-gold/10 transition-colors"
                            title="调整库存"
                          >
                            <ArrowLeftRight className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openDeleteModal(part)}
                            className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors"
                            title="删除"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={formModalOpen}
        onClose={() => !formSubmitting && setFormModalOpen(false)}
        title={editingPart ? '编辑配件' : '新增配件'}
      >
        <form onSubmit={handleFormSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="block text-ivory/80 text-sm font-medium mb-2">配件名称 *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="请输入配件名称"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-ivory/80 text-sm font-medium mb-2">分类 *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as PartCategory })}
                className="input-field"
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-ivory/80 text-sm font-medium mb-2">价格 (¥) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="0.00"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-ivory/80 text-sm font-medium mb-2">库存数量 *</label>
              <input
                type="number"
                min="0"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                placeholder="0"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-ivory/80 text-sm font-medium mb-2">预警阈值</label>
              <input
                type="number"
                min="0"
                value={formData.warningThreshold}
                onChange={(e) => setFormData({ ...formData, warningThreshold: e.target.value })}
                placeholder="10"
                className="input-field"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-ivory/80 text-sm font-medium mb-2">图片URL</label>
              <input
                type="url"
                value={formData.image}
                onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                placeholder="https://..."
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-ivory/80 text-sm font-medium mb-2">颜色</label>
              <input
                type="text"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                placeholder="例如：金色、银色"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-ivory/80 text-sm font-medium mb-2">材质</label>
              <input
                type="text"
                value={formData.material}
                onChange={(e) => setFormData({ ...formData, material: e.target.value })}
                placeholder="例如：925银、18K金"
                className="input-field"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-ivory/80 text-sm font-medium mb-2">描述</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="配件描述信息..."
                rows={3}
                className="input-field resize-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-warm-gold/20">
            <button
              type="button"
              onClick={() => setFormModalOpen(false)}
              disabled={formSubmitting}
              className="btn-outline px-5 py-2.5"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={formSubmitting}
              className="btn-gold px-5 py-2.5 inline-flex items-center gap-2"
            >
              {formSubmitting ? (
                <LoadingSpinner size="sm" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              保存
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={stockModalOpen}
        onClose={() => !stockSubmitting && setStockModalOpen(false)}
        title="调整库存"
        maxWidth="max-w-md"
      >
        {stockPart && (
          <div className="space-y-5">
            <div className="flex items-center gap-4 p-4 rounded-xl bg-ink/50 border border-warm-gold/20">
              <img
                src={stockPart.image}
                alt={stockPart.name}
                className="w-16 h-16 rounded-lg object-cover border border-warm-gold/30"
              />
              <div>
                <div className="text-ivory font-medium">{stockPart.name}</div>
                <div className="text-ivory/60 text-sm mt-1">
                  当前库存：<span className={cn(
                    'font-bold',
                    getStockStatus(stockPart.stock, stockPart.warningThreshold).textColor
                  )}>{stockPart.stock}</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-ivory/80 text-sm font-medium mb-2">调整方式</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'increase', label: '增加', icon: Plus, color: 'text-green-400' },
                  { key: 'decrease', label: '减少', icon: Minus, color: 'text-orange-400' },
                  { key: 'set', label: '设置为', icon: CheckCircle, color: 'text-blue-400' },
                ].map((opt) => {
                  const Icon = opt.icon
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setAdjustType(opt.key as StockAdjustType)}
                      className={cn(
                        'py-3 rounded-lg font-medium transition-all duration-200 flex flex-col items-center gap-1',
                        adjustType === opt.key
                          ? 'bg-warm-gold/20 text-warm-gold border border-warm-gold/40'
                          : 'bg-ink-light/50 text-ivory/70 border border-warm-gold/10 hover:border-warm-gold/30'
                      )}
                    >
                      <Icon className={cn('w-5 h-5', adjustType === opt.key ? 'text-warm-gold' : opt.color)} />
                      <span className="text-sm">{opt.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label className="block text-ivory/80 text-sm font-medium mb-2">
                数量 {adjustType === 'decrease' && `(最大: ${stockPart.stock})`}
              </label>
              <input
                type="number"
                min="0"
                max={adjustType === 'decrease' ? stockPart.stock : undefined}
                value={adjustQuantity}
                onChange={(e) => setAdjustQuantity(e.target.value)}
                placeholder="请输入数量"
                className="input-field text-center text-2xl font-bold"
                autoFocus
              />
              {adjustQuantity && !isNaN(parseInt(adjustQuantity)) && (
                <div className="mt-3 text-center text-ivory/60 text-sm">
                  调整后库存：
                  <span className="gold-text font-bold text-lg ml-1">
                    {adjustType === 'increase'
                      ? stockPart.stock + parseInt(adjustQuantity)
                      : adjustType === 'decrease'
                      ? Math.max(0, stockPart.stock - parseInt(adjustQuantity))
                      : parseInt(adjustQuantity)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-warm-gold/20">
              <button
                type="button"
                onClick={() => setStockModalOpen(false)}
                disabled={stockSubmitting}
                className="btn-outline px-5 py-2.5"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleStockAdjust}
                disabled={stockSubmitting || !adjustQuantity}
                className="btn-gold px-5 py-2.5 inline-flex items-center gap-2"
              >
                {stockSubmitting ? (
                  <LoadingSpinner size="sm" />
                ) : (
                  <ArrowLeftRight className="w-4 h-4" />
                )}
                确认调整
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={deleteModalOpen}
        onClose={() => !deleteSubmitting && setDeleteModalOpen(false)}
        title="确认删除"
        maxWidth="max-w-md"
      >
        {deletingPart && (
          <div className="space-y-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-red-500/15 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <h4 className="text-ivory font-semibold text-lg">确定要删除此配件吗？</h4>
                <p className="text-ivory/60 mt-2">
                  删除后将无法恢复，请确认操作。
                </p>
                <div className="mt-4 p-3 rounded-lg bg-ink/50 border border-warm-gold/10">
                  <div className="flex items-center gap-3">
                    <img
                      src={deletingPart.image}
                      alt={deletingPart.name}
                      className="w-10 h-10 rounded object-cover border border-warm-gold/20"
                    />
                    <span className="text-ivory font-medium">{deletingPart.name}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                disabled={deleteSubmitting}
                className="btn-outline px-5 py-2.5"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleteSubmitting}
                className="px-5 py-2.5 rounded-lg font-medium bg-red-500 text-white hover:bg-red-600 transition-colors inline-flex items-center gap-2"
              >
                {deleteSubmitting ? (
                  <LoadingSpinner size="sm" />
                ) : (
                  <XCircle className="w-4 h-4" />
                )}
                确认删除
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

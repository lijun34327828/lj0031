import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Upload,
  Download,
  X,
  Layers,
  Eye,
  EyeOff,
  LayoutGrid,
} from 'lucide-react';
import { templatesApi, partsApi, customizeApi, type CreateTemplateData, type UpdateTemplateData } from '@/lib/api';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';
import type { CustomTemplate, Part, PartCategory } from '@shared/types';
import { cn } from '@/lib/utils';

interface PartMap {
  accessory: Part[];
  pendant: Part[];
  rope: Part[];
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getPartById(parts: Part[], id?: string): Part | undefined {
  return parts.find((p) => p.id === id);
}

export default function AdminTemplates() {
  const [templates, setTemplates] = useState<CustomTemplate[]>([]);
  const [parts, setParts] = useState<PartMap>({ accessory: [], pendant: [], rope: [] });
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<CustomTemplate | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    accessoryId: '',
    pendantId: '',
    ropeId: '',
  });
  const [totalPrice, setTotalPrice] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [priceLoading, setPriceLoading] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [templatesData, accessories, pendants, ropes] = await Promise.all([
        templatesApi.getTemplates(),
        partsApi.getParts({ category: 'accessory' }),
        partsApi.getParts({ category: 'pendant' }),
        partsApi.getParts({ category: 'rope' }),
      ]);
      setTemplates(templatesData);
      setParts({ accessory: accessories, pendant: pendants, rope: ropes });
    } catch (error) {
      console.error('获取数据失败:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    const calcPrice = async () => {
      if (!formData.accessoryId && !formData.pendantId && !formData.ropeId) {
        setTotalPrice(0);
        return;
      }
      setPriceLoading(true);
      try {
        const result = await customizeApi.calculatePrice(
          formData.accessoryId || undefined,
          formData.pendantId || undefined,
          formData.ropeId || undefined
        );
        setTotalPrice(result.total);
      } catch (error) {
        console.error('计算价格失败:', error);
      } finally {
        setPriceLoading(false);
      }
    };
    calcPrice();
  }, [formData.accessoryId, formData.pendantId, formData.ropeId]);

  const filteredTemplates = useMemo(() => {
    if (!searchKeyword.trim()) return templates;
    const kw = searchKeyword.toLowerCase();
    return templates.filter((t) => t.name.toLowerCase().includes(kw));
  }, [templates, searchKeyword]);

  const openCreateModal = () => {
    setEditingTemplate(null);
    setFormData({ name: '', accessoryId: '', pendantId: '', ropeId: '' });
    setTotalPrice(0);
    setShowModal(true);
  };

  const openEditModal = (template: CustomTemplate) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      accessoryId: template.accessoryId,
      pendantId: template.pendantId,
      ropeId: template.ropeId,
    });
    setTotalPrice(template.totalPrice);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingTemplate(null);
    setFormData({ name: '', accessoryId: '', pendantId: '', ropeId: '' });
    setTotalPrice(0);
  };

  const handleSubmit = async () => {
    if (!formData.name.trim() || !formData.accessoryId || !formData.pendantId || !formData.ropeId) {
      alert('请填写完整信息');
      return;
    }
    setSubmitting(true);
    try {
      if (editingTemplate) {
        const updateData: UpdateTemplateData = {
          name: formData.name,
          accessoryId: formData.accessoryId,
          pendantId: formData.pendantId,
          ropeId: formData.ropeId,
          totalPrice,
        };
        await templatesApi.updateTemplate(editingTemplate.id, updateData);
      } else {
        const createData: CreateTemplateData = {
          name: formData.name,
          accessoryId: formData.accessoryId,
          pendantId: formData.pendantId,
          ropeId: formData.ropeId,
          totalPrice,
        };
        await templatesApi.createTemplate(createData);
      }
      closeModal();
      fetchAll();
    } catch (error) {
      console.error('保存失败:', error);
      alert('保存失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePublish = async (template: CustomTemplate) => {
    try {
      await templatesApi.togglePublish(template.id);
      fetchAll();
    } catch (error) {
      console.error('切换状态失败:', error);
      alert('操作失败');
    }
  };

  const handleDelete = async (template: CustomTemplate) => {
    if (!confirm(`确定要删除模板"${template.name}"吗？`)) return;
    try {
      await templatesApi.deleteTemplate(template.id);
      fetchAll();
    } catch (error) {
      console.error('删除失败:', error);
      alert('删除失败');
    }
  };

  const allParts = useMemo(
    () => [...parts.accessory, ...parts.pendant, ...parts.rope],
    [parts]
  );

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold gold-text mb-2">
            款式模板管理
          </h1>
          <p className="text-ivory/60">管理所有定制搭配模板</p>
        </div>
        <button onClick={openCreateModal} className="btn-gold inline-flex items-center gap-2">
          <Plus className="w-5 h-5" />
          新增模板
        </button>
      </div>

      <div className="mb-6 max-w-md">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ivory/40" />
          <input
            type="text"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            placeholder="搜索模板名称..."
            className="input-field pl-12"
          />
        </div>
      </div>

      {filteredTemplates.length === 0 ? (
        <EmptyState
          icon={LayoutGrid}
          title="暂无模板"
          description={searchKeyword ? '没有找到匹配的模板' : '点击右上角新增第一个模板'}
          action={
            <button onClick={openCreateModal} className="btn-gold inline-flex items-center gap-2">
              <Plus className="w-5 h-5" />
              新增模板
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredTemplates.map((template) => {
            const accessory = getPartById(allParts, template.accessoryId);
            const pendant = getPartById(allParts, template.pendantId);
            const rope = getPartById(allParts, template.ropeId);

            return (
              <div key={template.id} className="card group">
                <div className="relative mb-4">
                  <div className="grid grid-cols-3 gap-2 aspect-[3/2]">
                    <img
                      src={accessory?.image || `https://picsum.photos/seed/${template.id}-acc/200/200`}
                      alt={accessory?.name || '配件'}
                      className="w-full h-full object-cover rounded-lg border border-warm-gold/20"
                    />
                    <img
                      src={pendant?.image || `https://picsum.photos/seed/${template.id}-pen/200/200`}
                      alt={pendant?.name || '吊坠'}
                      className="w-full h-full object-cover rounded-lg border border-warm-gold/20"
                    />
                    <img
                      src={rope?.image || `https://picsum.photos/seed/${template.id}-rope/200/200`}
                      alt={rope?.name || '绳款'}
                      className="w-full h-full object-cover rounded-lg border border-warm-gold/20"
                    />
                  </div>
                  <span
                    className={cn(
                      'absolute top-2 right-2 px-3 py-1 rounded-full text-xs font-medium',
                      template.isPublished
                        ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                        : 'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                    )}
                  >
                    {template.isPublished ? '已发布' : '未发布'}
                  </span>
                </div>

                <h3 className="font-display text-lg font-semibold text-ivory mb-2 truncate">
                  {template.name}
                </h3>

                <div className="text-sm text-ivory/60 space-y-1 mb-3">
                  <p className="truncate">
                    配件：{accessory?.name || '-'}
                  </p>
                  <p className="truncate">
                    吊坠：{pendant?.name || '-'}
                  </p>
                  <p className="truncate">
                    绳款：{rope?.name || '-'}
                  </p>
                </div>

                <div className="flex items-baseline justify-between mb-3">
                  <span className="text-ivory/50 text-sm">总价</span>
                  <span className="gold-text font-display text-2xl font-bold">
                    ¥{template.totalPrice.toFixed(2)}
                  </span>
                </div>

                <div className="text-ivory/40 text-xs mb-4">
                  创建时间：{formatDate(template.createdAt)}
                </div>

                <div className="flex gap-2 pt-4 border-t border-warm-gold/10">
                  <button
                    onClick={() => openEditModal(template)}
                    className="flex-1 btn-outline px-3 py-2 text-sm inline-flex items-center justify-center gap-1"
                  >
                    <Edit3 className="w-4 h-4" />
                    编辑
                  </button>
                  <button
                    onClick={() => handleTogglePublish(template)}
                    className={cn(
                      'flex-1 px-3 py-2 text-sm rounded-lg font-medium transition-all duration-300 inline-flex items-center justify-center gap-1 border-2',
                      template.isPublished
                        ? 'border-orange-500/50 text-orange-400 hover:bg-orange-500/10'
                        : 'border-green-500/50 text-green-400 hover:bg-green-500/10'
                    )}
                  >
                    {template.isPublished ? (
                      <>
                        <EyeOff className="w-4 h-4" />
                        下架
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4" />
                        上架
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => handleDelete(template)}
                    className="px-3 py-2 text-sm rounded-lg font-medium transition-all duration-300 border-2 border-red-500/50 text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-ink/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-xl max-h-[90vh] overflow-y-auto animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display text-2xl font-bold gold-text">
                {editingTemplate ? '编辑模板' : '新增模板'}
              </h3>
              <button
                onClick={closeModal}
                className="w-8 h-8 rounded-full bg-ink-light flex items-center justify-center text-ivory/60 hover:text-ivory hover:bg-ink transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-ivory/80 text-sm mb-2">模板名称</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="请输入模板名称"
                  className="input-field"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-ivory/80 text-sm mb-2">选择配件</label>
                <select
                  value={formData.accessoryId}
                  onChange={(e) => setFormData({ ...formData, accessoryId: e.target.value })}
                  className="input-field"
                >
                  <option value="">请选择配件</option>
                  {parts.accessory.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (¥{p.price.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-ivory/80 text-sm mb-2">选择吊坠</label>
                <select
                  value={formData.pendantId}
                  onChange={(e) => setFormData({ ...formData, pendantId: e.target.value })}
                  className="input-field"
                >
                  <option value="">请选择吊坠</option>
                  {parts.pendant.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (¥{p.price.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-ivory/80 text-sm mb-2">选择绳款</label>
                <select
                  value={formData.ropeId}
                  onChange={(e) => setFormData({ ...formData, ropeId: e.target.value })}
                  className="input-field"
                >
                  <option value="">请选择绳款</option>
                  {parts.rope.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (¥{p.price.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 border-t border-warm-gold/10">
                <div className="flex items-baseline justify-between">
                  <span className="text-xl text-ivory">实时总价</span>
                  {priceLoading ? (
                    <LoadingSpinner size="sm" />
                  ) : (
                    <span className="gold-text-animated font-display text-3xl font-bold">
                      ¥{totalPrice.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button onClick={closeModal} className="flex-1 btn-outline">
                取消
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 btn-gold disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <LoadingSpinner size="sm" />
                ) : editingTemplate ? (
                  <Edit3 className="w-5 h-5" />
                ) : (
                  <Plus className="w-5 h-5" />
                )}
                {editingTemplate ? '保存修改' : '创建模板'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

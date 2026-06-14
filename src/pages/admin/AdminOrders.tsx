import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Search,
  Eye,
  X,
  Package,
  MapPin,
  Phone,
  User,
  Truck,
  Calendar,
  ChevronDown,
  ChevronUp,
  Tag,
  Edit3,
  Save,
} from 'lucide-react';
import { ordersApi, partsApi, customizeApi, type UpdateLogisticsData } from '@/lib/api';
import StatusBadge from '@/components/StatusBadge';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';
import type { Order, OrderStatus, OrderItem, Part } from '@shared/types';
import { cn } from '@/lib/utils';

type TabKey = 'all' | OrderStatus;

const STATUS_TABS: { key: TabKey; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'pending_making', label: '待制作' },
  { key: 'making', label: '制作中' },
  { key: 'pending_shipment', label: '待发货' },
  { key: 'shipped', label: '已发货' },
  { key: 'delivered', label: '已签收' },
  { key: 'refunding', label: '售后中' },
  { key: 'refunded', label: '已退款' },
  { key: 'cancelled', label: '已取消' },
];

const STATUS_FLOW: Record<OrderStatus, OrderStatus[]> = {
  pending_making: ['making', 'cancelled'],
  making: ['pending_shipment', 'cancelled'],
  pending_shipment: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['refunding'],
  refunding: ['refunded', 'delivered'],
  refunded: [],
  cancelled: [],
};

const STATUS_FLOW_LABEL: Record<OrderStatus, string> = {
  pending_making: '开始制作',
  making: '完成制作',
  pending_shipment: '发货',
  shipped: '确认签收',
  delivered: '申请售后',
  refunding: '完成退款',
  refunded: '',
  cancelled: '',
};

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

interface PartMap {
  accessory: Part[];
  pendant: Part[];
  rope: Part[];
}

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [parts, setParts] = useState<PartMap>({ accessory: [], pendant: [], rope: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [logisticsForm, setLogisticsForm] = useState({ company: '', trackingNo: '' });
  const [submittingLogistics, setSubmittingLogistics] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [showCustomizeEdit, setShowCustomizeEdit] = useState<string | null>(null);
  const [customizeEditForm, setCustomizeEditForm] = useState<Record<string, { accessoryId: string; pendantId: string; ropeId: string }>>({});
  const [customizePrices, setCustomizePrices] = useState<Record<string, number>>({});

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await ordersApi.getAllOrders({
        status: activeTab === 'all' ? undefined : activeTab,
        keyword: searchKeyword || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setOrders(data);
    } catch (error) {
      console.error('获取订单列表失败:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchKeyword, startDate, endDate]);

  const fetchParts = useCallback(async () => {
    try {
      const [accessories, pendants, ropes] = await Promise.all([
        partsApi.getParts({ category: 'accessory' }),
        partsApi.getParts({ category: 'pendant' }),
        partsApi.getParts({ category: 'rope' }),
      ]);
      setParts({ accessory: accessories, pendant: pendants, rope: ropes });
    } catch (error) {
      console.error('获取配件失败:', error);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    fetchParts();
  }, [fetchParts]);

  const openDetail = async (order: Order) => {
    setDetailOrder(order);
    setShowDetail(true);
    setShowCustomizeEdit(null);
    setLogisticsForm({
      company: order.logistics?.company || '',
      trackingNo: order.logistics?.trackingNo || '',
    });
  };

  const closeDetail = () => {
    setShowDetail(false);
    setDetailOrder(null);
    setShowCustomizeEdit(null);
    setCustomizeEditForm({});
    setCustomizePrices({});
  };

  const handleStatusUpdate = async (nextStatus: OrderStatus) => {
    if (!detailOrder) return;
    const label = STATUS_TABS.find((t) => t.key === nextStatus)?.label;
    let confirmMsg = `确定要将订单状态变更为"${label}"吗？`;
    if (nextStatus === 'cancelled') confirmMsg = '确定要取消该订单吗？取消后库存将自动返还。';
    if (nextStatus === 'refunded') confirmMsg = '确定要完成退款吗？完成后库存将自动返还。';
    if (!confirm(confirmMsg)) return;
    setStatusUpdating(true);
    try {
      let updated: Order;
      if (nextStatus === 'cancelled') {
        updated = await ordersApi.cancelOrder(detailOrder.id);
      } else if (nextStatus === 'refunded') {
        updated = await ordersApi.completeRefund(detailOrder.id);
      } else {
        updated = await ordersApi.updateStatus(detailOrder.id, nextStatus);
      }
      setDetailOrder(updated);
      fetchOrders();
    } catch (error) {
      console.error('状态更新失败:', error);
      alert((error as Error).message || '状态更新失败');
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleSubmitLogistics = async () => {
    if (!detailOrder) return;
    if (!logisticsForm.company.trim() || !logisticsForm.trackingNo.trim()) {
      alert('请填写物流公司和运单号');
      return;
    }
    setSubmittingLogistics(true);
    try {
      const data: UpdateLogisticsData = {
        company: logisticsForm.company,
        trackingNo: logisticsForm.trackingNo,
      };
      const updated = await ordersApi.updateLogistics(detailOrder.id, data);
      setDetailOrder(updated);
      if (detailOrder.status === 'pending_shipment') {
        const updatedWithStatus = await ordersApi.updateStatus(detailOrder.id, 'shipped');
        setDetailOrder(updatedWithStatus);
      }
      fetchOrders();
      alert('物流信息已录入');
    } catch (error) {
      console.error('录入物流信息失败:', error);
      alert('录入失败');
    } finally {
      setSubmittingLogistics(false);
    }
  };

  const openCustomizeEdit = (itemIdx: number, item: OrderItem) => {
    if (!item.customConfig) return;
    setShowCustomizeEdit(String(itemIdx));
    setCustomizeEditForm({
      [itemIdx]: {
        accessoryId: item.customConfig.accessoryId,
        pendantId: item.customConfig.pendantId,
        ropeId: item.customConfig.ropeId,
      },
    });
    setCustomizePrices({ [itemIdx]: item.price });
  };

  const closeCustomizeEdit = () => {
    setShowCustomizeEdit(null);
  };

  useEffect(() => {
    const calcPrice = async () => {
      if (!showCustomizeEdit) return;
      const form = customizeEditForm[showCustomizeEdit];
      if (!form) return;
      if (!form.accessoryId && !form.pendantId && !form.ropeId) {
        setCustomizePrices((prev) => ({ ...prev, [showCustomizeEdit]: 0 }));
        return;
      }
      try {
        const result = await customizeApi.calculatePrice(
          form.accessoryId || undefined,
          form.pendantId || undefined,
          form.ropeId || undefined
        );
        setCustomizePrices((prev) => ({ ...prev, [showCustomizeEdit]: result.total }));
      } catch (error) {
        console.error('计算价格失败:', error);
      }
    };
    calcPrice();
  }, [showCustomizeEdit, customizeEditForm]);

  const handleSaveCustomizeEdit = async (itemIdx: number) => {
    if (!detailOrder) return;
    const form = customizeEditForm[itemIdx];
    if (!form || !form.accessoryId || !form.pendantId || !form.ropeId) {
      alert('请选择完整的配件组合');
      return;
    }
    const accessory = parts.accessory.find((p) => p.id === form.accessoryId);
    const pendant = parts.pendant.find((p) => p.id === form.pendantId);
    const rope = parts.rope.find((p) => p.id === form.ropeId);
    const newPrice = customizePrices[itemIdx] || 0;
    const updatedItems = detailOrder.items.map((item, idx) => {
      if (idx === itemIdx && item.type === 'custom') {
        return {
          ...item,
          customConfig: {
            accessoryId: form.accessoryId,
            pendantId: form.pendantId,
            ropeId: form.ropeId,
          },
          name: `定制饰品 - ${accessory?.name || ''}/${pendant?.name || ''}/${rope?.name || ''}`,
          image: pendant?.image || accessory?.image || rope?.image || item.image,
          price: newPrice,
        };
      }
      return item;
    });
    const newTotal = updatedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
    setDetailOrder({
      ...detailOrder,
      items: updatedItems,
      totalAmount: newTotal,
    });
    setShowCustomizeEdit(null);
    alert('改款已保存（演示环境未持久化到后端）');
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="font-display text-3xl md:text-4xl font-bold gold-text mb-2">
          订单流水管理
        </h1>
        <p className="text-ivory/60">查看和管理所有订单</p>
      </div>

      <div className="flex flex-wrap gap-3 mb-6">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ivory/40" />
          <input
            type="text"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            placeholder="搜索订单号/用户名..."
            className="input-field pl-12"
          />
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-ivory/40" />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="input-field w-auto"
          />
          <span className="text-ivory/40">至</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="input-field w-auto"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6 p-1 bg-ink-light/50 rounded-xl w-fit">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'px-5 py-2.5 rounded-lg font-medium transition-all duration-300',
              activeTab === tab.key
                ? 'bg-warm-gold text-ink'
                : 'text-ivory/70 hover:text-warm-gold hover:bg-warm-gold/10'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="暂无订单"
          description={searchKeyword || startDate || endDate ? '没有找到符合条件的订单' : '当前暂无订单'}
        />
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b border-warm-gold/20">
                <th className="text-left text-ivory/70 font-medium px-6 py-4 text-sm">订单号</th>
                <th className="text-left text-ivory/70 font-medium px-6 py-4 text-sm">用户</th>
                <th className="text-left text-ivory/70 font-medium px-6 py-4 text-sm">商品</th>
                <th className="text-left text-ivory/70 font-medium px-6 py-4 text-sm">金额</th>
                <th className="text-left text-ivory/70 font-medium px-6 py-4 text-sm">状态</th>
                <th className="text-left text-ivory/70 font-medium px-6 py-4 text-sm">物流</th>
                <th className="text-left text-ivory/70 font-medium px-6 py-4 text-sm">下单时间</th>
                <th className="text-left text-ivory/70 font-medium px-6 py-4 text-sm">操作</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-b border-warm-gold/10 last:border-0 hover:bg-warm-gold/5">
                  <td className="px-6 py-4">
                    <span className="text-ivory font-mono text-sm">{order.orderNo}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-ivory text-sm">{order.address?.name || '-'}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {order.items.slice(0, 2).map((item, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-10 h-10 rounded-lg object-cover border border-warm-gold/20"
                          />
                        </div>
                      ))}
                      <div className="flex flex-col">
                        <span className="text-ivory text-sm truncate max-w-[140px]">
                          {order.items[0]?.name || '-'}
                        </span>
                        {order.items.length > 1 && (
                          <span className="text-ivory/50 text-xs">
                            +{order.items.length - 1} 件
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="gold-text font-display text-lg font-bold">
                      ¥{order.totalAmount.toFixed(2)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-6 py-4">
                    {order.logistics ? (
                      <div className="text-sm">
                        <p className="text-ivory">{order.logistics.company}</p>
                        <p className="text-ivory/50 text-xs">{order.logistics.trackingNo}</p>
                      </div>
                    ) : (
                      <span className="text-ivory/40 text-sm">未发货</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-ivory/60 text-sm">{formatDate(order.createdAt)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => openDetail(order)}
                      className="btn-outline px-4 py-2 text-sm inline-flex items-center gap-1"
                    >
                      <Eye className="w-4 h-4" />
                      详情
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showDetail && detailOrder && (
        <div className="fixed inset-0 bg-ink/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-4xl max-h-[90vh] overflow-y-auto animate-scale-in">
            <div className="flex items-center justify-between mb-6 sticky top-0 bg-inherit pb-4 border-b border-warm-gold/10 z-10">
              <h3 className="font-display text-2xl font-bold gold-text">订单详情</h3>
              <button
                onClick={closeDetail}
                className="w-8 h-8 rounded-full bg-ink-light flex items-center justify-center text-ivory/60 hover:text-ivory hover:bg-ink transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className="text-ivory/60 text-sm">订单号</span>
                  <p className="text-ivory font-mono mt-1">{detailOrder.orderNo}</p>
                </div>
                <div>
                  <span className="text-ivory/60 text-sm">下单时间</span>
                  <p className="text-ivory mt-1">{formatDate(detailOrder.createdAt)}</p>
                </div>
                <div>
                  <span className="text-ivory/60 text-sm">订单状态</span>
                  <div className="mt-1">
                    <StatusBadge status={detailOrder.status} />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-warm-gold/10">
                <h4 className="text-ivory/80 font-medium mb-4 flex items-center gap-2">
                  <Package className="w-5 h-5 text-warm-gold" />
                  商品列表
                </h4>
                <div className="space-y-4">
                  {detailOrder.items.map((item, idx) => (
                    <div key={idx} className="p-4 bg-ink-light/30 rounded-lg">
                      <div className="flex items-center gap-4">
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-20 h-20 rounded-lg object-cover border border-warm-gold/20"
                        />
                        <div className="flex-1 min-w-0">
                          <h5 className="text-ivory font-medium mb-1">{item.name}</h5>
                          {item.type === 'custom' && (
                            <span className="inline-block text-xs px-2 py-0.5 bg-warm-gold/10 text-warm-gold rounded mb-2">
                              定制商品
                            </span>
                          )}
                          {item.type === 'custom' && item.customConfig && showCustomizeEdit !== String(idx) && (
                            <div className="text-ivory/50 text-sm mb-2">
                              <p>配件ID: {item.customConfig.accessoryId}</p>
                              <p>吊坠ID: {item.customConfig.pendantId}</p>
                              <p>绳款ID: {item.customConfig.ropeId}</p>
                            </div>
                          )}
                          <p className="text-ivory/60 text-sm">
                            单价：¥{item.price.toFixed(2)} × {item.quantity}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="gold-text font-semibold text-lg">
                            ¥{(item.price * item.quantity).toFixed(2)}
                          </p>
                          {item.type === 'custom' && (
                            <button
                              onClick={() =>
                                showCustomizeEdit === String(idx)
                                  ? closeCustomizeEdit()
                                  : openCustomizeEdit(idx, item)
                              }
                              className="mt-2 text-warm-gold hover:underline text-sm inline-flex items-center gap-1"
                            >
                              <Edit3 className="w-4 h-4" />
                              改款
                            </button>
                          )}
                        </div>
                      </div>

                      {item.type === 'custom' && showCustomizeEdit === String(idx) && (
                        <div className="mt-4 pt-4 border-t border-warm-gold/10 space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <label className="block text-ivory/80 text-sm mb-2">配件</label>
                              <select
                                value={customizeEditForm[idx]?.accessoryId || ''}
                                onChange={(e) =>
                                  setCustomizeEditForm({
                                    ...customizeEditForm,
                                    [idx]: { ...customizeEditForm[idx], accessoryId: e.target.value },
                                  })
                                }
                                className="input-field text-sm"
                              >
                                <option value="">请选择</option>
                                {parts.accessory.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name} (¥{p.price})
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-ivory/80 text-sm mb-2">吊坠</label>
                              <select
                                value={customizeEditForm[idx]?.pendantId || ''}
                                onChange={(e) =>
                                  setCustomizeEditForm({
                                    ...customizeEditForm,
                                    [idx]: { ...customizeEditForm[idx], pendantId: e.target.value },
                                  })
                                }
                                className="input-field text-sm"
                              >
                                <option value="">请选择</option>
                                {parts.pendant.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name} (¥{p.price})
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-ivory/80 text-sm mb-2">绳款</label>
                              <select
                                value={customizeEditForm[idx]?.ropeId || ''}
                                onChange={(e) =>
                                  setCustomizeEditForm({
                                    ...customizeEditForm,
                                    [idx]: { ...customizeEditForm[idx], ropeId: e.target.value },
                                  })
                                }
                                className="input-field text-sm"
                              >
                                <option value="">请选择</option>
                                {parts.rope.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.name} (¥{p.price})
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-ivory/60">改款后价格：</span>
                            <span className="gold-text font-display text-xl font-bold">
                              ¥{(customizePrices[idx] || 0).toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-end gap-3">
                            <button onClick={closeCustomizeEdit} className="btn-outline px-4 py-2 text-sm">
                              取消
                            </button>
                            <button
                              onClick={() => handleSaveCustomizeEdit(idx)}
                              className="btn-gold px-4 py-2 text-sm inline-flex items-center gap-1"
                            >
                              <Save className="w-4 h-4" />
                              保存改款
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                <div className="pt-4 mt-4 border-t border-warm-gold/10 flex justify-end">
                  <div>
                    <span className="text-ivory/60 mr-3">订单总金额：</span>
                    <span className="gold-text font-display text-2xl font-bold">
                      ¥{detailOrder.totalAmount.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-warm-gold/10">
                <h4 className="text-ivory/80 font-medium mb-4 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-warm-gold" />
                  收货地址
                </h4>
                <div className="space-y-2 pl-6">
                  <p className="text-ivory flex items-center gap-2">
                    <User className="w-4 h-4 text-ivory/40" />
                    {detailOrder.address?.name || '-'}
                  </p>
                  <p className="text-ivory flex items-center gap-2">
                    <Phone className="w-4 h-4 text-ivory/40" />
                    {detailOrder.address?.phone || '-'}
                  </p>
                  <p className="text-ivory/80">{detailOrder.address?.address || '-'}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-warm-gold/10">
                <h4 className="text-ivory/80 font-medium mb-4 flex items-center gap-2">
                  <Truck className="w-5 h-5 text-warm-gold" />
                  物流信息
                </h4>
                {detailOrder.logistics ? (
                  <div className="pl-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <span className="text-ivory/60 text-sm">物流公司</span>
                        <p className="text-ivory mt-1">{detailOrder.logistics.company}</p>
                      </div>
                      <div>
                        <span className="text-ivory/60 text-sm">运单号</span>
                        <p className="text-ivory mt-1">{detailOrder.logistics.trackingNo}</p>
                      </div>
                    </div>
                    {detailOrder.logistics.timeline && detailOrder.logistics.timeline.length > 0 && (
                      <div className="relative pl-8 mt-4">
                        <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-warm-gold/20" />
                        {detailOrder.logistics.timeline.map((track, idx) => (
                          <div key={idx} className="relative mb-4 last:mb-0">
                            <div
                              className={cn(
                                'absolute -left-[22px] top-1 w-4 h-4 rounded-full border-2',
                                idx === 0 ? 'bg-warm-gold border-warm-gold' : 'bg-ink border-ivory/30'
                              )}
                            />
                            <div>
                              <p className={cn('font-medium', idx === 0 ? 'text-warm-gold' : 'text-ivory/80')}>
                                {track.status}
                              </p>
                              {track.location && <p className="text-ivory/50 text-sm mt-1">{track.location}</p>}
                              <p className="text-ivory/40 text-xs mt-1">{formatDate(track.time)}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="pl-6 space-y-4">
                    <p className="text-ivory/40">暂无物流信息，请录入：</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-ivory/80 text-sm mb-2">物流公司</label>
                        <input
                          type="text"
                          value={logisticsForm.company}
                          onChange={(e) => setLogisticsForm({ ...logisticsForm, company: e.target.value })}
                          placeholder="如：顺丰速运"
                          className="input-field"
                        />
                      </div>
                      <div>
                        <label className="block text-ivory/80 text-sm mb-2">运单号</label>
                        <input
                          type="text"
                          value={logisticsForm.trackingNo}
                          onChange={(e) => setLogisticsForm({ ...logisticsForm, trackingNo: e.target.value })}
                          placeholder="请输入运单号"
                          className="input-field"
                        />
                      </div>
                    </div>
                    <button
                      onClick={handleSubmitLogistics}
                      disabled={submittingLogistics}
                      className="btn-gold disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2"
                    >
                      {submittingLogistics ? (
                        <LoadingSpinner size="sm" />
                      ) : (
                        <Truck className="w-5 h-5" />
                      )}
                      录入并发货
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-warm-gold/10">
                <h4 className="text-ivory/80 font-medium mb-4 flex items-center gap-2">
                  <Tag className="w-5 h-5 text-warm-gold" />
                  状态流转
                </h4>
                <div className="flex flex-wrap gap-3 pl-6">
                  {STATUS_FLOW[detailOrder.status].length === 0 ? (
                    <p className="text-ivory/40">当前状态无更多流转操作</p>
                  ) : (
                    STATUS_FLOW[detailOrder.status].map((nextStatus) => (
                      <button
                        key={nextStatus}
                        onClick={() => handleStatusUpdate(nextStatus)}
                        disabled={statusUpdating}
                        className="btn-gold disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {STATUS_FLOW_LABEL[nextStatus] || STATUS_TABS.find((t) => t.key === nextStatus)?.label}
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end mt-8 pt-4 border-t border-warm-gold/10">
              <button onClick={closeDetail} className="btn-outline">
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

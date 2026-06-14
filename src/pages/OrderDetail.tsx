import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ChevronLeft,
  Package,
  Clock,
  Truck,
  CheckCircle,
  MapPin,
  Phone,
  User,
  CreditCard,
  Tag,
  Send,
  MessageCircle,
  Shield,
  ShoppingBag,
  RotateCcw,
  Copy,
  Check,
  Hammer,
  LucideIcon,
} from 'lucide-react';
import { ordersApi } from '@/lib/api';
import StatusBadge from '@/components/StatusBadge';
import LoadingSpinner from '@/components/LoadingSpinner';
import { useUserStore } from '@/store/userStore';
import { cn } from '@/lib/utils';
import type { Order, OrderStatus, OrderItem, AfterSales, Logistics } from '@shared/types';

const STATUS_STEPS: { status: OrderStatus; label: string; icon: LucideIcon }[] = [
  { status: 'pending_making', label: '待制作', icon: Clock },
  { status: 'making', label: '制作中', icon: Hammer },
  { status: 'pending_shipment', label: '待发货', icon: Package },
  { status: 'shipped', label: '已发货', icon: Truck },
  { status: 'delivered', label: '已签收', icon: CheckCircle },
];

function normalizeStatus(status: string): OrderStatus {
  const statusMap: Record<string, OrderStatus> = {
    pending: 'pending_making',
    pending_making: 'pending_making',
    making: 'making',
    ready: 'pending_shipment',
    pending_shipment: 'pending_shipment',
    shipped: 'shipped',
    delivered: 'delivered',
    aftersales: 'refunding',
    refunding: 'refunding',
    refunded: 'refunded',
    cancelled: 'cancelled',
  };
  return statusMap[status] || 'pending_making';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeLogistics(logistics: any): Logistics | undefined {
  if (!logistics) return undefined;
  if (logistics.timeline) return logistics as Logistics;
  const timeline: Logistics['timeline'] = [];
  if (logistics.deliveredAt) {
    timeline.push({
      time: logistics.deliveredAt,
      status: '已签收',
      location: '收件人已签收',
    });
  }
  if (logistics.estimatedTime) {
    timeline.unshift({
      time: logistics.estimatedTime,
      status: '运输中',
      location: '预计送达时间',
    });
  }
  timeline.unshift({
    time: new Date().toISOString(),
    status: '已发货',
    location: '商家已发货',
  });
  return {
    company: logistics.company,
    trackingNo: logistics.trackingNo,
    timeline,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeAfterSales(afterSales: any): AfterSales | undefined {
  if (!afterSales) return undefined;
  return {
    reason: afterSales.reason,
    description: afterSales.description,
    status: afterSales.status || 'pending',
    messages: afterSales.messages || [
      {
        sender: 'user',
        content: afterSales.description,
        time: afterSales.appliedAt || afterSales.createdAt || new Date().toISOString(),
      },
    ],
    createdAt: afterSales.appliedAt || afterSales.createdAt || new Date().toISOString(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeOrder(order: any): Order {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items = (order.items || []).map((item: any): OrderItem => ({
    type: item.type || 'product',
    productId: item.productId,
    customConfig: item.customConfig
      ? item.customConfig
      : item.accessoryId
      ? {
          accessoryId: item.accessoryId,
          pendantId: item.pendantId,
          ropeId: item.ropeId,
        }
      : undefined,
    name: item.name || item.productName,
    image:
      item.image ||
      (item.customConfig
        ? `https://picsum.photos/seed/${item.id || 'custom'}/400/400`
        : `https://picsum.photos/seed/${item.productId || item.id || 'product'}/400/400`),
    price: item.price || item.unitPrice || 0,
    quantity: item.quantity || 1,
  }));

  const address = order.address || order.shippingAddress;
  const normalizedAddress = address
    ? {
        name: address.name,
        phone: address.phone,
        address: [address.province, address.city, address.district, address.detail || address.address]
          .filter(Boolean)
          .join(''),
      }
    : undefined;

  return {
    ...order,
    status: normalizeStatus(order.status),
    address: normalizedAddress,
    items,
    logistics: normalizeLogistics(order.logistics),
    afterSales: normalizeAfterSales(order.afterSales),
  } as Order;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useUserStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchOrder = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const rawOrder = await ordersApi.getOrderById(id);
      const normalized = normalizeOrder(rawOrder);
      setOrder(normalized);
    } catch (error) {
      console.error('获取订单详情失败:', error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [order?.afterSales?.messages?.length]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container mx-auto px-6 py-16 text-center">
        <h2 className="text-2xl text-ivory/60 mb-4">订单不存在</h2>
        <button onClick={() => navigate('/orders')} className="btn-gold">
          返回订单列表
        </button>
      </div>
    );
  }

  const currentStepIndex = STATUS_STEPS.findIndex((s) => s.status === order.status);
  const afterSalesStatusLabel: Record<string, string> = {
    pending: '待处理',
    processing: '处理中',
    resolved: '已解决',
    rejected: '已拒绝',
  };

  const copyOrderNo = async () => {
    await navigator.clipboard.writeText(order.orderNo);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSendMessage = async () => {
    if (!message.trim() || !user) return;
    setSending(true);
    try {
      const updated = await ordersApi.addAfterSalesMessage(order.id, 'user', message.trim());
      setOrder(normalizeOrder(updated));
      setMessage('');
    } catch (error) {
      console.error('发送消息失败:', error);
    } finally {
      setSending(false);
    }
  };

  const handleAction = async (action: string) => {
    switch (action) {
      case 'cancel':
        if (confirm('确定要取消该订单吗？取消后库存将自动返还。')) {
          try {
            const updated = await ordersApi.cancelOrder(order.id);
            setOrder(normalizeOrder(updated));
          } catch (err) {
            console.error('取消订单失败:', err);
            alert((err as Error).message || '取消订单失败');
          }
        }
        break;
      case 'contact':
        alert('联系客服功能开发中...');
        break;
      case 'remind':
        alert('已提醒卖家发货');
        break;
      case 'confirm':
        if (confirm('确认已收到商品？')) {
          try {
            const updated = await ordersApi.updateStatus(order.id, 'delivered');
            setOrder(normalizeOrder(updated));
          } catch (err) {
            console.error('确认收货失败:', err);
          }
        }
        break;
      case 'refund': {
        const reason = prompt('请输入售后原因：');
        if (reason) {
          const description = prompt('请输入详细描述：');
          if (description) {
            try {
              const updated = await ordersApi.applyRefund(order.id, reason, description);
              setOrder(normalizeOrder(updated));
            } catch (err) {
              console.error('申请售后失败:', err);
            }
          }
        }
        break;
      }
      case 'rebuy':
        navigate('/products');
        break;
      case 'cancel_refund':
        if (confirm('确定要取消售后申请吗？')) {
          try {
            const updated = await ordersApi.updateStatus(order.id, 'delivered');
            setOrder(normalizeOrder(updated));
          } catch (err) {
            console.error('取消售后申请失败:', err);
          }
        }
        break;
    }
  };

  const renderActions = () => {
    const btnClass = 'btn-outline px-6 py-3';
    const primaryBtnClass = 'btn-gold px-6 py-3';

    switch (order.status) {
      case 'pending_making':
      case 'making':
        return (
          <>
            <button className={btnClass} onClick={() => handleAction('cancel')}>
              取消订单
            </button>
            <button className={primaryBtnClass} onClick={() => handleAction('contact')}>
              <MessageCircle className="w-5 h-5 mr-2 inline" />
              联系客服
            </button>
          </>
        );
      case 'pending_shipment':
        return (
          <>
            <button className={btnClass} onClick={() => handleAction('remind')}>
              提醒发货
            </button>
            <button className={primaryBtnClass} onClick={() => handleAction('contact')}>
              <MessageCircle className="w-5 h-5 mr-2 inline" />
              联系客服
            </button>
          </>
        );
      case 'shipped':
        return (
          <button className={primaryBtnClass} onClick={() => handleAction('confirm')}>
            <CheckCircle className="w-5 h-5 mr-2 inline" />
            确认收货
          </button>
        );
      case 'delivered':
        return (
          <>
            <button className={btnClass} onClick={() => handleAction('refund')}>
              <RotateCcw className="w-5 h-5 mr-2 inline" />
              申请售后
            </button>
            <button className={primaryBtnClass} onClick={() => handleAction('rebuy')}>
              <ShoppingBag className="w-5 h-5 mr-2 inline" />
              再次购买
            </button>
          </>
        );
      case 'refunding':
        return (
          <button className={btnClass} onClick={() => handleAction('cancel_refund')}>
            取消售后申请
          </button>
        );
      default:
        return null;
    }
  };

  const getCustomSpecs = (item: OrderItem): string | null => {
    if (!item.customConfig) return null;
    const parts: string[] = [];
    if (item.customConfig.accessoryId) parts.push(`配件: ${item.customConfig.accessoryId}`);
    if (item.customConfig.pendantId) parts.push(`吊坠: ${item.customConfig.pendantId}`);
    if (item.customConfig.ropeId) parts.push(`绳款: ${item.customConfig.ropeId}`);
    return parts.join(' | ');
  };

  const shippingFee: number = 0;
  const discount: number = 0;
  const itemsTotal = order.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="container mx-auto px-6 py-8">
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => navigate('/orders')}
          className="p-2 rounded-lg border border-warm-gold/20 text-warm-gold hover:bg-warm-gold/10 transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold gold-text">订单详情</h1>
        </div>
      </div>

      <div className="card mb-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-ivory/60">订单号：</span>
            <span className="text-ivory font-medium">{order.orderNo}</span>
            <button
              onClick={copyOrderNo}
              className="p-1 text-warm-gold hover:bg-warm-gold/10 rounded transition-colors"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <StatusBadge status={order.status} />
        </div>

        <div className="relative">
          <div className="flex items-center justify-between relative">
            <div className="absolute top-5 left-0 right-0 h-0.5 bg-ivory/10 mx-8" />
            <div
              className="absolute top-5 left-0 h-0.5 bg-gradient-to-r from-warm-gold to-warm-gold transition-all duration-500 mx-8"
              style={{
                width: `calc(${Math.max(0, currentStepIndex) * 25}%)`,
              }}
            />
            {STATUS_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isActive = idx <= currentStepIndex;
              const isCurrent = idx === currentStepIndex;
              return (
                <div key={step.status} className="flex flex-col items-center z-10 px-2">
                  <div
                    className={cn(
                      'w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300',
                      isActive
                        ? 'bg-warm-gold border-warm-gold text-ink'
                        : 'bg-ink border-ivory/20 text-ivory/40'
                    )}
                  >
                    <Icon className={cn('w-5 h-5', isCurrent && 'animate-pulse')} />
                  </div>
                  <span
                    className={cn(
                      'text-xs mt-2 text-center',
                      isActive ? 'text-warm-gold font-medium' : 'text-ivory/40'
                    )}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h3 className="font-display text-lg font-semibold text-ivory mb-4 flex items-center gap-2">
              <Package className="w-5 h-5 text-warm-gold" />
              商品信息
            </h3>
            <div className="space-y-4">
              {order.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-4 p-4 bg-ink-light/30 rounded-lg"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-24 h-24 rounded-lg object-cover border border-warm-gold/20"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-ivory font-medium mb-2">{item.name}</h4>
                    {item.type === 'custom' && (
                      <span className="inline-block text-xs px-2 py-0.5 bg-warm-gold/10 text-warm-gold rounded mb-2">
                        定制商品
                      </span>
                    )}
                    {getCustomSpecs(item) && (
                      <p className="text-ivory/50 text-sm mb-2">{getCustomSpecs(item)}</p>
                    )}
                    <p className="text-ivory/60 text-sm">
                      单价：¥{item.price.toFixed(2)} × {item.quantity}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-warm-gold font-semibold text-lg">
                      ¥{(item.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="font-display text-lg font-semibold text-ivory mb-4 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-warm-gold" />
              订单信息
            </h3>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className="text-ivory/60 text-sm">订单号</span>
                  <p className="text-ivory mt-1">{order.orderNo}</p>
                </div>
                <div>
                  <span className="text-ivory/60 text-sm">下单时间</span>
                  <p className="text-ivory mt-1">{formatDate(order.createdAt)}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-warm-gold/10">
                <h4 className="text-ivory/80 font-medium mb-3 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-warm-gold" />
                  收货地址
                </h4>
                <div className="space-y-2 pl-6">
                  <p className="text-ivory flex items-center gap-2">
                    <User className="w-4 h-4 text-ivory/40" />
                    {order.address?.name}
                  </p>
                  <p className="text-ivory flex items-center gap-2">
                    <Phone className="w-4 h-4 text-ivory/40" />
                    {order.address?.phone}
                  </p>
                  <p className="text-ivory/80">{order.address?.address}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-warm-gold/10">
                <h4 className="text-ivory/80 font-medium mb-3 flex items-center gap-2">
                  <Tag className="w-4 h-4 text-warm-gold" />
                  费用明细
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-ivory/60">商品金额</span>
                    <span className="text-ivory">¥{itemsTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ivory/60">运费</span>
                    <span className="text-ivory">
                      {shippingFee === 0 ? '包邮' : `¥${shippingFee.toFixed(2)}`}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-ivory/60">优惠</span>
                      <span className="text-green-400">-¥{discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="pt-3 mt-3 border-t border-warm-gold/10 flex justify-between items-center">
                    <span className="text-ivory font-medium">实付金额</span>
                    <span className="gold-text-animated font-display text-3xl font-bold">
                      ¥{order.totalAmount.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {order.logistics && (
            <div className="card">
              <h3 className="font-display text-lg font-semibold text-ivory mb-4 flex items-center gap-2">
                <Truck className="w-5 h-5 text-warm-gold" />
                物流信息
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <span className="text-ivory/60 text-sm">物流公司</span>
                  <p className="text-ivory mt-1">{order.logistics.company}</p>
                </div>
                <div>
                  <span className="text-ivory/60 text-sm">运单号</span>
                  <p className="text-ivory mt-1">{order.logistics.trackingNo}</p>
                </div>
              </div>
              <div className="relative pl-8">
                <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-warm-gold/20" />
                {order.logistics.timeline
                  .slice()
                  .reverse()
                  .map((track, idx) => (
                    <div key={idx} className="relative mb-6 last:mb-0">
                      <div
                        className={cn(
                          'absolute -left-[22px] top-1 w-4 h-4 rounded-full border-2',
                          idx === 0
                            ? 'bg-warm-gold border-warm-gold'
                            : 'bg-ink border-ivory/30'
                        )}
                      />
                      <div>
                        <p
                          className={cn(
                            'font-medium',
                            idx === 0 ? 'text-warm-gold' : 'text-ivory/80'
                          )}
                        >
                          {track.status}
                        </p>
                        {track.location && (
                          <p className="text-ivory/50 text-sm mt-1">{track.location}</p>
                        )}
                        <p className="text-ivory/40 text-xs mt-1">
                          {formatDate(track.time)}
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {order.afterSales && (
            <div className="card">
              <h3 className="font-display text-lg font-semibold text-ivory mb-4 flex items-center gap-2">
                <Shield className="w-5 h-5 text-warm-gold" />
                售后信息
              </h3>
              <div className="space-y-4 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="text-ivory/60 text-sm">售后状态</span>
                    <p className="text-ivory mt-1">
                      {afterSalesStatusLabel[order.afterSales.status] || order.afterSales.status}
                    </p>
                  </div>
                  <div>
                    <span className="text-ivory/60 text-sm">申请时间</span>
                    <p className="text-ivory mt-1">{formatDate(order.afterSales.createdAt)}</p>
                  </div>
                </div>
                <div>
                  <span className="text-ivory/60 text-sm">申请原因</span>
                  <p className="text-ivory mt-1">{order.afterSales.reason}</p>
                </div>
                <div>
                  <span className="text-ivory/60 text-sm">问题描述</span>
                  <p className="text-ivory mt-1">{order.afterSales.description}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-warm-gold/10">
                <h4 className="text-ivory/80 font-medium mb-4">沟通记录</h4>
                <div className="space-y-4 max-h-80 overflow-y-auto mb-4 p-2">
                  {order.afterSales.messages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        'flex',
                        msg.sender === 'user' ? 'justify-end' : 'justify-start'
                      )}
                    >
                      <div
                        className={cn(
                          'max-w-[75%] px-4 py-3 rounded-2xl',
                          msg.sender === 'user'
                            ? 'bg-warm-gold text-ink rounded-br-md'
                            : 'bg-ink-light text-ivory rounded-bl-md border border-warm-gold/20'
                        )}
                      >
                        <p className="text-sm">{msg.content}</p>
                        <p
                          className={cn(
                            'text-xs mt-1',
                            msg.sender === 'user' ? 'text-ink/60' : 'text-ivory/40'
                          )}
                        >
                          {formatDate(msg.time)}
                        </p>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="输入消息..."
                    className="input-field flex-1"
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={!message.trim() || sending}
                    className="btn-gold px-6 py-3 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2"
                  >
                    {sending ? (
                      <LoadingSpinner size="sm" />
                    ) : (
                      <Send className="w-5 h-5" />
                    )}
                    发送
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="card sticky top-24">
            <h3 className="font-display text-lg font-semibold text-ivory mb-4">订单操作</h3>
            <div className="space-y-3">{renderActions()}</div>
            <div className="mt-6 pt-4 border-t border-warm-gold/10">
              <Link to="/orders" className="text-warm-gold hover:underline text-sm inline-flex items-center gap-1">
                <ChevronLeft className="w-4 h-4" />
                返回订单列表
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

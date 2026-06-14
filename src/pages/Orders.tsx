import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Package, ShoppingBag, MessageCircle, Truck, CheckCircle, RotateCcw, ArrowRight } from 'lucide-react';
import { ordersApi } from '@/lib/api';
import { useUserStore } from '@/store/userStore';
import StatusBadge from '@/components/StatusBadge';
import EmptyState from '@/components/EmptyState';
import LoadingSpinner from '@/components/LoadingSpinner';
import { cn } from '@/lib/utils';
import type { Order, OrderStatus, OrderItem } from '@shared/types';

type TabKey = 'all' | 'pending_making' | 'pending_shipment' | 'delivered' | 'refunding' | 'cancelled';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'pending_making', label: '待制作' },
  { key: 'pending_shipment', label: '待发货' },
  { key: 'delivered', label: '已签收' },
  { key: 'refunding', label: '售后' },
  { key: 'cancelled', label: '已取消' },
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
function normalizeOrder(order: any): Order {
  return {
    ...order,
    status: normalizeStatus(order.status),
    address: order.address || order.shippingAddress,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    items: (order.items || []).map((item: any): OrderItem => ({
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
    })),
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

export default function Orders() {
  const navigate = useNavigate();
  const { user } = useUserStore();
  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const rawOrders = await ordersApi.getOrders(user.id);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const normalizedOrders = rawOrders.map((o: any) => normalizeOrder(o));
      setOrders(normalizedOrders);
    } catch (error) {
      console.error('获取订单列表失败:', error);
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filteredOrders = useMemo(() => {
    if (activeTab === 'all') return orders;
    if (activeTab === 'pending_making') {
      return orders.filter(
        (o) => o.status === 'pending_making' || o.status === 'making'
      );
    }
    if (activeTab === 'pending_shipment') {
      return orders.filter(
        (o) => o.status === 'pending_shipment' || o.status === 'shipped'
      );
    }
    if (activeTab === 'refunding') {
      return orders.filter(
        (o) => o.status === 'refunding' || o.status === 'refunded'
      );
    }
    if (activeTab === 'cancelled') {
      return orders.filter((o) => o.status === 'cancelled');
    }
    return orders.filter((o) => o.status === activeTab);
  }, [orders, activeTab]);

  const getTotalQuantity = (items: OrderItem[]) =>
    items.reduce((sum, item) => sum + item.quantity, 0);

  const handleCardClick = (orderId: string) => {
    navigate(`/orders/${orderId}`);
  };

  const handleAction = async (
    e: React.MouseEvent,
    action: string,
    order: Order
  ) => {
    e.stopPropagation();
    switch (action) {
      case 'cancel':
        if (confirm('确定要取消该订单吗？取消后库存将自动返还。')) {
          try {
            await ordersApi.cancelOrder(order.id);
            fetchOrders();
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
      case 'logistics':
        navigate(`/orders/${order.id}`);
        break;
      case 'confirm':
        if (confirm('确认已收到商品？')) {
          try {
            await ordersApi.updateStatus(order.id, 'delivered');
            fetchOrders();
          } catch (err) {
            console.error('确认收货失败:', err);
          }
        }
        break;
      case 'refund':
        navigate(`/orders/${order.id}`);
        break;
      case 'rebuy':
        navigate('/products');
        break;
      case 'progress':
        navigate(`/orders/${order.id}`);
        break;
      case 'cancel_refund':
        if (confirm('确定要取消售后申请吗？')) {
          try {
            await ordersApi.updateStatus(order.id, 'delivered');
            fetchOrders();
          } catch (err) {
            console.error('取消售后申请失败:', err);
          }
        }
        break;
    }
  };

  const renderActions = (order: Order) => {
    const btnClass = 'btn-outline px-4 py-2 text-sm';
    const primaryBtnClass = 'btn-gold px-4 py-2 text-sm';

    switch (order.status) {
      case 'pending_making':
      case 'making':
        return (
          <>
            <button
              className={btnClass}
              onClick={(e) => handleAction(e, 'cancel', order)}
            >
              取消订单
            </button>
            <button
              className={primaryBtnClass}
              onClick={(e) => handleAction(e, 'contact', order)}
            >
              <MessageCircle className="w-4 h-4 mr-1 inline" />
              联系客服
            </button>
          </>
        );
      case 'pending_shipment':
        return (
          <>
            <button
              className={btnClass}
              onClick={(e) => handleAction(e, 'remind', order)}
            >
              提醒发货
            </button>
            <button
              className={primaryBtnClass}
              onClick={(e) => handleAction(e, 'contact', order)}
            >
              <MessageCircle className="w-4 h-4 mr-1 inline" />
              联系客服
            </button>
          </>
        );
      case 'shipped':
        return (
          <>
            <button
              className={btnClass}
              onClick={(e) => handleAction(e, 'logistics', order)}
            >
              <Truck className="w-4 h-4 mr-1 inline" />
              查看物流
            </button>
            <button
              className={primaryBtnClass}
              onClick={(e) => handleAction(e, 'confirm', order)}
            >
              <CheckCircle className="w-4 h-4 mr-1 inline" />
              确认收货
            </button>
          </>
        );
      case 'delivered':
        return (
          <>
            <button
              className={btnClass}
              onClick={(e) => handleAction(e, 'refund', order)}
            >
              <RotateCcw className="w-4 h-4 mr-1 inline" />
              申请售后
            </button>
            <button
              className={primaryBtnClass}
              onClick={(e) => handleAction(e, 'rebuy', order)}
            >
              <ShoppingBag className="w-4 h-4 mr-1 inline" />
              再次购买
            </button>
          </>
        );
      case 'refunding':
      case 'refunded':
        return (
          <>
            <button
              className={btnClass}
              onClick={(e) => handleAction(e, 'progress', order)}
            >
              查看进度
            </button>
            {order.status === 'refunding' && (
              <button
                className={primaryBtnClass}
                onClick={(e) => handleAction(e, 'cancel_refund', order)}
              >
                取消申请
              </button>
            )}
          </>
        );
      case 'cancelled':
        return (
          <button
            className={primaryBtnClass}
            onClick={(e) => handleAction(e, 'rebuy', order)}
          >
            <ShoppingBag className="w-4 h-4 mr-1 inline" />
            再次购买
          </button>
        );
      default:
        return null;
    }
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
          订单中心
        </h1>
        <p className="text-ivory/60">查看和管理您的所有订单</p>
      </div>

      <div className="flex flex-wrap gap-2 mb-8 p-1 bg-ink-light/50 rounded-xl w-fit">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'px-6 py-2.5 rounded-lg font-medium transition-all duration-300',
              activeTab === tab.key
                ? 'bg-warm-gold text-ink'
                : 'text-ivory/70 hover:text-warm-gold hover:bg-warm-gold/10'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredOrders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="暂无订单"
          description={activeTab === 'all' ? '快去挑选心仪的饰品吧' : '当前分类暂无订单'}
          action={
            <Link to="/products" className="btn-gold inline-flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" />
              去逛逛
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {filteredOrders.map((order) => (
            <div
              key={order.id}
              className="card cursor-pointer group"
              onClick={() => handleCardClick(order.id)}
            >
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-warm-gold/10">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="text-ivory/60 text-sm">订单号：</span>
                  <span className="text-ivory font-medium">{order.orderNo}</span>
                  <span className="text-ivory/40">|</span>
                  <span className="text-ivory/60 text-sm">
                    下单时间：{formatDate(order.createdAt)}
                  </span>
                </div>
                <StatusBadge status={order.status} />
              </div>

              <div className="py-4 space-y-4">
                {order.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-4 hover:bg-warm-gold/5 rounded-lg p-2 -mx-2 transition-colors"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-20 h-20 rounded-lg object-cover border border-warm-gold/20"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-ivory font-medium truncate mb-1">
                        {item.name}
                      </h4>
                      {item.type === 'custom' && (
                        <span className="text-xs px-2 py-0.5 bg-warm-gold/10 text-warm-gold rounded">
                          定制
                        </span>
                      )}
                      <p className="text-ivory/50 text-sm mt-1">
                        单价：¥{item.price.toFixed(2)} × {item.quantity}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-ivory font-semibold">
                        ¥{(item.price * item.quantity).toFixed(2)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-warm-gold/10">
                <div className="text-ivory/60">
                  共 <span className="text-warm-gold font-medium">{getTotalQuantity(order.items)}</span> 件商品
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <div>
                    <span className="text-ivory/60 mr-2">订单总价：</span>
                    <span className="gold-text font-display text-2xl font-bold">
                      ¥{order.totalAmount.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {renderActions(order)}
                    <button
                      className="btn-outline px-4 py-2 text-sm inline-flex items-center gap-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/orders/${order.id}`);
                      }}
                    >
                      查看详情
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

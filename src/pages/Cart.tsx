import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  X,
  Sparkles,
  Package,
  User,
  Phone,
  MapPin,
} from 'lucide-react';
import { useCartStore } from '@/store/cartStore';
import { useUserStore } from '@/store/userStore';
import { ordersApi, type CreateOrderAddress } from '@/lib/api';
import EmptyState from '@/components/EmptyState';
import LoadingSpinner from '@/components/LoadingSpinner';
import type { CartItem } from '@shared/types';

const DISCOUNT_THRESHOLD = 1000;
const DISCOUNT_AMOUNT = 100;
const SHIPPING_FEE = 0;

export default function Cart() {
  const navigate = useNavigate();
  const location = useLocation();
  const { items, loading, cartCount, fetchCart, updateQuantity, removeItem } = useCartStore();
  const { user } = useUserStore();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [address, setAddress] = useState<CreateOrderAddress>({
    name: '',
    phone: '',
    address: '',
  });
  const [addressErrors, setAddressErrors] = useState<Partial<CreateOrderAddress>>({});
  const autoSelectRef = useRef(false);

  useEffect(() => {
    if (user) {
      fetchCart(user.id);
    }
  }, [user, fetchCart]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const shouldAutoSelect = params.get('autoSelect') === '1';
    if (!loading && items.length > 0 && shouldAutoSelect && !autoSelectRef.current) {
      setSelectedIds(new Set(items.map((item) => item.id)));
      autoSelectRef.current = true;
    }
  }, [items, loading, location.search]);

  const toggleSelectAll = () => {
    if (selectedIds.size === items.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map((item) => item.id)));
    }
  };

  const toggleSelect = (itemId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  const handleQuantityChange = async (item: CartItem, newQuantity: number) => {
    if (newQuantity < 1 || !user) return;
    await updateQuantity(user.id, item.id, newQuantity);
  };

  const handleRemoveItem = async (itemId: string) => {
    if (!user) return;
    await removeItem(user.id, itemId);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(itemId);
      return next;
    });
  };

  const handleBatchDelete = async () => {
    if (!user || selectedIds.size === 0) return;
    if (!confirm(`确定删除选中的 ${selectedIds.size} 件商品吗？`)) return;
    for (const id of selectedIds) {
      await removeItem(user.id, id);
    }
    setSelectedIds(new Set());
  };

  const selectedItems = useMemo(
    () => items.filter((item) => selectedIds.has(item.id)),
    [items, selectedIds]
  );

  const totalPrice = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [selectedItems]
  );

  const discount = useMemo(
    () => (totalPrice >= DISCOUNT_THRESHOLD ? DISCOUNT_AMOUNT : 0),
    [totalPrice]
  );

  const finalPrice = useMemo(
    () => Math.max(0, totalPrice - discount + SHIPPING_FEE),
    [totalPrice, discount]
  );

  const validateAddress = (): boolean => {
    const errors: Partial<CreateOrderAddress> = {};
    if (!address.name.trim()) errors.name = '请输入收货人姓名';
    if (!address.phone.trim()) {
      errors.phone = '请输入联系电话';
    } else if (!/^1[3-9]\d{9}$/.test(address.phone.trim())) {
      errors.phone = '请输入正确的手机号';
    }
    if (!address.address.trim()) errors.address = '请输入详细地址';
    setAddressErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCheckout = () => {
    if (!user) {
      alert('请先登录');
      navigate('/login');
      return;
    }
    if (selectedItems.length === 0) {
      alert('请选择要结算的商品');
      return;
    }
    setShowAddressModal(true);
  };

  const handleSubmitOrder = async () => {
    if (!validateAddress() || !user) return;
    setSubmitting(true);
    try {
      const order = await ordersApi.createOrder({
        userId: user.id,
        items: selectedItems.map((item) => ({
          type: item.type,
          productId: item.productId,
          customConfig: item.customConfig,
          name: item.name,
          image: item.image,
          price: item.price,
          quantity: item.quantity,
        })),
        totalAmount: finalPrice,
        address,
      });
      for (const item of selectedItems) {
        await removeItem(user.id, item.id);
      }
      setSelectedIds(new Set());
      setShowAddressModal(false);
      navigate(`/orders/${order.id}`);
    } catch (error) {
      console.error('提交订单失败:', error);
      alert('提交订单失败，请重试');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="py-12 px-6">
        <div className="container max-w-4xl">
          <EmptyState
            icon={ShoppingCart}
            title="购物车空空如也"
            description="去挑选一些心仪的饰品吧"
            action={
              <button
                onClick={() => navigate('/products')}
                className="btn-gold"
              >
                去逛逛
              </button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="py-12 px-6">
      <div className="container max-w-7xl">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <h1 className="font-display text-3xl md:text-4xl font-bold gold-text">
              购物车
            </h1>
            <span className="px-3 py-1 rounded-full bg-warm-gold/20 text-warm-gold text-sm">
              {cartCount} 件商品
            </span>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          <div className="lg:w-2/3 space-y-4">
            <div className="card flex items-center justify-between">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedIds.size === items.length && items.length > 0}
                  onChange={toggleSelectAll}
                  className="w-5 h-5 rounded border-warm-gold/50 text-warm-gold focus:ring-warm-gold bg-ink-light"
                />
                <span className="text-ivory/80">全选</span>
              </label>
              {selectedIds.size > 0 && (
                <button
                  onClick={handleBatchDelete}
                  className="flex items-center gap-2 text-rose-gold hover:text-rose-gold-light transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>删除选中 ({selectedIds.size})</span>
                </button>
              )}
            </div>

            {items.map((item) => (
              <div key={item.id} className="card p-4">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(item.id)}
                      onChange={() => toggleSelect(item.id)}
                      className="w-5 h-5 rounded border-warm-gold/50 text-warm-gold focus:ring-warm-gold bg-ink-light"
                    />
                  </div>

                  <div className="w-24 h-24 sm:w-28 sm:h-28 flex-shrink-0 rounded-lg overflow-hidden bg-ink-light border border-warm-gold/20">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0 flex flex-col">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium text-ivory truncate">
                            {item.name}
                          </h3>
                          {item.type === 'custom' && (
                            <span className="flex-shrink-0 px-2 py-0.5 text-xs rounded bg-gradient-to-r from-rose-gold/20 to-warm-gold/20 text-warm-gold border border-warm-gold/30">
                              <Sparkles className="w-3 h-3 inline mr-1" />
                              定制
                            </span>
                          )}
                        </div>
                        {item.type === 'custom' && item.customConfig && (
                          <p className="text-sm text-ivory/50 truncate">
                            配件: {item.customConfig.accessoryId} | 吊坠:{' '}
                            {item.customConfig.pendantId} | 绳款:{' '}
                            {item.customConfig.ropeId}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => handleRemoveItem(item.id)}
                        className="flex-shrink-0 p-1.5 rounded-lg text-ivory/40 hover:text-rose-gold hover:bg-rose-gold/10 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-auto">
                      <div className="gold-text font-semibold text-lg">
                        ¥{item.price.toFixed(2)}
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="flex items-center border border-warm-gold/30 rounded-lg overflow-hidden">
                          <button
                            onClick={() =>
                              handleQuantityChange(item, item.quantity - 1)
                            }
                            disabled={item.quantity <= 1}
                            className="w-8 h-8 flex items-center justify-center text-ivory/70 hover:bg-warm-gold/10 hover:text-warm-gold transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="w-10 text-center text-ivory font-medium">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              handleQuantityChange(item, item.quantity + 1)
                            }
                            className="w-8 h-8 flex items-center justify-center text-ivory/70 hover:bg-warm-gold/10 hover:text-warm-gold transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="text-ivory/60 text-sm w-20 text-right">
                          小计:
                          <span className="gold-text font-semibold ml-1">
                            ¥{(item.price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:w-1/3">
            <div className="card sticky top-24">
              <h2 className="font-display text-xl font-bold gold-text mb-6 flex items-center gap-2">
                <Package className="w-5 h-5" />
                结算栏
              </h2>

              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-ivory/70">
                  <span>已选商品</span>
                  <span>{selectedItems.length} 件</span>
                </div>
                <div className="flex justify-between text-ivory/70">
                  <span>商品总价</span>
                  <span>¥{totalPrice.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-ivory/70">
                  <span>优惠金额</span>
                  <span className="text-rose-gold">
                    {discount > 0 ? `-¥${discount.toFixed(2)}` : '¥0.00'}
                  </span>
                </div>
                <div className="flex justify-between text-ivory/70">
                  <span>运费</span>
                  <span>
                    {SHIPPING_FEE > 0 ? `¥${SHIPPING_FEE.toFixed(2)}` : '包邮'}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="text-xs text-warm-gold/80 bg-warm-gold/10 rounded px-3 py-2">
                    已享满 {DISCOUNT_THRESHOLD} 减 {DISCOUNT_AMOUNT} 优惠
                  </div>
                )}
              </div>

              <div className="divider-gold mb-6" />

              <div className="flex items-baseline justify-between mb-6">
                <span className="text-lg text-ivory">实付金额</span>
                <span className="font-display text-3xl font-bold gold-text-animated">
                  ¥{finalPrice.toFixed(2)}
                </span>
              </div>

              <button
                onClick={handleCheckout}
                disabled={selectedItems.length === 0}
                className={`w-full btn-gold text-lg py-4 ${
                  selectedItems.length === 0
                    ? 'opacity-50 cursor-not-allowed'
                    : ''
                }`}
              >
                去结算
              </button>

              {selectedItems.length === 0 && (
                <p className="text-center text-ivory/40 text-sm mt-3">
                  请选择要结算的商品
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {showAddressModal && (
        <div className="fixed inset-0 bg-ink/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display text-2xl font-bold gold-text">
                收货地址
              </h3>
              <button
                onClick={() => setShowAddressModal(false)}
                className="w-8 h-8 rounded-full bg-ink-light flex items-center justify-center text-ivory/60 hover:text-ivory hover:bg-ink transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="flex items-center gap-2 text-ivory/80 text-sm mb-2">
                  <User className="w-4 h-4" />
                  收货人姓名
                </label>
                <input
                  type="text"
                  value={address.name}
                  onChange={(e) =>
                    setAddress({ ...address, name: e.target.value })
                  }
                  placeholder="请输入姓名"
                  className={`input-field ${
                    addressErrors.name ? 'border-rose-gold' : ''
                  }`}
                />
                {addressErrors.name && (
                  <p className="text-rose-gold text-xs mt-1">
                    {addressErrors.name}
                  </p>
                )}
              </div>

              <div>
                <label className="flex items-center gap-2 text-ivory/80 text-sm mb-2">
                  <Phone className="w-4 h-4" />
                  联系电话
                </label>
                <input
                  type="tel"
                  value={address.phone}
                  onChange={(e) =>
                    setAddress({ ...address, phone: e.target.value })
                  }
                  placeholder="请输入手机号"
                  className={`input-field ${
                    addressErrors.phone ? 'border-rose-gold' : ''
                  }`}
                />
                {addressErrors.phone && (
                  <p className="text-rose-gold text-xs mt-1">
                    {addressErrors.phone}
                  </p>
                )}
              </div>

              <div>
                <label className="flex items-center gap-2 text-ivory/80 text-sm mb-2">
                  <MapPin className="w-4 h-4" />
                  详细地址
                </label>
                <textarea
                  value={address.address}
                  onChange={(e) =>
                    setAddress({ ...address, address: e.target.value })
                  }
                  placeholder="请输入详细地址"
                  rows={3}
                  className={`input-field resize-none ${
                    addressErrors.address ? 'border-rose-gold' : ''
                  }`}
                />
                {addressErrors.address && (
                  <p className="text-rose-gold text-xs mt-1">
                    {addressErrors.address}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-baseline justify-between mt-6 pt-6 border-t border-warm-gold/20">
              <span className="text-ivory/70">应付金额</span>
              <span className="font-display text-2xl font-bold gold-text-animated">
                ¥{finalPrice.toFixed(2)}
              </span>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowAddressModal(false)}
                className="flex-1 btn-outline"
              >
                取消
              </button>
              <button
                onClick={handleSubmitOrder}
                disabled={submitting}
                className="flex-1 btn-gold flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <LoadingSpinner size="sm" />
                    提交中...
                  </>
                ) : (
                  '提交订单'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, ShoppingCart, Zap, Package, X } from 'lucide-react';
import { partsApi, type CartAddData } from '@/lib/api';
import { useCustomizeStore } from '@/store/customizeStore';
import { useCartStore } from '@/store/cartStore';
import { useUserStore } from '@/store/userStore';
import PartCard from '@/components/PartCard';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';
import type { Part, PartCategory } from '@shared/types';

type TabType = 'accessory' | 'pendant' | 'rope';

const TABS: { key: TabType; label: string }[] = [
  { key: 'accessory', label: '配件' },
  { key: 'pendant', label: '吊坠' },
  { key: 'rope', label: '绳款' },
];

export default function Customize() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabType>('accessory');
  const [parts, setParts] = useState<Part[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [templateName, setTemplateName] = useState('');

  const {
    accessory,
    pendant,
    rope,
    priceDetails,
    totalPrice,
    selectAccessory,
    selectPendant,
    selectRope,
    calculatePrice,
  } = useCustomizeStore();

  const { addToCart } = useCartStore();
  const { user } = useUserStore();

  useEffect(() => {
    const fetchParts = async () => {
      setLoading(true);
      try {
        const data = await partsApi.getParts({ category: activeTab as PartCategory });
        setParts(data);
      } catch (error) {
        console.error('获取部件列表失败:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchParts();
  }, [activeTab]);

  useEffect(() => {
    calculatePrice();
  }, [accessory, pendant, rope, calculatePrice]);

  const handleSelectPart = (part: Part) => {
    switch (activeTab) {
      case 'accessory':
        selectAccessory(accessory?.id === part.id ? null as any : part);
        break;
      case 'pendant':
        selectPendant(pendant?.id === part.id ? null as any : part);
        break;
      case 'rope':
        selectRope(rope?.id === part.id ? null as any : part);
        break;
    }
  };

  const getSelectedPart = (tab: TabType) => {
    switch (tab) {
      case 'accessory':
        return accessory;
      case 'pendant':
        return pendant;
      case 'rope':
        return rope;
    }
  };

  const isPartSelected = (part: Part) => {
    return getSelectedPart(activeTab)?.id === part.id;
  };

  const handleSaveTemplate = () => {
    if (!templateName.trim()) return;
    console.log('保存模板:', templateName);
    setShowSaveModal(false);
    setTemplateName('');
  };

  const handleAddToCart = async (): Promise<boolean> => {
    if (!accessory || !pendant || !rope) {
      alert('请选择完整的配件、吊坠和绳款');
      return false;
    }
    if (!user) {
      if (confirm('请先登录后再购买，是否跳转到登录页？')) {
        navigate('/login');
      }
      return false;
    }

    const cartData: CartAddData = {
      userId: user.id,
      type: 'custom',
      customConfig: {
        accessoryId: accessory.id,
        pendantId: pendant.id,
        ropeId: rope.id,
      },
      name: `定制饰品 - ${accessory.name}/${pendant.name}/${rope.name}`,
      image: pendant.image || accessory.image || rope.image,
      price: totalPrice,
      quantity: 1,
    };

    try {
      await addToCart(cartData);
      alert('已加入购物车');
      return true;
    } catch (error) {
      console.error('加入购物车失败:', error);
      alert('加入购物车失败，请重试');
      return false;
    }
  };

  const handleCheckoutNow = async () => {
    const success = await handleAddToCart();
    if (success) {
      navigate('/cart?autoSelect=1');
    }
  };

  const hasAllParts = accessory && pendant && rope;

  return (
    <div className="min-h-screen py-8 px-6">
      <div className="container">
        <div className="text-center mb-8">
          <h1 className="font-display text-3xl md:text-4xl font-bold gold-text mb-3">
            定制搭配
          </h1>
          <p className="text-ivory/60">选择你喜欢的配件、吊坠和绳款，打造专属饰品</p>
          <div className="divider-gold w-24 mx-auto mt-4" />
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          <div className="lg:w-1/2">
            <div className="showcase-bg spotlight rounded-2xl p-8 border border-warm-gold/20 sticky top-8">
              <div className="relative aspect-square max-w-md mx-auto mb-8">
                <div className="absolute inset-0 flex items-center justify-center">
                  {rope && (
                    <img
                      src={rope.image}
                      alt={rope.name}
                      className="max-w-full max-h-full object-contain absolute animate-float"
                      style={{ zIndex: 1 }}
                    />
                  )}
                  {accessory && (
                    <img
                      src={accessory.image}
                      alt={accessory.name}
                      className="max-w-[70%] max-h-[70%] object-contain absolute animate-float"
                      style={{ zIndex: 2, animationDelay: '0.5s' }}
                    />
                  )}
                  {pendant && (
                    <img
                      src={pendant.image}
                      alt={pendant.name}
                      className="max-w-[60%] max-h-[60%] object-contain absolute animate-float"
                      style={{ zIndex: 3, animationDelay: '1s' }}
                    />
                  )}
                  {!rope && !accessory && !pendant && (
                    <div className="text-center text-ivory/40">
                      <Package className="w-20 h-20 mx-auto mb-4 opacity-50" />
                      <p>请从右侧选择部件</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-3 mb-6">
                {priceDetails?.breakdown.map((item) => (
                  <div
                    key={item.partId}
                    className="flex justify-between items-center py-2 border-b border-warm-gold/10"
                  >
                    <span className="text-ivory/70">{item.partName}</span>
                    <span className="gold-text font-medium">¥{item.price.toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-baseline justify-between pt-4 border-t border-warm-gold/30">
                <span className="text-xl text-ivory">总价</span>
                <span className="font-display text-4xl font-bold gold-text-animated">
                  ¥{totalPrice.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:w-1/2 flex flex-col">
            <div className="flex gap-2 mb-6">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex-1 py-3 px-6 rounded-lg font-medium transition-all duration-300 ${
                    activeTab === tab.key
                      ? 'tab-active'
                      : 'bg-ink-light text-ivory/60 hover:text-ivory hover:bg-ink-light/80'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1">
              {loading ? (
                <div className="flex justify-center py-20">
                  <LoadingSpinner size="lg" />
                </div>
              ) : parts.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {parts.map((part) => (
                    <PartCard
                      key={part.id}
                      part={part}
                      selected={isPartSelected(part)}
                      onSelect={handleSelectPart}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Package}
                  title="暂无部件"
                  description="该分类下暂无可用部件"
                />
              )}
            </div>

            <div className="mt-8 pt-6 border-t border-warm-gold/20">
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => setShowSaveModal(true)}
                  className="flex-1 btn-outline flex items-center justify-center gap-2"
                >
                  <Save className="w-5 h-5" />
                  保存模板
                </button>
                <button
                  onClick={handleAddToCart}
                  disabled={!hasAllParts}
                  className={`flex-1 flex items-center justify-center gap-2 ${
                    hasAllParts ? 'btn-primary' : 'btn-primary opacity-50 cursor-not-allowed'
                  }`}
                >
                  <ShoppingCart className="w-5 h-5" />
                  加入购物车
                </button>
                <button
                  onClick={handleCheckoutNow}
                  disabled={!hasAllParts}
                  className={`flex-1 flex items-center justify-center gap-2 ${
                    hasAllParts ? 'btn-gold' : 'btn-gold opacity-50 cursor-not-allowed'
                  }`}
                >
                  <Zap className="w-5 h-5" />
                  立即定制
                </button>
              </div>
              {!hasAllParts && (
                <p className="text-center text-ivory/40 text-sm mt-3">
                  请选择配件、吊坠和绳款后进行操作
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {showSaveModal && (
        <div className="fixed inset-0 bg-ink/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-md animate-scale-in">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display text-2xl font-bold gold-text">保存模板</h3>
              <button
                onClick={() => setShowSaveModal(false)}
                className="w-8 h-8 rounded-full bg-ink-light flex items-center justify-center text-ivory/60 hover:text-ivory hover:bg-ink transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <input
              type="text"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="请输入模板名称"
              className="input-field mb-6"
              autoFocus
            />

            <div className="flex gap-3">
              <button
                onClick={() => setShowSaveModal(false)}
                className="flex-1 btn-outline"
              >
                取消
              </button>
              <button
                onClick={handleSaveTemplate}
                disabled={!templateName.trim()}
                className={`flex-1 ${
                  templateName.trim() ? 'btn-gold' : 'btn-gold opacity-50 cursor-not-allowed'
                }`}
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

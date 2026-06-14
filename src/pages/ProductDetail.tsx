import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShoppingCart,
  Zap,
  Minus,
  Plus,
  Truck,
  ShieldCheck,
  RefreshCw,
  ChevronLeft,
  Star,
  TrendingUp,
  Package,
  ArrowLeft,
} from 'lucide-react';
import LoadingSpinner from '@/components/LoadingSpinner';
import ProductCard from '@/components/ProductCard';
import { productsApi } from '@/lib/api';
import { useCartStore } from '@/store/cartStore';
import { useUserStore } from '@/store/userStore';
import type { Product } from '@shared/types';
import { cn } from '@/lib/utils';

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedSpecs, setSelectedSpecs] = useState<Record<string, string>>({});
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomPosition, setZoomPosition] = useState({ x: 50, y: 50 });
  const imageRef = useRef<HTMLDivElement>(null);
  const addToCart = useCartStore((s) => s.addToCart);
  const user = useUserStore((s) => s.user);

  useEffect(() => {
    if (id) fetchProduct();
  }, [id]);

  async function fetchProduct() {
    if (!id) return;
    setLoading(true);
    try {
      const data = await productsApi.getProductById(id);
      setProduct(data);
      const initialSpecs: Record<string, string> = {};
      data.specs.forEach((spec) => {
        initialSpecs[spec.name] = spec.value;
      });
      setSelectedSpecs(initialSpecs);
      const allProducts = await productsApi.getProducts({ category: data.category });
      const related = allProducts.filter((p) => p.id !== id).slice(0, 4);
      setRelatedProducts(related);
    } catch (error) {
      console.error('获取商品详情失败:', error);
    } finally {
      setLoading(false);
    }
  }

  const originalPrice = useMemo(() => {
    if (!product) return 0;
    return Math.round(product.price * 1.35);
  }, [product]);

  const discount = useMemo(() => {
    if (!product) return 0;
    return Math.round((1 - product.price / originalPrice) * 100);
  }, [product, originalPrice]);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!imageRef.current) return;
    const rect = imageRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPosition({ x, y });
  }

  function handleQuantityChange(delta: number) {
    if (!product) return;
    const newQty = Math.max(1, Math.min(product.stock, quantity + delta));
    setQuantity(newQty);
  }

  async function handleAddToCart(): Promise<boolean> {
    if (!product) return false;
    if (!user) {
      if (confirm('请先登录后再购买，是否跳转到登录页？')) {
        navigate('/login');
      }
      return false;
    }
    try {
      await addToCart({
        userId: user.id,
        type: 'product',
        productId: product.id,
        name: product.name,
        image: product.images[0],
        price: product.price,
        quantity,
      });
      alert('已加入购物车');
      return true;
    } catch (error) {
      console.error('加入购物车失败:', error);
      alert('加入购物车失败，请重试');
      return false;
    }
  }

  async function handleBuyNow() {
    const success = await handleAddToCart();
    if (success) {
      navigate('/cart?autoSelect=1');
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-ivory/70 mb-4">商品不存在</p>
          <Link to="/products" className="btn-primary inline-block">
            返回商品列表
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4 md:px-8">
      <div className="max-w-7xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-ivory/70 hover:text-warm-gold mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>返回</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          <div className="space-y-4">
            <div
              ref={imageRef}
              className="card relative overflow-hidden aspect-square cursor-zoom-in group"
              onMouseEnter={() => setIsZoomed(true)}
              onMouseLeave={() => setIsZoomed(false)}
              onMouseMove={handleMouseMove}
            >
              <img
                src={product.images[activeImage]}
                alt={product.name}
                className={cn(
                  'w-full h-full object-cover transition-transform duration-500',
                  isZoomed && 'scale-150'
                )}
                style={
                  isZoomed
                    ? { transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%` }
                    : undefined
                }
              />
              {product.isHot && (
                <div className="absolute top-4 left-4 px-4 py-1.5 bg-gradient-to-r from-rose-gold to-rose-gold-dark text-white text-sm font-medium rounded-full shadow-rose">
                  热销爆款
                </div>
              )}
              {discount > 0 && (
                <div className="absolute top-4 right-4 px-3 py-1.5 bg-warm-gold text-ink text-sm font-bold rounded-full">
                  -{discount}%
                </div>
              )}
            </div>

            {product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(idx)}
                    className={cn(
                      'shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all duration-300',
                      activeImage === idx
                        ? 'border-warm-gold shadow-gold scale-105'
                        : 'border-transparent opacity-60 hover:opacity-100 hover:border-warm-gold/40'
                    )}
                  >
                    <img src={img} alt={`${product.name} ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col">
            <h1 className="font-display text-3xl md:text-4xl text-ivory mb-4 leading-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-4 mb-6">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} className="w-4 h-4 fill-warm-gold text-warm-gold" />
                ))}
              </div>
              <span className="text-ivory/50 text-sm">|</span>
              <div className="flex items-center gap-1 text-ivory/70 text-sm">
                <TrendingUp className="w-4 h-4 text-warm-gold" />
                <span>已售 {product.sales}</span>
              </div>
            </div>

            <div className="card mb-6 bg-gradient-to-br from-warm-gold/10 via-rose-gold/5 to-transparent">
              <div className="flex items-baseline gap-4 mb-2">
                <span className="gold-text-animated font-display text-5xl md:text-6xl font-bold">
                  ¥{product.price.toFixed(2)}
                </span>
                {discount > 0 && (
                  <span className="text-ivory/40 line-through text-xl">
                    ¥{originalPrice.toFixed(2)}
                  </span>
                )}
                {discount > 0 && (
                  <span className="px-2 py-0.5 bg-rose-gold/20 text-rose-gold-light text-sm rounded font-medium">
                    省 ¥{(originalPrice - product.price).toFixed(2)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-6 mb-6 text-sm">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-warm-gold" />
                <span className={cn(product.stock > 10 ? 'text-emerald-400' : product.stock > 3 ? 'text-amber-400' : 'text-rose-gold-light')}>
                  {product.stock > 10 ? '库存充足' : product.stock > 3 ? `仅剩 ${product.stock} 件` : `库存紧张 (${product.stock}件)`}
                </span>
              </div>
              <div className="flex items-center gap-1 text-ivory/70">
                <TrendingUp className="w-4 h-4 text-warm-gold" />
                <span>月销 {product.sales}+</span>
              </div>
            </div>

            {product.specs.length > 0 && (
              <div className="space-y-4 mb-6">
                {product.specs.map((spec) => (
                  <div key={spec.name}>
                    <div className="text-sm text-ivory/60 mb-2">{spec.name}</div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => setSelectedSpecs({ ...selectedSpecs, [spec.name]: spec.value })}
                        className={cn(
                          'px-4 py-2 rounded-lg text-sm transition-all duration-300 border',
                          selectedSpecs[spec.name] === spec.value
                            ? 'bg-warm-gold/15 border-warm-gold text-warm-gold shadow-gold'
                            : 'bg-ink-light/50 border-warm-gold/20 text-ivory/70 hover:text-warm-gold hover:border-warm-gold/40'
                        )}
                      >
                        {spec.value}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mb-8">
              <div className="text-sm text-ivory/60 mb-2">购买数量</div>
              <div className="flex items-center gap-0">
                <button
                  onClick={() => handleQuantityChange(-1)}
                  disabled={quantity <= 1}
                  className={cn(
                    'w-11 h-11 rounded-l-lg border border-warm-gold/30 flex items-center justify-center transition-all',
                    quantity <= 1
                      ? 'text-ivory/20 cursor-not-allowed'
                      : 'text-ivory/70 hover:bg-warm-gold/10 hover:text-warm-gold'
                  )}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="w-16 h-11 border-t border-b border-warm-gold/30 flex items-center justify-center text-ivory font-medium bg-ink-light/30">
                  {quantity}
                </div>
                <button
                  onClick={() => handleQuantityChange(1)}
                  disabled={quantity >= product.stock}
                  className={cn(
                    'w-11 h-11 rounded-r-lg border border-warm-gold/30 flex items-center justify-center transition-all',
                    quantity >= product.stock
                      ? 'text-ivory/20 cursor-not-allowed'
                      : 'text-ivory/70 hover:bg-warm-gold/10 hover:text-warm-gold'
                  )}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 mb-8">
              <button
                onClick={handleAddToCart}
                className="flex-1 btn-outline flex items-center justify-center gap-2 py-4 text-base"
              >
                <ShoppingCart className="w-5 h-5" />
                加入购物车
              </button>
              <button
                onClick={handleBuyNow}
                className="flex-1 btn-gold flex items-center justify-center gap-2 py-4 text-base"
              >
                <Zap className="w-5 h-5" />
                立即购买
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="flex flex-col items-center gap-2 p-4 rounded-lg bg-ink-light/30">
                <Truck className="w-6 h-6 text-warm-gold" />
                <span className="text-sm text-ivory/70 text-center">顺丰包邮</span>
              </div>
              <div className="flex flex-col items-center gap-2 p-4 rounded-lg bg-ink-light/30">
                <ShieldCheck className="w-6 h-6 text-warm-gold" />
                <span className="text-sm text-ivory/70 text-center">正品保障</span>
              </div>
              <div className="flex flex-col items-center gap-2 p-4 rounded-lg bg-ink-light/30">
                <RefreshCw className="w-6 h-6 text-warm-gold" />
                <span className="text-sm text-ivory/70 text-center">7天无理由</span>
              </div>
            </div>

            <div className="space-y-3 text-sm text-ivory/60 mb-8">
              <div className="flex gap-2">
                <span className="text-ivory/40 shrink-0">配送信息</span>
                <span>全国顺丰包邮，48小时内发货，预计2-4天送达</span>
              </div>
              <div className="flex gap-2">
                <span className="text-ivory/40 shrink-0">售后服务</span>
                <span>支持7天无理由退换，非人为损坏享受一年质保，终身免费清洗保养</span>
              </div>
            </div>

            <div className="divider-gold mb-6" />

            <div>
              <h3 className="font-display text-lg text-warm-gold mb-4 flex items-center gap-2">
                <span className="w-1 h-5 bg-gradient-to-b from-rose-gold to-warm-gold rounded-full" />
                商品详情
              </h3>
              <p className="text-ivory/70 leading-relaxed">{product.description}</p>
              {product.specs.length > 0 && (
                <div className="mt-6 grid grid-cols-2 gap-3">
                  {product.specs.map((spec) => (
                    <div key={spec.name} className="flex justify-between px-4 py-3 rounded-lg bg-ink-light/30">
                      <span className="text-ivory/50 text-sm">{spec.name}</span>
                      <span className="text-ivory/80 text-sm">{spec.value}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {relatedProducts.length > 0 && (
          <div>
            <h2 className="font-display text-2xl text-warm-gold mb-6 flex items-center gap-3">
              <span className="w-1.5 h-7 bg-gradient-to-b from-rose-gold to-warm-gold rounded-full" />
              相关推荐
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

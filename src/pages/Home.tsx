import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Sparkles, Shield, Truck, Gem } from 'lucide-react';
import { productsApi } from '@/lib/api';
import ProductCard from '@/components/ProductCard';
import LoadingSpinner from '@/components/LoadingSpinner';
import type { Product } from '@shared/types';

const BANNERS = [
  {
    id: 1,
    title: '匠心独运 东方美学',
    subtitle: '传承千年工艺 演绎现代时尚',
    image: 'https://picsum.photos/seed/banner1/1600/700',
  },
  {
    id: 2,
    title: '定制专属 独一无二',
    subtitle: '自由搭配 打造属于你的珍品',
    image: 'https://picsum.photos/seed/banner2/1600/700',
  },
  {
    id: 3,
    title: '臻品甄选 品质保证',
    subtitle: '精选天然材质 严格品控标准',
    image: 'https://picsum.photos/seed/banner3/1600/700',
  },
];

const FEATURES = [
  {
    icon: Sparkles,
    title: '定制专属',
    description: '自由选择配件、吊坠、绳款，打造独一无二的专属饰品',
  },
  {
    icon: Shield,
    title: '品质保证',
    description: '精选天然材质，严格品控标准，每件产品都经过多重检验',
  },
  {
    icon: Truck,
    title: '快速配送',
    description: '下单后48小时内发货，全国顺丰包邮，安全快速送达',
  },
];

export default function Home() {
  const [currentBanner, setCurrentBanner] = useState(0);
  const [hotProducts, setHotProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentBanner((prev) => (prev + 1) % BANNERS.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchHotProducts = async () => {
      try {
        const products = await productsApi.getProducts();
        setHotProducts(products.filter((p) => p.isHot));
      } catch (error) {
        console.error('获取热卖商品失败:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchHotProducts();
  }, []);

  const prevBanner = () => {
    setCurrentBanner((prev) => (prev - 1 + BANNERS.length) % BANNERS.length);
  };

  const nextBanner = () => {
    setCurrentBanner((prev) => (prev + 1) % BANNERS.length);
  };

  return (
    <div className="min-h-screen">
      <section className="relative h-[500px] md:h-[600px] overflow-hidden">
        {BANNERS.map((banner, index) => (
          <div
            key={banner.id}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              index === currentBanner ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <img
              src={banner.image}
              alt={banner.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-transparent" />
            <div className="absolute inset-0 flex items-center">
              <div className="container px-6 md:px-12">
                <div
                  className={`max-w-xl transition-all duration-700 ${
                    index === currentBanner
                      ? 'translate-y-0 opacity-100'
                      : 'translate-y-8 opacity-0'
                  }`}
                >
                  <h1 className="font-display text-4xl md:text-6xl font-bold gold-text-animated mb-4">
                    {banner.title}
                  </h1>
                  <p className="text-xl md:text-2xl text-ivory/80 mb-8">
                    {banner.subtitle}
                  </p>
                  <Link
                    to="/customize"
                    className="btn-gold text-lg px-10 py-4 inline-block"
                  >
                    开始定制
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}

        <button
          onClick={prevBanner}
          className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-ink/50 backdrop-blur-sm border border-warm-gold/30 flex items-center justify-center text-warm-gold hover:bg-warm-gold hover:text-ink transition-all duration-300 z-10"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          onClick={nextBanner}
          className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-ink/50 backdrop-blur-sm border border-warm-gold/30 flex items-center justify-center text-warm-gold hover:bg-warm-gold hover:text-ink transition-all duration-300 z-10"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-10">
          {BANNERS.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentBanner(index)}
              className={`h-2 rounded-full transition-all duration-300 ${
                index === currentBanner
                  ? 'w-8 bg-warm-gold'
                  : 'w-2 bg-ivory/30 hover:bg-ivory/50'
              }`}
            />
          ))}
        </div>
      </section>

      <section className="py-16 px-6">
        <div className="container">
          <div className="text-center mb-12">
            <div className="flex items-center justify-center gap-4 mb-4">
              <Gem className="w-8 h-8 text-warm-gold" />
              <h2 className="font-display text-3xl md:text-4xl font-bold gold-text">
                热卖臻品
              </h2>
              <Gem className="w-8 h-8 text-warm-gold" />
            </div>
            <p className="text-ivory/60">精选热门款式，品质与时尚兼具</p>
            <div className="divider-gold w-32 mx-auto mt-6" />
          </div>

          {loading ? (
            <div className="flex justify-center py-20">
              <LoadingSpinner size="lg" />
            </div>
          ) : hotProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {hotProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 text-ivory/50">
              暂无热卖商品
            </div>
          )}
        </div>
      </section>

      <section className="py-16 px-6 bg-ink-light/50">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="font-display text-3xl md:text-4xl font-bold gold-text mb-4">
              为什么选择我们
            </h2>
            <p className="text-ivory/60">专注东方美学，匠心打造每一件珍品</p>
            <div className="divider-gold w-32 mx-auto mt-6" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="card text-center group hover:animate-pulse-gold"
                >
                  <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-br from-warm-gold/20 to-rose-gold/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                    <Icon className="w-10 h-10 text-warm-gold" />
                  </div>
                  <h3 className="font-display text-2xl font-semibold text-ivory mb-4 group-hover:text-warm-gold transition-colors duration-300">
                    {feature.title}
                  </h3>
                  <p className="text-ivory/60 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-20 px-6 relative overflow-hidden">
        <div className="absolute inset-0 spotlight" />
        <div className="container relative text-center">
          <h2 className="font-display text-3xl md:text-5xl font-bold gold-text-animated mb-6">
            打造专属于你的珍品
          </h2>
          <p className="text-xl text-ivory/70 mb-10 max-w-2xl mx-auto">
            自由选择配件、吊坠和绳款，每一件定制饰品都是独一无二的艺术品
          </p>
          <Link
            to="/customize"
            className="btn-gold text-xl px-12 py-5 inline-block"
          >
            立即开始定制
          </Link>
        </div>
      </section>
    </div>
  );
}

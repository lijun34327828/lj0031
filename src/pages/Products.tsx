import { useState, useEffect, useMemo } from 'react';
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight, PackageSearch } from 'lucide-react';
import ProductCard from '@/components/ProductCard';
import LoadingSpinner from '@/components/LoadingSpinner';
import EmptyState from '@/components/EmptyState';
import { productsApi, type GetProductsParams } from '@/lib/api';
import type { Product } from '@shared/types';
import { cn } from '@/lib/utils';

const CATEGORIES = [
  { key: 'all', label: '全部' },
  { key: 'necklace', label: '项链' },
  { key: 'bracelet', label: '手链' },
  { key: 'earring', label: '耳环' },
  { key: 'ring', label: '戒指' },
  { key: 'set', label: '套装' },
];

const SORT_OPTIONS = [
  { key: 'default', label: '综合' },
  { key: 'sales', label: '销量从高到低' },
  { key: 'price-asc', label: '价格从低到高' },
  { key: 'price-desc', label: '价格从高到低' },
  { key: 'newest', label: '最新上架' },
];

const PAGE_SIZE = 12;

export default function Products() {
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('default');
  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    fetchProducts();
  }, [category, sort, keyword]);

  async function fetchProducts() {
    setLoading(true);
    try {
      const params: GetProductsParams = {
        category: category === 'all' ? undefined : category,
        keyword: keyword || undefined,
        sort,
      };
      const data = await productsApi.getProducts(params);
      setProducts(data);
      setCurrentPage(1);
    } catch (error) {
      console.error('获取商品列表失败:', error);
    } finally {
      setLoading(false);
    }
  }

  const filteredProducts = useMemo(() => {
    let result = products;
    const min = minPrice ? parseFloat(minPrice) : null;
    const max = maxPrice ? parseFloat(maxPrice) : null;
    if (min !== null) {
      result = result.filter((p) => p.price >= min);
    }
    if (max !== null) {
      result = result.filter((p) => p.price <= max);
    }
    return result;
  }, [products, minPrice, maxPrice]);

  const totalPages = Math.ceil(filteredProducts.length / PAGE_SIZE);
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, currentPage]);

  const currentCategoryLabel = CATEGORIES.find((c) => c.key === category)?.label || '全部';

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setKeyword(searchInput.trim());
  }

  function handlePriceFilter() {
    setCurrentPage(1);
  }

  function handleCategoryChange(cat: string) {
    setCategory(cat);
  }

  function handlePageChange(page: number) {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen py-8 px-4 md:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="card mb-6">
          <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center">
            <form onSubmit={handleSearch} className="flex-1">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ivory/40" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="搜索商品名称或描述..."
                  className="input-field pl-12"
                />
              </div>
            </form>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-ivory/70">
                <SlidersHorizontal className="w-5 h-5 text-warm-gold" />
                <span className="text-sm">
                  <span className="font-display text-xl text-warm-gold mr-2">{currentCategoryLabel}</span>
                  共 <span className="text-warm-gold font-semibold">{filteredProducts.length}</span> 件商品
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          <aside className="lg:w-72 shrink-0">
            <div className="card space-y-6 sticky top-4">
              <div>
                <h3 className="font-display text-lg text-warm-gold mb-4 flex items-center gap-2">
                  <span className="w-1 h-5 bg-gradient-to-b from-rose-gold to-warm-gold rounded-full" />
                  商品分类
                </h3>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.key}
                      onClick={() => handleCategoryChange(cat.key)}
                      className={cn(
                        'px-4 py-2 rounded-lg text-sm transition-all duration-300',
                        category === cat.key
                          ? 'bg-gradient-to-r from-rose-gold to-rose-gold-dark text-white shadow-rose'
                          : 'bg-ink-light/50 text-ivory/70 hover:text-warm-gold hover:bg-warm-gold/10 border border-warm-gold/20'
                      )}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divider-gold" />

              <div>
                <h3 className="font-display text-lg text-warm-gold mb-4 flex items-center gap-2">
                  <span className="w-1 h-5 bg-gradient-to-b from-rose-gold to-warm-gold rounded-full" />
                  价格区间
                </h3>
                <div className="flex items-center gap-3">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ivory/40 text-sm">¥</span>
                    <input
                      type="number"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                      onBlur={handlePriceFilter}
                      placeholder="最低"
                      className="input-field pl-8 py-2 text-sm"
                    />
                  </div>
                  <span className="text-ivory/40">—</span>
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ivory/40 text-sm">¥</span>
                    <input
                      type="number"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      onBlur={handlePriceFilter}
                      placeholder="最高"
                      className="input-field pl-8 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="divider-gold" />

              <div>
                <h3 className="font-display text-lg text-warm-gold mb-4 flex items-center gap-2">
                  <span className="w-1 h-5 bg-gradient-to-b from-rose-gold to-warm-gold rounded-full" />
                  排序方式
                </h3>
                <div className="space-y-2">
                  {SORT_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      onClick={() => setSort(opt.key)}
                      className={cn(
                        'w-full text-left px-4 py-2.5 rounded-lg text-sm transition-all duration-300 flex items-center gap-3',
                        sort === opt.key
                          ? 'bg-warm-gold/15 text-warm-gold border border-warm-gold/40'
                          : 'text-ivory/70 hover:bg-ink-light/50 hover:text-ivory'
                      )}
                    >
                      <span
                        className={cn(
                          'w-2 h-2 rounded-full transition-all',
                          sort === opt.key ? 'bg-warm-gold shadow-gold' : 'bg-ivory/20'
                        )}
                      />
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          <main className="flex-1">
            {loading ? (
              <div className="flex items-center justify-center py-24">
                <LoadingSpinner size="lg" />
              </div>
            ) : paginatedProducts.length === 0 ? (
              <EmptyState
                icon={PackageSearch}
                title="暂无相关商品"
                description="尝试调整筛选条件或搜索其他关键词"
              />
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {paginatedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-10">
                    <button
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      className={cn(
                        'p-2 rounded-lg transition-all duration-300',
                        currentPage === 1
                          ? 'text-ivory/20 cursor-not-allowed'
                          : 'text-ivory/70 hover:bg-warm-gold/10 hover:text-warm-gold'
                      )}
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        className={cn(
                          'min-w-10 h-10 rounded-lg font-medium transition-all duration-300',
                          currentPage === page
                            ? 'bg-gradient-to-r from-rose-gold to-rose-gold-dark text-white shadow-rose'
                            : 'text-ivory/70 hover:bg-warm-gold/10 hover:text-warm-gold border border-warm-gold/20'
                        )}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className={cn(
                        'p-2 rounded-lg transition-all duration-300',
                        currentPage === totalPages
                          ? 'text-ivory/20 cursor-not-allowed'
                          : 'text-ivory/70 hover:bg-warm-gold/10 hover:text-warm-gold'
                      )}
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

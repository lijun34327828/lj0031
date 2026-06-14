import { Link } from 'react-router-dom';
import { ShoppingBag, TrendingUp, Package } from 'lucide-react';
import type { Product } from '@shared/types';
import { cn } from '@/lib/utils';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  return (
    <Link
      to={`/products/${product.id}`}
      className={cn(
        'card group cursor-pointer flex flex-col',
        'hover:-translate-y-2 hover:shadow-gold-hover hover:border-warm-gold/60'
      )}
    >
      <div className="relative rounded-lg overflow-hidden mb-4 aspect-square bg-ink-light">
        {product.images[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <ShoppingBag className="w-12 h-12 text-warm-gold/30" />
          </div>
        )}
        {product.isHot && (
          <div className="absolute top-3 left-3 px-3 py-1 bg-gradient-to-r from-rose-gold to-rose-gold-dark text-white text-xs font-medium rounded-full">
            热销
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col">
        <h3 className="font-medium text-ivory text-lg mb-2 line-clamp-1 group-hover:text-warm-gold transition-colors duration-300">
          {product.name}
        </h3>

        <div className="flex items-baseline gap-2 mb-3">
          <span className="text-2xl font-bold gold-text">
            ¥{product.price.toFixed(2)}
          </span>
        </div>

        <div className="flex items-center justify-between text-sm text-ivory/50 mt-auto pt-3 border-t border-warm-gold/10">
          <div className="flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>销量 {product.sales}</span>
          </div>
          <div className="flex items-center gap-1">
            <Package className="w-3.5 h-3.5" />
            <span>库存 {product.stock}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

import { Package, Check } from 'lucide-react';
import type { Part } from '@shared/types';
import { cn } from '@/lib/utils';

interface PartCardProps {
  part: Part;
  selected: boolean;
  onSelect: (part: Part) => void;
}

export default function PartCard({ part, selected, onSelect }: PartCardProps) {
  const inStock = part.stock > 0;

  return (
    <button
      onClick={() => inStock && onSelect(part)}
      disabled={!inStock}
      className={cn(
        'card text-left relative flex flex-col p-4 transition-all duration-300',
        'hover:-translate-y-1',
        selected && 'border-warm-gold border-2 animate-pulse-gold',
        !inStock && 'opacity-50 cursor-not-allowed hover:translate-y-0'
      )}
    >
      {selected && (
        <div className="absolute top-3 right-3 w-6 h-6 bg-warm-gold rounded-full flex items-center justify-center">
          <Check className="w-4 h-4 text-ink" />
        </div>
      )}

      <div className="relative rounded-lg overflow-hidden mb-3 aspect-square bg-ink-light">
        {part.image ? (
          <img
            src={part.image}
            alt={part.name}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-8 h-8 text-warm-gold/30" />
          </div>
        )}
      </div>

      <div className="flex-1">
        <h4 className="font-medium text-ivory mb-1 line-clamp-1">{part.name}</h4>
        <p className="text-xl font-bold gold-text mb-2">¥{part.price.toFixed(2)}</p>
        <div className={cn(
          'text-xs px-2 py-1 rounded-full inline-block',
          inStock
            ? 'bg-green-500/15 text-green-400'
            : 'bg-red-500/15 text-red-400'
        )}>
          {inStock ? `库存 ${part.stock}` : '缺货'}
        </div>
      </div>
    </button>
  );
}

import type { OrderStatus } from '@shared/types';
import { cn } from '@/lib/utils';

interface StatusBadgeProps {
  status: OrderStatus;
}

const statusConfig: Record<OrderStatus, { label: string; className: string }> = {
  pending_making: {
    label: '待制作',
    className: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  },
  making: {
    label: '制作中',
    className: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  },
  pending_shipment: {
    label: '待发货',
    className: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  },
  shipped: {
    label: '已发货',
    className: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  },
  delivered: {
    label: '已签收',
    className: 'bg-green-500/15 text-green-400 border-green-500/30',
  },
  refunding: {
    label: '售后中',
    className: 'bg-red-500/15 text-red-400 border-red-500/30',
  },
  refunded: {
    label: '已退款',
    className: 'bg-gray-500/15 text-gray-400 border-gray-500/30',
  },
  cancelled: {
    label: '已取消',
    className: 'bg-stone-500/15 text-stone-400 border-stone-500/30',
  },
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span
      className={cn(
        'badge-status border',
        config.className
      )}
    >
      {config.label}
    </span>
  );
}

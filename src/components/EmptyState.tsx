import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export default function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn(
      'flex flex-col items-center justify-center text-center py-16 px-4',
      className
    )}>
      <div className="w-20 h-20 rounded-full bg-warm-gold/10 flex items-center justify-center mb-6">
        <Icon className="w-10 h-10 text-warm-gold/60" />
      </div>
      <h3 className="text-xl font-semibold text-warm-gold mb-2">{title}</h3>
      {description && (
        <p className="text-ivory/50 max-w-sm mb-6">{description}</p>
      )}
      {action && (
        <div>{action}</div>
      )}
    </div>
  );
}

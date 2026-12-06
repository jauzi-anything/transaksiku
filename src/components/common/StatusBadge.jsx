import { CheckCircle2, Clock3, XCircle } from 'lucide-react';
import { STATUS } from '@/lib/constants';
import { cn } from '@/lib/utils';

const STYLES = {
  [STATUS.SUCCESS]: { icon: CheckCircle2, className: 'bg-success-soft text-success-text' },
  [STATUS.PENDING]: { icon: Clock3, className: 'bg-warning-soft text-warning-text' },
  [STATUS.FAILED]: { icon: XCircle, className: 'bg-danger-soft text-danger-text' },
};

const StatusBadge = ({ status, className }) => {
  const style = STYLES[status] ?? STYLES[STATUS.PENDING];
  const Icon = style.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold',
        style.className,
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {status}
    </span>
  );
};

export default StatusBadge;

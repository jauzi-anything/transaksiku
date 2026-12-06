import StatusBadge from './StatusBadge';
import { formatIDR, formatTime } from '@/lib/format';
import { STATUS } from '@/lib/constants';
import { cn } from '@/lib/utils';

/** One line of a bank statement: time, counterparty, note, signed amount. */
const TransactionRow = ({ transaction: t }) => {
  const incoming = t.direction === 'in';
  const failed = t.status === STATUS.FAILED;
  return (
    <li className="grid grid-cols-[3rem_1fr_auto] items-baseline gap-x-3 py-3">
      <time dateTime={t.createdAt} className="tabular text-xs text-muted-foreground">
        {formatTime(t.createdAt)}
      </time>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{t.counterpartyName}</p>
        <p className="truncate text-xs text-muted-foreground">
          {t.description}
          {t.bank && t.bank !== t.counterpartyName ? ` · ${t.bank}` : ''}
        </p>
      </div>
      <div className="text-right">
        <p
          className={cn(
            'tabular text-sm font-semibold',
            incoming && !failed && 'text-success-text',
            failed && 'text-muted-foreground line-through',
          )}
        >
          <span className="sr-only">{incoming ? 'Masuk' : 'Keluar'} </span>
          {incoming ? '+' : '−'}
          {formatIDR(t.amount)}
        </p>
        {t.status !== STATUS.SUCCESS && <StatusBadge status={t.status} className="mt-1" />}
      </div>
    </li>
  );
};

export default TransactionRow;

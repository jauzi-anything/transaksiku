import { forwardRef } from 'react';
import { formatNumber, onlyDigits } from '@/lib/format';
import { cn } from '@/lib/utils';

/**
 * Rupiah input that shows thousand separators while typing and reports raw
 * digits. Avoids type="number", which accepts "e", "-", and scroll-wheel
 * changes.
 */
const AmountInput = forwardRef(({ value, onValueChange, className, ...props }, ref) => (
  <div className="relative">
    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
      Rp
    </span>
    <input
      ref={ref}
      inputMode="numeric"
      autoComplete="off"
      value={value ? formatNumber(value) : ''}
      onChange={(e) => onValueChange(onlyDigits(e.target.value).replace(/^0+/, '').slice(0, 12))}
      className={cn(
        'tabular flex h-12 w-full rounded-md border border-input bg-background pl-11 pr-3 text-lg font-semibold ring-offset-background placeholder:font-normal placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 aria-[invalid=true]:border-destructive',
        className,
      )}
      {...props}
    />
  </div>
));
AmountInput.displayName = 'AmountInput';

export default AmountInput;

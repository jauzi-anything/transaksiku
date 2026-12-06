import { cn } from '@/lib/utils';

/** Three ledger lines: the brand mark. */
export const LogoMark = ({ className }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className={cn('h-8 w-8', className)}>
    <rect width="32" height="32" rx="8" className="fill-ink dark:fill-[hsl(229_45%_26%)] dark:stroke-[hsl(226_30%_40%)]" strokeWidth="1" />
    <path
      d="M9 11h14M9 16h9M9 21h14"
      className="stroke-mint"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
);

const Logo = ({ className, markClassName }) => (
  <span className={cn('inline-flex items-center gap-2.5 font-bold tracking-tight', className)}>
    <LogoMark className={markClassName} />
    <span className="text-lg">Transaksiku</span>
  </span>
);

export default Logo;

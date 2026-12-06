import { initials } from '@/lib/format';
import { cn } from '@/lib/utils';

// Muted per-bank tints so a list of recipients is scannable at a glance.
const TINTS = {
  BCA: 'bg-[#E3ECFA] text-[#1F4E9E] dark:bg-[#1B2A45] dark:text-[#9DBCF0]',
  Mandiri: 'bg-[#FDF1D8] text-[#8A5A00] dark:bg-[#3A2E14] dark:text-[#F2C66B]',
  BRI: 'bg-[#E1EEF8] text-[#174F7D] dark:bg-[#17304A] dark:text-[#93C2EA]',
  BNI: 'bg-[#FCE8DD] text-[#9A3F12] dark:bg-[#3D2417] dark:text-[#F0A985]',
  BSI: 'bg-[#DEF3EE] text-[#0B6655] dark:bg-[#123A33] dark:text-[#8ADBC8]',
  'CIMB Niaga': 'bg-[#F8E1E1] text-[#972525] dark:bg-[#3C1C1C] dark:text-[#EE9C9C]',
  Danamon: 'bg-[#FFF0DC] text-[#94530A] dark:bg-[#3B2A15] dark:text-[#F3B978]',
  Permata: 'bg-[#E6F2E4] text-[#2C6B24] dark:bg-[#1F3520] dark:text-[#A5D69C]',
};

const BankAvatar = ({ name, bank, size = 'md', className }) => (
  <span
    aria-hidden="true"
    className={cn(
      'grid shrink-0 place-items-center rounded-full font-semibold',
      size === 'sm' ? 'h-8 w-8 text-[11px]' : 'h-10 w-10 text-xs',
      TINTS[bank] ?? 'bg-muted text-muted-foreground',
      className,
    )}
  >
    {initials(name) || '?'}
  </span>
);

export default BankAvatar;

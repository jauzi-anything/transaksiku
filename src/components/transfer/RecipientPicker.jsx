import { useMemo, useState } from 'react';
import { Search, Star } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import BankAvatar from '@/components/common/BankAvatar';
import { formatAccountNumber } from '@/lib/format';

const RecipientPicker = ({ open, onOpenChange, accounts = [], onSelect }) => {
  const [query, setQuery] = useState('');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return accounts
      .filter((a) =>
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.bank.toLowerCase().includes(q) ||
        a.accountNumber.includes(q.replace(/\s/g, '')),
      )
      .sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite) || a.name.localeCompare(b.name, 'id'));
  }, [accounts, query]);

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setQuery(''); }}>
      <DialogContent className="gap-0 p-0 sm:max-w-md">
        <DialogHeader className="border-b p-5 pb-4">
          <DialogTitle>Pilih rekening tersimpan</DialogTitle>
          <DialogDescription>Favorit tampil paling atas.</DialogDescription>
          <div className="relative pt-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 mt-1 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, bank, atau nomor"
              className="pl-9"
              aria-label="Cari rekening tersimpan"
            />
          </div>
        </DialogHeader>
        <ul className="max-h-[50vh] overflow-y-auto p-2" aria-label="Rekening tersimpan">
          {list.length === 0 && (
            <li className="px-3 py-10 text-center text-sm text-muted-foreground">Tidak ada rekening yang cocok.</li>
          )}
          {list.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => { onSelect(a); onOpenChange(false); setQuery(''); }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-secondary focus-visible:bg-secondary"
              >
                <BankAvatar name={a.name} bank={a.bank} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-sm font-semibold">
                    <span className="truncate">{a.name}</span>
                    {a.isFavorite && <Star className="h-3.5 w-3.5 shrink-0 fill-warning text-warning" aria-label="Favorit" />}
                  </span>
                  <span className="tabular block text-xs text-muted-foreground">
                    {a.bank} · {formatAccountNumber(a.accountNumber)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
};

export default RecipientPicker;

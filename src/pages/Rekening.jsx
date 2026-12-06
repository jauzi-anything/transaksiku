import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookUser, MoreHorizontal, Pencil, Plus, Search, Send, Star, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import BankAvatar from '@/components/common/BankAvatar';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import Field from '@/components/common/Field';
import PageHeader from '@/components/common/PageHeader';
import { useAccounts, useCreateAccount, useDeleteAccounts, useUpdateAccount } from '@/hooks/queries';
import { BANKS } from '@/lib/constants';
import { formatAccountNumber, formatDate, onlyDigits } from '@/lib/format';
import { cn } from '@/lib/utils';

const EMPTY_FORM = { name: '', accountNumber: '', bank: '', isFavorite: false };

const SORTS = {
  favorite: { label: 'Favorit dulu', fn: (a, b) => Number(b.isFavorite) - Number(a.isFavorite) || a.name.localeCompare(b.name, 'id') },
  name: { label: 'Nama A–Z', fn: (a, b) => a.name.localeCompare(b.name, 'id') },
  newest: { label: 'Terbaru ditambahkan', fn: (a, b) => b.createdAt.localeCompare(a.createdAt) },
};

const AccountForm = ({ open, onOpenChange, initial }) => {
  const editing = Boolean(initial?.id);
  const [form, setForm] = useState(initial ?? EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const create = useCreateAccount();
  const update = useUpdateAccount();
  const pending = create.isPending || update.isPending;

  const set = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await update.mutateAsync({ id: initial.id, name: form.name, accountNumber: form.accountNumber, bank: form.bank, isFavorite: form.isFavorite });
        toast.success('Rekening diperbarui');
      } else {
        await create.mutateAsync(form);
        toast.success('Rekening disimpan', { description: form.name.trim() });
      }
      onOpenChange(false);
    } catch (error) {
      if (error.field) setErrors({ [error.field]: error.message });
      else toast.error(error.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !pending && onOpenChange(v)}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} noValidate className="space-y-5">
          <DialogHeader>
            <DialogTitle>{editing ? 'Ubah rekening' : 'Tambah rekening'}</DialogTitle>
            <DialogDescription>
              {editing ? 'Perubahan berlaku untuk transfer berikutnya.' : 'Rekening tersimpan bisa dipilih langsung saat transfer.'}
            </DialogDescription>
          </DialogHeader>

          <Field id="account-bank" label="Bank" error={errors.bank}>
            <Select value={form.bank} onValueChange={set('bank')}>
              <SelectTrigger id="account-bank" aria-invalid={errors.bank ? true : undefined} className={cn(errors.bank && 'border-destructive')}>
                <SelectValue placeholder="Pilih bank" />
              </SelectTrigger>
              <SelectContent>
                {BANKS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Nomor rekening" error={errors.accountNumber}>
            <Input
              inputMode="numeric"
              autoComplete="off"
              value={formatAccountNumber(form.accountNumber)}
              onChange={(e) => set('accountNumber')(onlyDigits(e.target.value).slice(0, 16))}
              placeholder="10–16 digit"
              className={cn('tabular', errors.accountNumber && 'border-destructive')}
            />
          </Field>
          <Field label="Nama pemilik" error={errors.name}>
            <Input
              value={form.name}
              onChange={(e) => set('name')(e.target.value)}
              placeholder="Sesuai nama di bank"
              autoComplete="off"
              className={cn(errors.name && 'border-destructive')}
            />
          </Field>
          <div className="flex items-center gap-2">
            <Checkbox id="account-favorite" checked={form.isFavorite} onCheckedChange={(v) => set('isFavorite')(v === true)} />
            <Label htmlFor="account-favorite" className="font-normal">Tandai sebagai favorit</Label>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>Batal</Button>
            <Button type="submit" disabled={pending}>
              {pending ? 'Menyimpan…' : editing ? 'Simpan perubahan' : 'Simpan rekening'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const FavoriteButton = ({ account, onToggle }) => (
  <Button
    variant="ghost"
    size="icon"
    className="h-11 w-11 md:h-8 md:w-8"
    onClick={() => onToggle(account)}
    aria-pressed={account.isFavorite}
    aria-label={account.isFavorite ? `Hapus ${account.name} dari favorit` : `Jadikan ${account.name} favorit`}
  >
    <Star className={cn(account.isFavorite ? 'fill-warning text-warning' : 'text-muted-foreground')} />
  </Button>
);

const RowMenu = ({ account, onEdit, onDelete }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button variant="ghost" size="icon" className="h-11 w-11 md:h-8 md:w-8" aria-label={`Aksi untuk ${account.name}`}>
        <MoreHorizontal />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem asChild>
        <Link to={`/app/transfer?account=${account.id}`}><Send className="mr-2 h-4 w-4" /> Transfer</Link>
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => onEdit(account)}>
        <Pencil className="mr-2 h-4 w-4" /> Ubah
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => onDelete([account.id])} className="text-destructive focus:text-destructive">
        <Trash2 className="mr-2 h-4 w-4" /> Hapus
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
);

const Rekening = () => {
  const { data: accounts = [], isPending, isError, error, refetch } = useAccounts();
  const updateAccount = useUpdateAccount();
  const deleteAccounts = useDeleteAccounts();

  const [query, setQuery] = useState('');
  const [bank, setBank] = useState('all');
  const [view, setView] = useState('all');
  const [sort, setSort] = useState('favorite');
  const [selected, setSelected] = useState(() => new Set());
  const [formState, setFormState] = useState({ open: false, initial: null, key: 0 });
  const [pendingDelete, setPendingDelete] = useState(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = onlyDigits(q);
    return accounts
      .filter((a) => view === 'all' || a.isFavorite)
      .filter((a) => bank === 'all' || a.bank === bank)
      .filter((a) => !q || a.name.toLowerCase().includes(q) || (digits && a.accountNumber.includes(digits)))
      .sort(SORTS[sort].fn);
  }, [accounts, query, bank, view, sort]);

  // Selection only ever covers rows the user can see, so bulk delete never
  // removes accounts hidden by a filter.
  const visibleIds = visible.map((a) => a.id);
  const selectedVisible = visibleIds.filter((id) => selected.has(id));
  const allSelected = visible.length > 0 && selectedVisible.length === visible.length;
  const someSelected = selectedVisible.length > 0 && !allSelected;
  const favoriteCount = accounts.filter((a) => a.isFavorite).length;
  const filtersActive = query || bank !== 'all' || view !== 'all';

  const toggleOne = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(visibleIds));

  const resetFilters = () => {
    setQuery('');
    setBank('all');
    setView('all');
  };

  const openForm = (initial = null) =>
    setFormState((s) => ({ open: true, initial, key: s.key + 1 }));

  const toggleFavorite = (account) =>
    updateAccount.mutate(
      { id: account.id, isFavorite: !account.isFavorite },
      { onError: (e) => toast.error(e.message) },
    );

  const confirmDelete = async () => {
    const ids = pendingDelete;
    const names = accounts.filter((a) => ids.includes(a.id)).map((a) => a.name);
    try {
      await deleteAccounts.mutateAsync(ids);
      setSelected((prev) => new Set([...prev].filter((id) => !ids.includes(id))));
      toast.success(ids.length === 1 ? `${names[0]} dihapus` : `${ids.length} rekening dihapus`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setPendingDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rekening tersimpan"
        description="Simpan penerima yang sering dikirimi supaya transfer cukup sekali klik."
        actions={<Button onClick={() => openForm()}><Plus /> Tambah rekening</Button>}
      />

      <section aria-label="Daftar rekening" className="overflow-hidden rounded-2xl border bg-card">
        <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
          <div className="inline-flex shrink-0 self-start rounded-lg bg-secondary p-1 text-sm" role="group" aria-label="Tampilkan">
            {[
              ['all', `Semua (${accounts.length})`],
              ['favorite', `Favorit (${favoriteCount})`],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                onClick={() => setView(value)}
                className={cn(
                  'h-10 rounded-md px-3 font-medium transition-colors sm:h-8',
                  view === value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama atau nomor rekening"
              className="pl-9"
              aria-label="Cari rekening"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 lg:flex">
            <Select value={bank} onValueChange={setBank}>
              <SelectTrigger className="lg:w-40" aria-label="Filter bank"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua bank</SelectItem>
                {BANKS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger className="lg:w-48" aria-label="Urutkan"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(SORTS).map(([value, s]) => <SelectItem key={value} value={value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        {selectedVisible.length > 0 && (
          <div className="flex items-center gap-3 border-b bg-secondary/60 px-4 py-2.5 text-sm" role="status">
            <span className="font-medium">{selectedVisible.length} dipilih</span>
            <Button variant="destructive" className="h-10 sm:h-9" onClick={() => setPendingDelete(selectedVisible)}>
              <Trash2 /> Hapus
            </Button>
            <Button variant="ghost" className="h-10 sm:h-9" onClick={() => setSelected(new Set())}>
              <X /> Batal pilih
            </Button>
          </div>
        )}

        {isPending ? (
          <div className="space-y-3 p-4" aria-busy="true">
            {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-12" />)}
          </div>
        ) : isError ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : accounts.length === 0 ? (
          <EmptyState
            icon={BookUser}
            title="Belum ada rekening tersimpan"
            description="Tambahkan rekening teman atau keluarga, atau centang “Simpan penerima” saat transfer."
            action={<Button onClick={() => openForm()}><Plus /> Tambah rekening</Button>}
          />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Search}
            title="Tidak ada rekening yang cocok"
            description="Coba kata kunci lain atau hapus filter."
            action={filtersActive && <Button variant="outline" onClick={resetFilters}>Hapus filter</Button>}
          />
        ) : (
          <>
            {/* Desktop table */}
            <table className="hidden w-full text-sm md:table">
              <thead className="border-b text-left text-xs text-muted-foreground">
                <tr>
                  <th className="w-12 px-4 py-3">
                    <Checkbox
                      checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                      onCheckedChange={toggleAll}
                      aria-label="Pilih semua rekening yang tampil"
                    />
                  </th>
                  <th className="px-2 py-3 font-medium">Nama</th>
                  <th className="px-4 py-3 font-medium">Nomor rekening</th>
                  <th className="hidden px-4 py-3 font-medium lg:table-cell">Ditambahkan</th>
                  <th className="px-4 py-3 text-right font-medium"><span className="sr-only">Aksi</span></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {visible.map((a) => (
                  <tr key={a.id} className={cn('transition-colors hover:bg-muted/40', selected.has(a.id) && 'bg-secondary/50')}>
                    <td className="px-4 py-3">
                      <Checkbox checked={selected.has(a.id)} onCheckedChange={() => toggleOne(a.id)} aria-label={`Pilih ${a.name}`} />
                    </td>
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-3">
                        <BankAvatar name={a.name} bank={a.bank} size="sm" />
                        <span className="font-semibold">{a.name}</span>
                      </div>
                    </td>
                    <td className="tabular px-4 py-3">
                      <span className="text-muted-foreground">{a.bank}</span> · {formatAccountNumber(a.accountNumber)}
                    </td>
                    <td className="hidden px-4 py-3 text-muted-foreground lg:table-cell">{formatDate(a.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button asChild variant="outline" size="sm" className="h-8">
                          <Link to={`/app/transfer?account=${a.id}`} aria-label={`Transfer ke ${a.name}`}><Send /> Transfer</Link>
                        </Button>
                        <FavoriteButton account={a} onToggle={toggleFavorite} />
                        <RowMenu account={a} onEdit={openForm} onDelete={setPendingDelete} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile list */}
            <ul className="divide-y md:hidden">
              {visible.map((a) => (
                <li key={a.id} className={cn('flex items-center gap-1 py-1 pl-4 pr-2', selected.has(a.id) && 'bg-secondary/50')}>
                  <Checkbox
                    checked={selected.has(a.id)}
                    onCheckedChange={() => toggleOne(a.id)}
                    aria-label={`Pilih ${a.name}`}
                    className="relative mr-2 h-5 w-5 after:absolute after:-inset-3 after:content-['']"
                  />
                  <Link
                    to={`/app/transfer?account=${a.id}`}
                    className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-md"
                    aria-label={`Transfer ke ${a.name}, ${a.bank} ${formatAccountNumber(a.accountNumber)}`}
                  >
                    <BankAvatar name={a.name} bank={a.bank} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{a.name}</span>
                      <span className="tabular block truncate text-xs text-muted-foreground">{a.bank} · {formatAccountNumber(a.accountNumber)}</span>
                    </span>
                  </Link>
                  <FavoriteButton account={a} onToggle={toggleFavorite} />
                  <RowMenu account={a} onEdit={openForm} onDelete={setPendingDelete} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <AccountForm
        key={formState.key}
        open={formState.open}
        initial={formState.initial}
        onOpenChange={(open) => setFormState((s) => ({ ...s, open }))}
      />

      <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingDelete?.length > 1 ? `Hapus ${pendingDelete.length} rekening?` : 'Hapus rekening ini?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Riwayat transaksi tetap tersimpan. Kamu hanya perlu mengisi ulang nomor rekening saat transfer berikutnya.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteAccounts.isPending}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); confirmDelete(); }}
              disabled={deleteAccounts.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteAccounts.isPending ? 'Menghapus…' : 'Hapus'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Rekening;

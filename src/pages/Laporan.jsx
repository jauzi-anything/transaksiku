import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  ArrowDownLeft,
  ArrowUpDown,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSearch,
  Repeat2,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import AmountInput from '@/components/common/AmountInput';
import ChartTooltip from '@/components/common/ChartTooltip';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import Field from '@/components/common/Field';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import { useTransactions } from '@/hooks/queries';
import { useChartTheme } from '@/hooks/useChartTheme';
import { dailySpending, sumIn, sumOut } from '@/lib/aggregate';
import { STATUS, STATUS_LIST } from '@/lib/constants';
import { downloadCsv } from '@/lib/csv';
import {
  formatAccountNumber,
  formatCompact,
  formatDate,
  formatDateTime,
  formatIDR,
  fromLocalDate,
  onlyDigits,
  toLocalDate,
} from '@/lib/format';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 15;

const RANGES = {
  '7d': 'Tujuh hari terakhir',
  '30d': '30 hari terakhir',
  month: 'Bulan ini',
  lastmonth: 'Bulan lalu',
  all: 'Semua waktu',
  custom: 'Pilih tanggal',
};

const DEFAULTS = { q: '', range: '30d', from: '', to: '', status: 'all', dir: 'all', bank: 'all', min: '', max: '', sort: 'date-desc', page: '1' };

const rangeBounds = (range, from, to, earliest) => {
  const today = new Date();
  const start = new Date(today);
  switch (range) {
    case '7d':
      start.setDate(today.getDate() - 6);
      return [toLocalDate(start), toLocalDate(today)];
    case '30d':
      start.setDate(today.getDate() - 29);
      return [toLocalDate(start), toLocalDate(today)];
    case 'month':
      return [toLocalDate(new Date(today.getFullYear(), today.getMonth(), 1)), toLocalDate(today)];
    case 'lastmonth':
      return [
        toLocalDate(new Date(today.getFullYear(), today.getMonth() - 1, 1)),
        toLocalDate(new Date(today.getFullYear(), today.getMonth(), 0)),
      ];
    case 'custom':
      return [from || earliest, to || toLocalDate(today)];
    default:
      return [earliest, toLocalDate(today)];
  }
};

/** Filters live in the URL so a filtered report can be bookmarked or shared. */
const useFilters = () => {
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(Object.entries(DEFAULTS).map(([k, v]) => [k, params.get(k) ?? v]));
  const setFilters = (changes) => {
    const next = { ...filters, ...changes };
    if (!('page' in changes)) next.page = '1';
    const clean = Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== DEFAULTS[k] && v !== ''));
    setParams(clean, { replace: true });
  };
  const reset = () => setParams({}, { replace: true });
  return [filters, setFilters, reset];
};

const SortButton = ({ label, active, direction, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={cn('-mx-1 inline-flex min-h-9 items-center gap-1 rounded px-1 font-medium hover:text-foreground', active && 'text-foreground')}
  >
    {label}
    <ArrowUpDown className={cn('h-3.5 w-3.5', !active && 'opacity-40')} aria-hidden="true" />
    {active && <span className="sr-only">diurutkan {direction === 'asc' ? 'naik' : 'turun'}</span>}
  </button>
);

const DetailSheet = ({ transaction: t, onOpenChange }) => (
  <Sheet open={Boolean(t)} onOpenChange={onOpenChange}>
    <SheetContent className="w-full sm:max-w-md">
      {t && (
        <>
          <SheetHeader className="text-left">
            <SheetTitle>{t.direction === 'in' ? 'Dana masuk' : t.type}</SheetTitle>
            <SheetDescription>{formatDateTime(t.createdAt)} WIB</SheetDescription>
          </SheetHeader>
          <div className="mt-6 rounded-xl bg-secondary/60 p-5">
            <p className="text-sm text-muted-foreground">{t.direction === 'in' ? 'Dari' : 'Ke'} {t.counterpartyName}</p>
            <p className={cn('tabular mt-1 text-3xl font-extrabold tracking-tight', t.direction === 'in' && 'text-success-text')}>
              {t.direction === 'in' ? '+' : '−'}{formatIDR(t.amount)}
            </p>
            <StatusBadge status={t.status} className="mt-3" />
          </div>
          <dl className="mt-6 space-y-3 text-sm">
            {[
              ['Nomor referensi', t.id],
              ['Jenis', t.type],
              [t.direction === 'in' ? 'Pengirim' : 'Penerima', t.counterpartyName],
              ['Bank / layanan', t.bank],
              t.accountNumber && ['Nomor rekening', formatAccountNumber(t.accountNumber)],
              ['Catatan', t.description],
              t.direction === 'out' && ['Biaya admin', t.fee ? formatIDR(t.fee) : 'Gratis'],
              t.direction === 'out' && ['Total didebit', formatIDR(t.amount + t.fee)],
            ]
              .filter(Boolean)
              .map(([label, value]) => (
                <div key={label} className="flex justify-between gap-6 border-b pb-3">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="tabular text-right font-medium">{value}</dd>
                </div>
              ))}
          </dl>
          {t.status === STATUS.FAILED && (
            <p className="mt-6 rounded-lg bg-danger-soft p-3 text-sm text-danger-text">
              Transaksi gagal dan saldo tidak terpotong. Ulangi transfer bila masih diperlukan.
            </p>
          )}
          {t.status === STATUS.PENDING && (
            <p className="mt-6 rounded-lg bg-warning-soft p-3 text-sm text-warning-text">
              Masih diproses bank tujuan. Saldo sudah ditahan dan akan kembali bila transfer gagal.
            </p>
          )}
          {t.direction === 'out' && t.type === 'Transfer' && t.accountNumber && (
            <Button asChild size="lg" className="mt-6 w-full">
              <Link
                to={`/app/transfer?${new URLSearchParams({
                  to: t.accountNumber,
                  bank: t.bank,
                  name: t.counterpartyName,
                  amount: String(t.amount),
                })}`}
              >
                <Repeat2 /> {t.status === STATUS.FAILED ? 'Ulangi transfer' : 'Kirim lagi'}
              </Link>
            </Button>
          )}
        </>
      )}
    </SheetContent>
  </Sheet>
);

const Laporan = () => {
  const { data: transactions = [], isPending, isError, error, refetch } = useTransactions();
  const [filters, setFilters, resetFilters] = useFilters();
  const [showAdvanced, setShowAdvanced] = useState(
    () => filters.bank !== 'all' || Boolean(filters.min) || Boolean(filters.max),
  );
  const [detail, setDetail] = useState(null);
  const colors = useChartTheme();

  const earliest = transactions.length
    ? toLocalDate(new Date(transactions[transactions.length - 1].createdAt))
    : toLocalDate();
  const [from, to] = rangeBounds(filters.range, filters.from, filters.to, earliest);
  const dateError = from > to ? 'Tanggal mulai harus sebelum tanggal akhir' : '';
  const min = Number(filters.min) || 0;
  const max = Number(filters.max) || 0;
  const amountError = min && max && min > max ? 'Nominal minimum lebih besar dari maksimum' : '';

  const counterpartyBanks = useMemo(
    () => [...new Set(transactions.map((t) => t.bank))].sort((a, b) => a.localeCompare(b, 'id')),
    [transactions],
  );

  const filtered = useMemo(() => {
    if (dateError || amountError) return [];
    const q = filters.q.trim().toLowerCase();
    const digits = onlyDigits(q);
    const list = transactions.filter((t) => {
      const day = toLocalDate(new Date(t.createdAt));
      if (day < from || day > to) return false;
      if (filters.status !== 'all' && t.status !== filters.status) return false;
      if (filters.dir !== 'all' && t.direction !== filters.dir) return false;
      if (filters.bank !== 'all' && t.bank !== filters.bank) return false;
      if (min && t.amount < min) return false;
      if (max && t.amount > max) return false;
      if (q) {
        const hay = `${t.counterpartyName} ${t.description} ${t.id}`.toLowerCase();
        if (!hay.includes(q) && !(digits.length >= 4 && t.accountNumber.includes(digits))) return false;
      }
      return true;
    });
    const [key, direction] = filters.sort.split('-');
    const factor = direction === 'asc' ? 1 : -1;
    return list.sort((a, b) =>
      key === 'amount' ? (a.amount - b.amount) * factor : a.createdAt.localeCompare(b.createdAt) * factor,
    );
  }, [transactions, filters, from, to, min, max, dateError, amountError]);

  const chartData = useMemo(() => (dateError ? [] : dailySpending(filtered, from, to)), [filtered, from, to, dateError]);

  const totalOut = sumOut(filtered);
  const totalIn = sumIn(filtered);
  const failedCount = filtered.filter((t) => t.status === STATUS.FAILED).length;

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number(filters.page) || 1), pageCount);
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const [sortKey, sortDir] = filters.sort.split('-');

  const toggleSort = (key) =>
    setFilters({ sort: sortKey === key && sortDir === 'desc' ? `${key}-asc` : `${key}-desc` });

  const exportCsv = () => {
    const rows = [
      ['Nomor referensi', 'Tanggal', 'Waktu', 'Arah', 'Jenis', 'Pihak lain', 'Bank/layanan', 'Nomor rekening', 'Nominal', 'Biaya admin', 'Status', 'Catatan'],
      ...filtered.map((t) => {
        const d = new Date(t.createdAt);
        return [
          t.id,
          toLocalDate(d),
          d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          t.direction === 'in' ? 'Masuk' : 'Keluar',
          t.type,
          t.counterpartyName,
          t.bank,
          t.accountNumber,
          t.amount,
          t.fee,
          t.status,
          t.description,
        ];
      }),
    ];
    downloadCsv(`transaksiku-demo-${from}_${to}.csv`, rows);
    toast.success(`${filtered.length} transaksi diekspor`);
  };

  const periodLabel =
    filters.range === 'custom' || filters.range === 'all'
      ? `${formatDate(fromLocalDate(from))} – ${formatDate(fromLocalDate(to))}`
      : RANGES[filters.range];

  const activeFilterCount = [
    filters.q,
    filters.status !== 'all',
    filters.dir !== 'all',
    filters.bank !== 'all',
    filters.min,
    filters.max,
    filters.range !== DEFAULTS.range,
  ].filter(Boolean).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan"
        description="Telusuri riwayat transaksi, lalu ekspor hasil filter ke CSV untuk dicatat di spreadsheet."
        actions={
          <Button onClick={exportCsv} disabled={filtered.length === 0 || isPending}>
            <Download /> Ekspor CSV
          </Button>
        }
      />

      <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,11rem))]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                value={filters.q}
                onChange={(e) => setFilters({ q: e.target.value })}
                placeholder="Cari nama, catatan, atau nomor referensi"
                className="pl-9"
                aria-label="Cari transaksi"
              />
            </div>
            <Select value={filters.range} onValueChange={(range) => setFilters({ range })}>
              <SelectTrigger aria-label="Periode"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(RANGES).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filters.status} onValueChange={(status) => setFilters({ status })}>
              <SelectTrigger aria-label="Status"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua status</SelectItem>
                {STATUS_LIST.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filters.dir} onValueChange={(dir) => setFilters({ dir })}>
              <SelectTrigger aria-label="Arah transaksi"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Masuk dan keluar</SelectItem>
                <SelectItem value="out">Hanya keluar</SelectItem>
                <SelectItem value="in">Hanya masuk</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {filters.range === 'custom' && (
            <div className="grid gap-3 sm:grid-cols-2 md:max-w-md">
              <Field label="Dari tanggal" error={dateError}>
                <Input type="date" value={filters.from || from} max={toLocalDate()} onChange={(e) => setFilters({ from: e.target.value })} />
              </Field>
              <Field label="Sampai tanggal">
                <Input type="date" value={filters.to || to} max={toLocalDate()} onChange={(e) => setFilters({ to: e.target.value })} />
              </Field>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="ghost"
              className="-ml-3 h-11"
              onClick={() => setShowAdvanced((v) => !v)}
              aria-expanded={showAdvanced}
              aria-controls="advanced-filters"
            >
              <SlidersHorizontal /> Filter lanjutan
              <ChevronDown className={cn('transition-transform', showAdvanced && 'rotate-180')} />
            </Button>
            {activeFilterCount > 0 && (
              <Button variant="ghost" className="h-11 text-muted-foreground" onClick={resetFilters}>
                Reset filter ({activeFilterCount})
              </Button>
            )}
          </div>

          {showAdvanced && (
            <div id="advanced-filters" className="grid gap-3 pb-1 sm:grid-cols-3">
              <Field id="filter-bank" label="Bank atau layanan">
                <Select value={filters.bank} onValueChange={(bank) => setFilters({ bank })}>
                  <SelectTrigger id="filter-bank"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua</SelectItem>
                    {counterpartyBanks.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Nominal minimum" error={amountError}>
                <AmountInput value={filters.min} onValueChange={(v) => setFilters({ min: v })} placeholder="0" className="h-10 text-sm" />
              </Field>
              <Field label="Nominal maksimum">
                <AmountInput value={filters.max} onValueChange={(v) => setFilters({ max: v })} placeholder="Tanpa batas" className="h-10 text-sm" />
              </Field>
            </div>
          )}
      </div>

      {isPending ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <>
          <section aria-labelledby="statement-title" className="overflow-hidden rounded-2xl border bg-card">
            <div className="px-4 pb-4 pt-5 sm:px-6">
              <h2 id="statement-title" className="text-lg font-bold tracking-tight">
                {periodLabel}
              </h2>
              <p className="tabular mt-1 text-sm text-muted-foreground">
                {filtered.length} transaksi
                <span aria-hidden="true"> · </span>
                keluar <span className="font-semibold text-foreground">{formatIDR(totalOut)}</span>
                <span aria-hidden="true"> · </span>
                masuk <span className="font-semibold text-foreground">{formatIDR(totalIn)}</span>
                {failedCount > 0 && (
                  <>
                    <span aria-hidden="true"> · </span>
                    {failedCount} gagal, tidak dihitung
                  </>
                )}
              </p>

              {filtered.length > 0 && (
                <div
                  className="mt-4 h-36"
                  role="img"
                  aria-label={`Grafik pengeluaran harian ${periodLabel}. Total keluar ${formatIDR(totalOut)}, termasuk biaya admin.`}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ left: -14, right: 0, top: 4 }}>
                      <CartesianGrid vertical={false} stroke={colors.grid} />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(d) => formatDate(fromLocalDate(d), { year: undefined })}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={24}
                        tick={{ fill: colors.axis, fontSize: 11 }}
                      />
                      <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} width={58} tick={{ fill: colors.axis, fontSize: 11 }} />
                      <Tooltip
                        cursor={{ fill: colors.cursor }}
                        content={<ChartTooltip labelFormatter={(d) => formatDate(fromLocalDate(d), { weekday: 'long' })} />}
                      />
                      <Bar dataKey="keluar" name="Keluar" fill={colors.out} radius={[2, 2, 0, 0]} maxBarSize={14} isAnimationActive={colors.animate} animationDuration={500} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t px-4 py-3 sm:px-6">
              <h3 className="text-sm font-semibold">Riwayat transaksi</h3>
              {filtered.length > 0 && (
                <p className="tabular text-xs text-muted-foreground">
                  {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} dari {filtered.length}
                </p>
              )}
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                icon={FileSearch}
                title={dateError || amountError || 'Tidak ada transaksi di filter ini'}
                description={dateError || amountError ? 'Perbaiki filter untuk melihat hasil.' : 'Ubah periode atau hapus beberapa filter.'}
                action={activeFilterCount > 0 && <Button variant="outline" onClick={resetFilters}>Reset filter</Button>}
              />
            ) : (
              <>
                {/* Mobile list: amount and status stay visible without sideways scrolling. */}
                <ul className="divide-y md:hidden">
                  {pageRows.map((t) => {
                    const incoming = t.direction === 'in';
                    return (
                      <li key={t.id}>
                        <button type="button" onClick={() => setDetail(t)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/40">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">{t.counterpartyName}</span>
                            <span className="tabular block truncate text-xs text-muted-foreground">
                              {formatDate(t.createdAt)} · {t.description}
                            </span>
                          </span>
                          <span className="text-right">
                            <span className={cn('tabular block text-sm font-semibold', incoming && 'text-success-text', t.status === STATUS.FAILED && 'text-muted-foreground line-through')}>
                              {incoming ? '+' : '−'}{formatIDR(t.amount)}
                            </span>
                            {t.status !== STATUS.SUCCESS && <StatusBadge status={t.status} className="mt-1" />}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-sm">
                    <thead className="border-y text-left text-xs text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3" aria-sort={sortKey === 'date' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                          <SortButton label="Tanggal" active={sortKey === 'date'} direction={sortDir} onClick={() => toggleSort('date')} />
                        </th>
                        <th className="px-4 py-3 font-medium">Pihak lain</th>
                        <th className="hidden px-4 py-3 font-medium lg:table-cell">Catatan</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 text-right" aria-sort={sortKey === 'amount' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
                          <SortButton label="Nominal" active={sortKey === 'amount'} direction={sortDir} onClick={() => toggleSort('amount')} />
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {pageRows.map((t) => {
                        const incoming = t.direction === 'in';
                        return (
                          <tr
                            key={t.id}
                            className="cursor-pointer transition-colors hover:bg-muted/40"
                            onClick={() => setDetail(t)}
                          >
                            <td className="tabular whitespace-nowrap px-4 py-3 text-muted-foreground">
                              {formatDate(t.createdAt)}
                            </td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                className="flex items-center gap-2 text-left font-semibold hover:underline"
                                onClick={(e) => { e.stopPropagation(); setDetail(t); }}
                              >
                                {incoming
                                  ? <ArrowDownLeft className="h-4 w-4 shrink-0 text-success-text" aria-label="Masuk" />
                                  : <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-label="Keluar" />}
                                <span className="max-w-[14rem] truncate">{t.counterpartyName}</span>
                              </button>
                              <p className="pl-6 text-xs text-muted-foreground">{t.type} · {t.bank}</p>
                            </td>
                            <td className="hidden max-w-[16rem] truncate px-4 py-3 text-muted-foreground lg:table-cell">{t.description}</td>
                            <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                            <td
                              className={cn(
                                'tabular whitespace-nowrap px-4 py-3 text-right font-semibold',
                                incoming && 'text-success-text',
                                t.status === STATUS.FAILED && 'text-muted-foreground line-through',
                              )}
                            >
                              {incoming ? '+' : '−'}{formatIDR(t.amount)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {pageCount > 1 && (
                  <nav className="flex items-center justify-between border-t px-4 py-3" aria-label="Halaman">
                    <Button variant="outline" className="h-11" onClick={() => setFilters({ page: String(page - 1) })} disabled={page === 1} aria-label="Halaman sebelumnya">
                      <ChevronLeft /> <span className="hidden sm:inline">Sebelumnya</span>
                    </Button>
                    <span className="tabular text-sm text-muted-foreground">Halaman {page} dari {pageCount}</span>
                    <Button variant="outline" className="h-11" onClick={() => setFilters({ page: String(page + 1) })} disabled={page === pageCount} aria-label="Halaman berikutnya">
                      <span className="hidden sm:inline">Berikutnya</span> <ChevronRight />
                    </Button>
                  </nav>
                )}
              </>
            )}
          </section>
        </>
      )}

      <DetailSheet transaction={detail} onOpenChange={(open) => !open && setDetail(null)} />
    </div>
  );
};

export default Laporan;

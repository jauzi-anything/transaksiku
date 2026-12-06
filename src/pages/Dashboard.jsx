import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, Eye, EyeOff, Inbox, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import BankAvatar from '@/components/common/BankAvatar';
import ChartTooltip from '@/components/common/ChartTooltip';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import TransactionRow from '@/components/common/TransactionRow';
import { useProfile, useTransactions } from '@/hooks/queries';
import { useChartTheme } from '@/hooks/useChartTheme';
import {
  groupByDay,
  inMonth,
  monthlyCashflow,
  previousMonthDate,
  statusCounts,
  sumIn,
  sumOut,
  topRecipients,
} from '@/lib/aggregate';
import { STATUS } from '@/lib/constants';
import { formatCompact, formatDate, formatIDR, formatRelativeDay, formatAccountNumber, percentChange } from '@/lib/format';
import { cn } from '@/lib/utils';

const HIDE_KEY = 'transaksiku:hide-balance';
const LEDGER_DAYS = 5;

/* ---------- Balance slip: ink header, tear line, paper stub ---------- */

const MonthStub = ({ transactions, hidden }) => {
  const now = new Date();
  const day = now.getDate();
  const thisMonth = inMonth(transactions, now);
  // Same number of days last month, so the comparison is fair on the 6th.
  const prevDate = previousMonthDate(now);
  const prevSamePeriod = inMonth(transactions, prevDate).filter((t) => new Date(t.createdAt).getDate() <= day);
  const spending = sumOut(thisMonth);
  const income = sumIn(thisMonth);
  const prevSpending = sumOut(prevSamePeriod);
  const change = percentChange(spending, prevSpending);
  const monthName = now.toLocaleDateString('id-ID', { month: 'long' });
  const prevName = prevDate.toLocaleDateString('id-ID', { month: 'short' });
  const mask = (v) => (hidden ? 'Rp •••••' : formatIDR(v));

  let comparison = `Belum ada data 1–${day} ${prevName}`;
  if (change != null && Number.isFinite(change)) {
    const pct = Math.abs(change).toFixed(0);
    comparison =
      change <= 0
        ? `${pct}% lebih sedikit dari 1–${day} ${prevName}`
        : `${pct}% lebih banyak dari 1–${day} ${prevName}`;
  }

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 px-6 pb-6 pt-2 sm:grid-cols-[1.4fr_1fr_1fr] sm:px-7">
      <div className="col-span-2 sm:col-span-1">
        <dt className="text-sm text-muted-foreground">Keluar bulan {monthName}</dt>
        <dd className="tabular mt-0.5 text-xl font-bold">{mask(spending)}</dd>
        <dd className="mt-0.5 text-xs text-muted-foreground">{comparison}</dd>
      </div>
      <div>
        <dt className="text-sm text-muted-foreground">Masuk</dt>
        <dd className="tabular mt-0.5 text-lg font-semibold">{mask(income)}</dd>
      </div>
      <div>
        <dt className="text-sm text-muted-foreground">Keluar 1–{day} {prevName}</dt>
        <dd className="tabular mt-0.5 text-lg font-semibold">{mask(prevSpending)}</dd>
      </div>
    </dl>
  );
};

const BalanceSlip = ({ profile, transactions }) => {
  const [hidden, setHidden] = useState(() => localStorage.getItem(HIDE_KEY) === '1');
  const toggle = () => {
    setHidden((v) => {
      localStorage.setItem(HIDE_KEY, v ? '0' : '1');
      return !v;
    });
  };

  return (
    <section
      aria-labelledby="balance-label"
      className="overflow-hidden rounded-2xl drop-shadow-[0_18px_28px_hsl(var(--ink)/0.16)]"
    >
      <div className="bg-ink px-6 pb-7 pt-6 text-ink-foreground sm:px-7">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p id="balance-label" className="text-sm text-ink-muted">Saldo tersedia</p>
            <p className="tabular mt-1 text-[2.25rem] font-extrabold leading-none tracking-[-0.02em] sm:text-[3rem]">
              {hidden ? 'Rp ••••••••' : formatIDR(profile.balance)}
            </p>
            <p className="tabular mt-3 text-sm text-ink-muted">
              {profile.bank} {hidden ? `•••• ${profile.accountNumber.slice(-4)}` : formatAccountNumber(profile.accountNumber)} · {profile.name}
            </p>
          </div>
          <button
            type="button"
            onClick={toggle}
            className="-mr-2 -mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/10 hover:text-ink-foreground focus-visible:ring-offset-ink"
            aria-label={hidden ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
            aria-pressed={hidden}
          >
            {hidden ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-x-1 gap-y-2">
          <Button asChild size="lg" className="bg-mint px-5 text-ink hover:bg-mint-hover">
            <Link to="/app/transfer">
              <Send /> Transfer
            </Link>
          </Button>
          <Button asChild size="lg" variant="ghost" className="px-4 text-ink-foreground hover:bg-white/10 hover:text-ink-foreground">
            <Link to="/app/rekening">Rekening tersimpan</Link>
          </Button>
        </div>
      </div>

      <div className="perforated flex h-6 items-center bg-card px-5" aria-hidden="true">
        <div className="w-full border-t-2 border-dashed" />
      </div>
      <div className="bg-card">
        <MonthStub transactions={transactions} hidden={hidden} />
      </div>
    </section>
  );
};

/* ---------- Ledger: the statement, grouped by day ---------- */

const DayHeading = ({ id, iso }) => {
  const relative = formatRelativeDay(iso);
  const dated = formatDate(iso, { weekday: 'short', year: undefined });
  const isNamed = relative === 'Hari ini' || relative === 'Kemarin';
  return (
    <h3 id={id} className="text-sm font-semibold">
      {isNamed ? relative : dated}
      {isNamed && <span className="ml-2 font-normal text-muted-foreground">{dated}</span>}
    </h3>
  );
};

const signed = (net) => `${net < 0 ? '−' : '+'}${formatIDR(Math.abs(net))}`;

const Ledger = ({ transactions }) => {
  const days = useMemo(() => groupByDay(transactions).slice(0, LEDGER_DAYS), [transactions]);

  return (
    <section aria-labelledby="ledger-title" className="rounded-2xl border bg-card">
      <div className="flex items-center justify-between gap-4 px-5 pb-2 pt-5 sm:px-6">
        <h2 id="ledger-title" className="text-lg font-bold tracking-tight">Mutasi rekening</h2>
        <Button asChild variant="ghost" className="-mr-3 h-11 text-primary">
          <Link to="/app/laporan">
            Semua di Laporan <ArrowRight />
          </Link>
        </Button>
      </div>

      {days.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="Belum ada transaksi"
          description="Transfer pertamamu akan muncul di sini."
          action={<Button asChild><Link to="/app/transfer">Buat transfer</Link></Button>}
        />
      ) : (
        <div className="px-5 pb-3 sm:px-6">
          {days.map((day, i) => (
            <section key={day.date} aria-labelledby={`day-${day.date}`}>
              {i > 0 && <div className="rule-dashed" aria-hidden="true" />}
              <div className="flex items-baseline justify-between gap-4 pb-1 pt-4">
                <DayHeading id={`day-${day.date}`} iso={day.items[0].createdAt} />
                <p className="tabular text-xs text-muted-foreground">
                  <span className="sr-only">Total bersih hari ini </span>
                  {signed(day.net)}
                </p>
              </div>
              <ul>
                {day.items.map((t) => (
                  <TransactionRow key={t.id} transaction={t} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </section>
  );
};

/* ---------- Side notes: no cards, separated by rules ---------- */

const SideSection = ({ id, title, meta, children }) => (
  <section aria-labelledby={id} className="border-t pt-5 first:border-t-0 first:pt-0">
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 id={id} className="text-base font-bold tracking-tight">{title}</h2>
      {meta}
    </div>
    {children}
  </section>
);

const CashflowChart = ({ transactions }) => {
  const colors = useChartTheme();
  const data = useMemo(() => monthlyCashflow(transactions, 6), [transactions]);
  return (
    <SideSection
      id="cashflow-title"
      title="Arus kas 6 bulan"
      meta={
        <div className="flex gap-3 text-xs text-muted-foreground" aria-hidden="true">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: colors.in }} />Masuk</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: colors.out }} />Keluar</span>
        </div>
      }
    >
      <div className="h-48" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={3} margin={{ left: -14, right: 0, top: 4 }}>
            <CartesianGrid vertical={false} stroke={colors.grid} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: colors.axis, fontSize: 12 }} />
            <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} tick={{ fill: colors.axis, fontSize: 11 }} width={50} />
            <Tooltip cursor={{ fill: colors.cursor }} content={<ChartTooltip />} />
            <Bar dataKey="masuk" name="Masuk" fill={colors.in} radius={[3, 3, 0, 0]} maxBarSize={16} isAnimationActive={colors.animate} animationDuration={500} />
            <Bar dataKey="keluar" name="Keluar" fill={colors.out} radius={[3, 3, 0, 0]} maxBarSize={16} isAnimationActive={colors.animate} animationDuration={500} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Pemasukan dan pengeluaran per bulan</caption>
        <thead>
          <tr><th scope="col">Bulan</th><th scope="col">Masuk</th><th scope="col">Keluar</th></tr>
        </thead>
        <tbody>
          {data.map((m) => (
            <tr key={m.key}><th scope="row">{m.label}</th><td>{formatIDR(m.masuk)}</td><td>{formatIDR(m.keluar)}</td></tr>
          ))}
        </tbody>
      </table>
    </SideSection>
  );
};

const TopRecipients = ({ transactions }) => {
  const list = useMemo(() => topRecipients(inMonth(transactions), 4), [transactions]);
  const max = list[0]?.amount ?? 1;
  const monthName = new Date().toLocaleDateString('id-ID', { month: 'long' });
  return (
    <SideSection id="top-title" title={`Ke mana uang ${monthName}`}>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada pengeluaran bulan ini.</p>
      ) : (
        <ol className="space-y-3.5">
          {list.map((r) => (
            <li key={`${r.name}${r.bank}`} className="flex items-center gap-3">
              <BankAvatar name={r.name} bank={r.bank} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-sm font-medium">{r.name}</p>
                  <p className="tabular shrink-0 text-sm font-semibold">{formatIDR(r.amount)}</p>
                </div>
                <div className="mt-1.5 h-1 bg-secondary" aria-hidden="true">
                  <div className="h-full bg-ink/70 dark:bg-[hsl(var(--chart-out))]" style={{ width: `${(r.amount / max) * 100}%` }} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </SideSection>
  );
};

const StatusSummary = ({ transactions }) => {
  const since = new Date();
  since.setDate(since.getDate() - 30);
  const recent = transactions.filter((t) => new Date(t.createdAt) >= since && t.direction === 'out');
  const counts = statusCounts(recent);
  const total = recent.length || 1;
  const failed = counts.find((c) => c.status === STATUS.FAILED)?.count ?? 0;
  const tone = {
    [STATUS.SUCCESS]: 'bg-success',
    [STATUS.PENDING]: 'bg-warning',
    [STATUS.FAILED]: 'bg-destructive',
  };

  return (
    <SideSection
      id="status-title"
      title="Transfer keluar, 30 hari"
      meta={<span className="tabular text-xs text-muted-foreground">{recent.length} transaksi</span>}
    >
      <div className="flex h-2 gap-0.5 overflow-hidden" aria-hidden="true">
        {counts.filter((c) => c.count > 0).map((c) => (
          <div key={c.status} className={tone[c.status]} style={{ width: `${(c.count / total) * 100}%` }} />
        ))}
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2">
        {counts.map((c) => (
          <div key={c.status}>
            <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className={cn('h-2 w-2 rounded-full', tone[c.status])} aria-hidden="true" />
              {c.status}
            </dt>
            <dd className="tabular text-sm font-semibold">{c.count}</dd>
          </div>
        ))}
      </dl>
      {failed > 0 && (
        <Button asChild variant="link" className="mt-1 h-11 px-0 text-sm">
          <Link to={`/app/laporan?status=${encodeURIComponent(STATUS.FAILED)}`}>
            Periksa {failed} transfer gagal <ArrowRight />
          </Link>
        </Button>
      )}
    </SideSection>
  );
};

const DashboardSkeleton = () => (
  <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_20rem]" aria-busy="true" aria-label="Memuat ringkasan">
    <div className="space-y-6">
      <Skeleton className="h-72 rounded-2xl" />
      <Skeleton className="h-96 rounded-2xl" />
    </div>
    <div className="space-y-6">
      <Skeleton className="h-56" />
      <Skeleton className="h-40" />
    </div>
  </div>
);

const Dashboard = () => {
  const profileQuery = useProfile();
  const txQuery = useTransactions();

  if (profileQuery.isPending || txQuery.isPending) return <DashboardSkeleton />;
  if (profileQuery.isError || txQuery.isError) {
    return (
      <ErrorState
        error={profileQuery.error ?? txQuery.error}
        onRetry={() => { profileQuery.refetch(); txQuery.refetch(); }}
      />
    );
  }

  const profile = profileQuery.data;
  const transactions = txQuery.data;

  return (
    <div className="grid grid-cols-1 gap-x-10 gap-y-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <h1 className="sr-only">Ringkasan</h1>
      <div className="min-w-0 space-y-8">
        <BalanceSlip profile={profile} transactions={transactions} />
        <Ledger transactions={transactions} />
      </div>
      <aside aria-label="Analisis singkat" className="space-y-6 xl:pt-1">
        <CashflowChart transactions={transactions} />
        <TopRecipients transactions={transactions} />
        <StatusSummary transactions={transactions} />
      </aside>
    </div>
  );
};

export default Dashboard;

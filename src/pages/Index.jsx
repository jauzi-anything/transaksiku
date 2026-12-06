import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Logo, { LogoMark } from '@/components/common/Logo';
import ThemeToggle from '@/components/layout/ThemeToggle';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/* Punctuation in Plus Jakarta Sans carries wide side bearings; at display
   sizes that reads as a gap before commas and periods. Kern it optically. */
const P = ({ children }) => <span className="-ml-[0.06em]">{children}</span>;

const Perforation = () => (
  <div className="perforated flex h-5 items-center bg-card px-4" aria-hidden="true">
    <div className="w-full border-t-2 border-dashed" />
  </div>
);

const HeroSlip = () => (
  <div aria-hidden="true" className="relative mx-auto w-full max-w-md pb-24 sm:pb-28">
    <div className="relative ml-auto w-[82%] rotate-[2deg] animate-stamp-in overflow-hidden rounded-2xl drop-shadow-[0_24px_32px_hsl(var(--ink)/0.22)]">
      <div className="bg-ink px-6 pb-7 pt-5 text-ink-foreground">
        <div className="flex items-center justify-between text-sm font-semibold">
          <span className="flex items-center gap-2"><LogoMark className="h-6 w-6" /> Transaksiku</span>
          <span className="rounded-full bg-mint px-2.5 py-0.5 text-xs font-bold text-ink">Berhasil</span>
        </div>
        <p className="mt-6 text-sm text-ink-muted">Terkirim ke Sari Dewi</p>
        <p className="tabular mt-1 text-4xl font-extrabold tracking-tight">Rp 350.000</p>
      </div>
      <Perforation />
      <dl className="space-y-2 bg-card px-6 pb-6 pt-1 text-sm">
        {[
          ['Rekening tujuan', 'Mandiri · 0987 6543 21'],
          ['Catatan', 'Patungan liburan'],
          ['Biaya admin', 'Rp 2.500'],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="tabular font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </div>

    <div className="absolute bottom-0 left-0 z-10 w-56 -rotate-[4deg] rounded-2xl border bg-card p-4 shadow-[0_12px_24px_-12px_hsl(var(--ink)/0.35)]">
      <p className="text-xs text-muted-foreground">Keluar bulan ini</p>
      <p className="tabular mt-0.5 text-lg font-bold">Rp 6.482.500</p>
      <p className="mt-0.5 text-xs text-muted-foreground">18% lebih sedikit dari bulan lalu</p>
    </div>
  </div>
);

/* ---------- The three steps, drawn with the app's own parts ---------- */

const StepFrame = ({ children }) => (
  <div aria-hidden="true" className="flex h-44 items-center justify-center rounded-2xl border bg-background px-5">
    <div className="w-full max-w-[17rem]">{children}</div>
  </div>
);

const StepRecipient = () => (
  <StepFrame>
    <div className="flex h-10 items-center rounded-md border border-input bg-card px-3 text-sm">
      <span className="tabular">BCA · 4554 7022 56</span>
    </div>
    <div className="mt-2 flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2">
      <BadgeCheck className="h-4 w-4 shrink-0 text-success-text" />
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">Endang Suryani</span>
        <span className="block text-[11px] text-success-text">Nama pemilik dari bank tujuan</span>
      </span>
    </div>
  </StepFrame>
);

const StepPin = () => (
  <StepFrame>
    <div className="flex justify-between gap-1.5">
      {[1, 1, 1, 1, 0, 0].map((filled, i) => (
        <span
          key={i}
          className={`grid h-10 w-9 place-items-center rounded-md border border-input bg-card text-lg ${i === 4 ? 'ring-2 ring-ring ring-offset-2 ring-offset-background' : ''}`}
        >
          {filled ? '•' : ''}
        </span>
      ))}
    </div>
    <div className="mt-4 flex h-10 items-center justify-center gap-2 rounded-md bg-primary text-sm font-medium text-primary-foreground">
      <ShieldCheck className="h-4 w-4" /> Kirim Rp 252.500
    </div>
  </StepFrame>
);

const StepReceipt = () => (
  <StepFrame>
    <div className="overflow-hidden rounded-xl">
      <div className="bg-ink px-4 pb-4 pt-3 text-ink-foreground">
        <div className="flex items-center justify-between">
          <LogoMark className="h-5 w-5" />
          <span className="rounded-full bg-mint px-2 py-px text-[10px] font-bold text-ink">Berhasil</span>
        </div>
        <p className="tabular mt-2 text-xl font-extrabold">Rp 250.000</p>
      </div>
      <Perforation />
      <div className="flex justify-between bg-card px-4 pb-3 text-xs">
        <span className="text-muted-foreground">Ref</span>
        <span className="tabular font-medium">TRX2612060042</span>
      </div>
    </div>
  </StepFrame>
);

const STEPS = [
  {
    visual: StepRecipient,
    title: 'Cek nama sebelum kirim',
    body: 'Pilih bank dan nomor rekening, lalu nama pemilik muncul dari bank tujuan. Salah ketik satu angka langsung ketahuan.',
  },
  {
    visual: StepPin,
    title: 'Konfirmasi dengan PIN',
    body: 'Slip yang sama menampilkan total yang didebit. PIN terkunci 30 detik setelah tiga kali salah.',
  },
  {
    visual: StepReceipt,
    title: 'Struk yang bisa dibagikan',
    body: 'Begitu terkirim, slip berubah jadi struk dengan nomor referensi. Bagikan ke chat atau cetak.',
  },
];

/* ---------- Ledger preview ---------- */

const LEDGER = [
  ['08.12', 'Endang Suryani (Kos Melati)', 'Sewa kos bulanan', '−Rp 2.300.000', false],
  ['10.40', 'Ahmad Rizki', 'Patungan makan', '−Rp 85.000', false],
  ['13.05', 'Sari Dewi', 'Ganti uang tiket', '+Rp 450.000', true],
];

const LedgerPreview = () => (
  <div aria-hidden="true" className="rounded-2xl border bg-card px-5 pb-2 pt-4 shadow-[0_18px_32px_-24px_hsl(var(--ink)/0.4)]">
    <div className="flex items-baseline justify-between pb-1">
      <p className="text-sm font-semibold">
        Hari ini <span className="ml-1.5 font-normal text-muted-foreground">Sab, 6 Des</span>
      </p>
      <p className="tabular text-xs text-muted-foreground">−Rp 1.935.000</p>
    </div>
    <ul>
      {LEDGER.map(([time, name, note, amount, incoming]) => (
        <li key={name} className="grid grid-cols-[3rem_1fr_auto] items-baseline gap-x-3 py-3">
          <span className="tabular text-xs text-muted-foreground">{time}</span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{name}</span>
            <span className="block truncate text-xs text-muted-foreground">{note}</span>
          </span>
          <span className={`tabular text-sm font-semibold ${incoming ? 'text-success-text' : ''}`}>{amount}</span>
        </li>
      ))}
    </ul>
  </div>
);

const NOTES = [
  ['Saldo dihitung, bukan disimpan', 'Saldo awal ditambah dana masuk, dikurangi dana keluar dan biaya. Transfer gagal tidak memotong saldo.'],
  ['Satu sumber data', 'Transfer langsung mengubah saldo, mutasi, dan laporan. Lapisan data bisa diganti API sungguhan tanpa mengubah tampilan.'],
  ['Laporan yang bisa ditautkan', 'Filter tersimpan di URL. Ekspor CSV memakai format RFC 4180 dan aman dari formula injection.'],
  ['Dibuat untuk keyboard dan pembaca layar', 'Fokus pindah ke PIN saat konfirmasi dan ke field pertama yang salah. Status selalu memakai teks, tidak hanya warna.'],
];

const Index = () => {
  useDocumentTitle();

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Button asChild variant="ghost" className="hidden sm:inline-flex">
            <a href="#cara-kerja">Cara kerja</a>
          </Button>
          <Button asChild>
            <Link to="/app">Buka demo</Link>
          </Button>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
          <div>
            <h1 className="max-w-[15ch] text-[2.5rem] font-extrabold leading-[1.05] tracking-[-0.025em] sm:text-[3.5rem] lg:text-[4rem]">
              Kirim uang<P>,</P> lalu tahu persis ke mana perginya<P>.</P>
            </h1>
            <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-muted-foreground">
              Transaksiku menggabungkan transfer antarbank dengan cek nama penerima dan PIN, buku mutasi per hari, dan
              laporan yang bisa diekspor.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Button asChild size="lg">
                <Link to="/app">Buka demo</Link>
              </Button>
              <Link to="/app/transfer" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
                atau langsung coba transfer <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              Tanpa daftar. Semua data fiktif dan hanya tersimpan di browser kamu. PIN demo{' '}
              <span className="tabular font-semibold text-foreground">123456</span>.
            </p>
          </div>
          <HeroSlip />
        </section>

        <section id="cara-kerja" aria-labelledby="steps-title" className="border-t bg-card">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 id="steps-title" className="max-w-xl text-3xl font-bold tracking-tight">Tiga langkah, satu slip</h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Detail, konfirmasi, dan struk memakai bentuk yang sama, jadi kamu selalu tahu sedang di langkah mana dan berapa
              yang akan didebit.
            </p>
            <ol className="mt-12 grid gap-x-8 gap-y-12 md:grid-cols-3">
              {STEPS.map(({ visual: Visual, title, body }, i) => (
                <li key={title}>
                  <Visual />
                  <h3 className="mt-5 flex items-baseline gap-2 font-semibold">
                    <span className="tabular text-sm text-muted-foreground">{i + 1}.</span>
                    {title}
                  </h3>
                  <p className="mt-1 leading-relaxed text-muted-foreground">{body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby="ledger-title" className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 id="ledger-title" className="text-3xl font-bold tracking-tight">Mutasi yang terbaca seperti buku tabungan</h2>
            <p className="mt-3 max-w-[52ch] leading-relaxed text-muted-foreground">
              Ringkasan dibuka dengan saldo dan pengeluaran bulan ini dibanding periode yang sama bulan lalu. Di bawahnya,
              transaksi dikelompokkan per hari lengkap dengan total bersihnya. Laporan menyaring per periode, status, bank,
              dan nominal.
            </p>
          </div>
          <LedgerPreview />
        </section>

        <section aria-labelledby="notes-title" className="border-t">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 id="notes-title" className="text-3xl font-bold tracking-tight">Catatan desain</h2>
            <p className="mt-3 max-w-xl text-muted-foreground">
              Keputusan di balik layar yang membuat demo ini berperilaku seperti aplikasi bank.
            </p>
            <dl className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
              {NOTES.map(([title, body]) => (
                <div key={title} className="border-t pt-4">
                  <dt className="font-semibold">{title}</dt>
                  <dd className="mt-1 leading-relaxed text-muted-foreground">{body}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-12 text-sm text-muted-foreground">
              Dibangun dengan React 18, Vite, TanStack Query, React Router, Tailwind CSS, Radix UI, dan Recharts.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-start sm:justify-between sm:px-6">
          <Logo className="text-foreground" markClassName="h-6 w-6" />
          <p className="max-w-[56ch] sm:text-right">
            Proyek portofolio, bukan layanan perbankan. Semua nama, nomor rekening, dan transaksi adalah data fiktif. Nama
            bank dan merchant hanya ilustrasi dan tidak berafiliasi dengan Transaksiku.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;

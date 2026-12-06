import { useState } from 'react';
import { Check, Copy, Printer, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { LogoMark } from '@/components/common/Logo';
import { formatAccountNumber, formatDateTime, formatIDR } from '@/lib/format';

const Row = ({ label, children, strong }) => (
  <div className="flex items-start justify-between gap-6 py-1.5 text-sm">
    <dt className="shrink-0 text-muted-foreground">{label}</dt>
    <dd className={strong ? 'tabular text-right font-bold' : 'tabular text-right font-medium'}>{children}</dd>
  </div>
);

const shareText = (t, sender) =>
  [
    'Bukti transfer (SIMULASI, aplikasi demo Transaksiku)',
    `${formatIDR(t.amount)} ke ${t.counterpartyName}`,
    `${t.bank} ${formatAccountNumber(t.accountNumber)}`,
    `Dari ${sender.bank} ${formatAccountNumber(sender.accountNumber)}`,
    `${formatDateTime(t.createdAt)} WIB`,
    `Ref ${t.id}`,
  ].join('\n');

/**
 * The confirm slip after it was sent: same anatomy, now stamped. The only
 * element on the page that prints. Marked as a simulation once, in a way
 * that survives printing and screenshots.
 */
const Receipt = ({ transaction: t, sender }) => {
  const [copied, setCopied] = useState(false);

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(t.id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const share = async () => {
    const text = shareText(t, sender);
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Bukti transfer', text });
      } catch {
        // Dismissed share sheet: nothing to do.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Ringkasan bukti transfer disalin');
    } catch {
      toast.error('Tidak bisa menyalin. Gunakan Cetak.');
    }
  };

  return (
    <article
      aria-labelledby="receipt-title"
      className="mx-auto w-full max-w-md animate-stamp-in overflow-hidden rounded-2xl drop-shadow-[0_18px_28px_hsl(var(--ink)/0.18)] print:drop-shadow-none"
    >
      <div className="bg-ink px-6 pb-8 pt-6 text-ink-foreground">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm font-semibold"><LogoMark className="h-6 w-6" /> Transaksiku</span>
          <span className="rounded-full bg-mint px-2.5 py-0.5 text-xs font-bold text-ink">{t.status}</span>
        </div>
        <h2 id="receipt-title" className="mt-6 text-sm font-normal text-ink-muted">
          Terkirim ke <span className="font-semibold text-ink-foreground">{t.counterpartyName}</span>
        </h2>
        <p className="tabular mt-1 text-[2.5rem] font-extrabold leading-none tracking-[-0.02em]">{formatIDR(t.amount)}</p>
        <p className="tabular mt-3 text-sm text-ink-muted">{formatDateTime(t.createdAt)} WIB</p>
      </div>

      <div className="perforated flex h-6 items-center bg-card px-5" aria-hidden="true">
        <div className="w-full border-t-2 border-dashed" />
      </div>

      <div className="relative bg-card">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-2 grid h-40 select-none place-items-center overflow-hidden text-[3.25rem] font-extrabold tracking-[0.2em] text-foreground/[0.05]"
        >
          <span className="-rotate-[14deg]">SIMULASI</span>
        </span>
        <dl className="relative px-6 pb-2">
          <Row label="Nomor referensi">
            <span className="inline-flex items-center gap-1">
              {t.id}
              <button
                type="button"
                onClick={copyId}
                className="print-hidden -my-2.5 -mr-3 grid h-10 w-10 place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
                aria-label={copied ? 'Nomor referensi tersalin' : 'Salin nomor referensi'}
              >
                {copied ? <Check className="h-4 w-4 text-success-text" /> : <Copy className="h-4 w-4" />}
              </button>
            </span>
          </Row>
          <Row label="Rekening tujuan">
            <span className="whitespace-nowrap">{t.bank} · {formatAccountNumber(t.accountNumber)}</span>
          </Row>
          <Row label="Rekening sumber">
            <span className="whitespace-nowrap">{sender.bank} · {formatAccountNumber(sender.accountNumber)}</span>
          </Row>
          <Row label="Catatan">{t.description}</Row>
          <div className="rule-dashed my-2" aria-hidden="true" />
          <Row label="Nominal">{formatIDR(t.amount)}</Row>
          <Row label="Biaya admin">{t.fee ? formatIDR(t.fee) : 'Gratis'}</Row>
          <Row label="Total didebit" strong>{formatIDR(t.amount + t.fee)}</Row>
        </dl>
        <p className="relative px-6 pb-5 pt-2 text-xs text-muted-foreground">
          Struk simulasi dari aplikasi demo, bukan bukti transfer yang sah.
        </p>
        <div className="print-hidden grid grid-cols-2 gap-2 border-t px-6 py-4">
          <Button variant="outline" size="lg" onClick={share}>
            <Share2 /> Bagikan
          </Button>
          <Button variant="outline" size="lg" onClick={() => window.print()}>
            <Printer /> Cetak
          </Button>
        </div>
      </div>
    </article>
  );
};

export default Receipt;

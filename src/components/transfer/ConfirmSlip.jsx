import { LogoMark } from '@/components/common/Logo';
import { formatAccountNumber, formatIDR } from '@/lib/format';

const Row = ({ label, children, strong }) => (
  <div className="flex items-start justify-between gap-6 py-1.5 text-sm">
    <dt className="shrink-0 text-muted-foreground">{label}</dt>
    <dd className={strong ? 'tabular text-right font-bold' : 'tabular text-right font-medium'}>{children}</dd>
  </div>
);

/**
 * The transfer slip before it is sent. Same anatomy as the receipt, so
 * pressing "Kirim" visibly turns this draft into the proof of transfer.
 * `children` is the PIN form, printed on the stub.
 */
const ConfirmSlip = ({ draft, amount, fee, sender, children }) => (
  <article
    aria-labelledby="confirm-title"
    className="mx-auto w-full max-w-md overflow-hidden rounded-2xl drop-shadow-[0_18px_28px_hsl(var(--ink)/0.18)]"
  >
    <div className="bg-ink px-6 pb-8 pt-6 text-ink-foreground">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <LogoMark className="h-6 w-6" /> Transaksiku
        </span>
        <span className="rounded-full border border-dashed border-ink-muted/70 px-2.5 py-0.5 text-xs font-semibold text-ink-muted">
          Belum dikirim
        </span>
      </div>
      <h2 id="confirm-title" className="mt-6 text-sm font-normal text-ink-muted">
        Kirim ke <span className="font-semibold text-ink-foreground">{draft.recipientName}</span>
      </h2>
      <p className="tabular mt-1 text-[2.5rem] font-extrabold leading-none tracking-[-0.02em]">{formatIDR(amount)}</p>
      <p className="tabular mt-3 whitespace-nowrap text-sm text-ink-muted">
        {draft.bank} · {formatAccountNumber(draft.accountNumber)}
      </p>
    </div>

    <div className="perforated flex h-6 items-center bg-card px-5" aria-hidden="true">
      <div className="w-full border-t-2 border-dashed" />
    </div>

    <div className="bg-card px-6 pb-6">
      <dl>
        <Row label="Rekening sumber">
          <span className="whitespace-nowrap">{sender.bank} · {formatAccountNumber(sender.accountNumber)}</span>
        </Row>
        {draft.description && <Row label="Catatan">{draft.description}</Row>}
        <Row label="Biaya admin">{fee ? formatIDR(fee) : 'Gratis'}</Row>
        <Row label="Total didebit" strong>{formatIDR(amount + fee)}</Row>
      </dl>
      <div className="rule-dashed my-4" aria-hidden="true" />
      {children}
    </div>
  </article>
);

export default ConfirmSlip;

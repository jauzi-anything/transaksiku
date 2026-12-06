import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, BookUser, Check, Loader2, PencilLine, Search, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import AmountInput from '@/components/common/AmountInput';
import BankAvatar from '@/components/common/BankAvatar';
import Field from '@/components/common/Field';
import PageHeader from '@/components/common/PageHeader';
import ConfirmSlip from '@/components/transfer/ConfirmSlip';
import PinInput from '@/components/transfer/PinInput';
import Receipt from '@/components/transfer/Receipt';
import RecipientPicker from '@/components/transfer/RecipientPicker';
import { useAccounts, useCreateTransfer, useInquireAccount, useProfile, useTransactions } from '@/hooks/queries';
import { validateTransferDraft } from '@/services/api';
import { recentRecipients } from '@/lib/aggregate';
import { BANKS, INTERBANK_FEE, MAX_TRANSFER, PIN_LENGTH, transferFee } from '@/lib/constants';
import { formatAccountNumber, formatCompact, formatIDR, onlyDigits } from '@/lib/format';
import { cn } from '@/lib/utils';

const EMPTY = { recipientName: '', accountNumber: '', bank: '', amount: '', description: '' };
const QUICK_AMOUNTS = [50_000, 100_000, 250_000, 500_000, 1_000_000];
const STEPS = ['Detail', 'Konfirmasi', 'Selesai'];
const DRAFT_KEY = 'transaksiku:transfer-draft';

/** The draft survives a reload or an app switch on mobile, never the PIN. */
const loadDraft = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(DRAFT_KEY));
    return saved && typeof saved === 'object' ? saved : null;
  } catch {
    return null;
  }
};

const Stepper = ({ current }) => (
  <ol className="flex items-center gap-1.5 text-xs sm:gap-2 sm:text-sm" aria-label="Langkah transfer">
    {STEPS.map((label, i) => {
      const done = i < current;
      const active = i === current;
      return (
        <li key={label} className="flex items-center gap-1.5 sm:gap-2" aria-current={active ? 'step' : undefined}>
          <span
            className={cn(
              'tabular grid h-6 w-6 place-items-center rounded-full text-xs font-bold',
              done && 'bg-primary text-primary-foreground',
              active && 'bg-ink text-ink-foreground dark:bg-foreground dark:text-background',
              !done && !active && 'border text-muted-foreground',
            )}
          >
            {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : i + 1}
          </span>
          <span className={cn('font-medium', !active && 'text-muted-foreground')}>{label}</span>
          {i < STEPS.length - 1 && <span className="mx-0.5 h-px w-4 bg-border sm:mx-1 sm:w-8" aria-hidden="true" />}
        </li>
      );
    })}
  </ol>
);

const SummaryRow = ({ label, value, strong, tone }) => (
  <div className="flex items-baseline justify-between gap-4 py-1.5 text-sm">
    <span className="text-muted-foreground">{label}</span>
    <span className={cn('tabular text-right', strong ? 'text-base font-bold' : 'font-medium', tone)}>{value}</span>
  </div>
);

const Transfer = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: profile, isPending: profileLoading } = useProfile();
  const { data: accounts = [] } = useAccounts();
  const { data: transactions = [] } = useTransactions();
  const transfer = useCreateTransfer();
  const inquiry = useInquireAccount();

  const restored = useRef(loadDraft()).current;
  const [step, setStep] = useState(restored?.step === 1 ? 1 : 0);
  const [draft, setDraft] = useState({ ...EMPTY, ...restored?.draft });
  const [selectedId, setSelectedId] = useState(restored?.selectedId ?? null);
  const [saveRecipient, setSaveRecipient] = useState(Boolean(restored?.saveRecipient));
  const [errors, setErrors] = useState({});
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [lockUntil, setLockUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [result, setResult] = useState(null);
  const headingRef = useRef(null);
  const pinRef = useRef(null);
  const inquiryRef = useRef(null);

  const selected = accounts.find((a) => a.id === selectedId) ?? null;
  const amount = Number(onlyDigits(draft.amount));
  const fee = draft.bank ? transferFee(profile?.bank, draft.bank) : 0;
  const balance = profile?.balance ?? 0;
  const alreadySaved = accounts.some(
    (a) => a.accountNumber === onlyDigits(draft.accountNumber) && a.bank === draft.bank,
  );
  const recents = useMemo(() => recentRecipients(transactions, 4), [transactions]);
  const lockSeconds = Math.max(0, Math.ceil((lockUntil - now) / 1000));
  const locked = lockSeconds > 0;

  // Persist the draft (never the PIN) while the user is still deciding.
  useEffect(() => {
    if (step === 2) return;
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ step, draft, selectedId, saveRecipient }));
  }, [step, draft, selectedId, saveRecipient]);

  const update = (key) => (value) => {
    setDraft((d) => {
      const next = { ...d, [key]: value };
      // A verified name belongs to one bank + number; editing either voids it.
      if ((key === 'bank' || key === 'accountNumber') && value !== d[key]) next.recipientName = '';
      return next;
    });
    if (key === 'bank' || key === 'accountNumber') inquiry.reset();
    if (errors[key] || ((key === 'bank' || key === 'accountNumber') && errors.recipientName)) {
      setErrors((e) => ({ ...e, [key]: undefined, recipientName: undefined }));
    }
  };

  const chooseAccount = (account) => {
    setSelectedId(account.id ?? null);
    setDraft((d) => ({ ...d, recipientName: account.name, accountNumber: account.accountNumber, bank: account.bank }));
    setErrors({});
    inquiry.reset();
  };

  const clearRecipient = () => {
    setSelectedId(null);
    setDraft((d) => ({ ...d, recipientName: '', accountNumber: '', bank: '' }));
  };

  const checkAccount = async () => {
    try {
      const found = await inquiry.mutateAsync({ bank: draft.bank, accountNumber: draft.accountNumber });
      setDraft((d) => ({ ...d, recipientName: found.name }));
      setErrors((e) => ({ ...e, bank: undefined, accountNumber: undefined, recipientName: undefined }));
    } catch (error) {
      setErrors((e) => ({ ...e, [error.field ?? 'accountNumber']: error.message }));
    }
  };

  // Deep links: from Rekening (?account=<id>) and "Kirim lagi" in Laporan
  // (?to=<number>&bank=&name=&amount=). Names from history are already verified.
  useEffect(() => {
    const id = searchParams.get('account');
    const to = searchParams.get('to');
    if (!id && !to) return;
    if (id) {
      if (accounts.length === 0) return;
      const account = accounts.find((a) => a.id === id);
      if (account) chooseAccount(account);
    } else {
      const saved = accounts.find((a) => a.accountNumber === to && a.bank === searchParams.get('bank'));
      setSelectedId(saved?.id ?? null);
      setDraft((d) => ({
        ...d,
        accountNumber: onlyDigits(to),
        bank: BANKS.includes(searchParams.get('bank')) ? searchParams.get('bank') : '',
        recipientName: searchParams.get('name') ?? '',
        amount: onlyDigits(searchParams.get('amount') ?? ''),
      }));
    }
    setStep(0);
    setSearchParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accounts, searchParams]);

  // Focus where the user acts next: the PIN on confirm, the heading on the receipt.
  useEffect(() => {
    if (step === 1) pinRef.current?.focus();
    if (step === 2) headingRef.current?.focus();
  }, [step]);

  // Re-focus the PIN after a wrong attempt, once the input is enabled again.
  useEffect(() => {
    if (pinError && !transfer.isPending && !locked) pinRef.current?.focus();
  }, [pinError, transfer.isPending, locked]);

  // Lockout countdown.
  useEffect(() => {
    if (!lockUntil) return undefined;
    const timer = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= lockUntil) {
        setLockUntil(0);
        setPinError('');
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [lockUntil]);

  const focusFirstInvalid = (found = errors) =>
    requestAnimationFrame(() => {
      const invalid = document.querySelector('form [aria-invalid="true"]');
      if (invalid) invalid.focus();
      else if (found.recipientName) inquiryRef.current?.focus();
    });

  const goToConfirm = (e) => {
    e.preventDefault();
    const found = validateTransferDraft(draft, balance, profile?.bank);
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstInvalid(found);
      return;
    }
    setPin('');
    setPinError('');
    setStep(1);
  };

  const submit = async (e) => {
    e?.preventDefault();
    if (transfer.isPending || locked) return;
    if (pin.length !== PIN_LENGTH) {
      setPinError(`Masukkan ${PIN_LENGTH} digit PIN`);
      pinRef.current?.focus();
      return;
    }
    try {
      const tx = await transfer.mutateAsync({ ...draft, pin, saveRecipient: saveRecipient && !alreadySaved });
      sessionStorage.removeItem(DRAFT_KEY);
      setResult(tx);
      setStep(2);
    } catch (error) {
      setPin('');
      if (error.field === 'pin') {
        setPinError(error.message);
        if (error.retryAt) {
          setNow(Date.now());
          setLockUntil(error.retryAt);
        }
      } else {
        const found = error.field ? { [error.field]: error.message } : {};
        setErrors(found);
        setStep(0);
        focusFirstInvalid(found);
      }
    }
  };

  const startOver = () => {
    sessionStorage.removeItem(DRAFT_KEY);
    setDraft(EMPTY);
    setSelectedId(null);
    setSaveRecipient(false);
    setErrors({});
    setPin('');
    setResult(null);
    inquiry.reset();
    setStep(0);
  };

  if (profileLoading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-[480px] rounded-2xl" />
      </div>
    );
  }

  if (step === 2 && result) {
    return (
      <div className="space-y-6">
        <div className="print-hidden flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold tracking-tight outline-none">Transfer terkirim</h1>
          <Stepper current={2} />
        </div>
        <Receipt transaction={result} sender={profile} />
        <div className="print-hidden mx-auto flex max-w-md flex-col gap-2 sm:flex-row">
          <Button size="lg" className="flex-1" onClick={startOver}>Transfer lagi</Button>
          <Button asChild size="lg" variant="outline" className="flex-1">
            <Link to="/app">Kembali ke ringkasan</Link>
          </Button>
        </div>
      </div>
    );
  }

  const total = amount + fee;
  const remaining = balance - total;
  const canInquire = BANKS.includes(draft.bank) && onlyDigits(draft.accountNumber).length >= 10;

  if (step === 1) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold tracking-tight">Periksa, lalu kirim</h1>
          <Stepper current={1} />
        </div>

        <ConfirmSlip draft={draft} amount={amount} fee={fee} sender={profile}>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-3">
              <Label htmlFor="pin" className="text-sm font-semibold">Masukkan PIN untuk mengirim</Label>
              <PinInput
                ref={pinRef}
                id="pin"
                value={pin}
                onChange={(v) => { setPin(v); if (!locked) setPinError(''); }}
                invalid={Boolean(pinError) && !locked}
                disabled={transfer.isPending || locked}
                aria-describedby="pin-message"
              />
              <p
                id="pin-message"
                role={pinError ? 'alert' : undefined}
                className={cn('text-xs', pinError ? 'font-medium text-destructive' : 'text-muted-foreground')}
              >
                {locked
                  ? `PIN terkunci. Coba lagi dalam ${lockSeconds} detik.`
                  : pinError || 'PIN demo 123456. Setelah 3 kali salah, transfer terkunci 30 detik.'}
              </p>
            </div>

            <p className="text-xs text-muted-foreground">Transfer yang sudah terkirim tidak bisa dibatalkan.</p>

            <div className="flex flex-col gap-2">
              <Button type="submit" size="lg" disabled={transfer.isPending || locked} className="w-full">
                {transfer.isPending ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
                {transfer.isPending ? 'Mengirim…' : `Kirim ${formatIDR(total)}`}
              </Button>
              <Button type="button" variant="ghost" size="lg" onClick={() => setStep(0)} disabled={transfer.isPending}>
                <ArrowLeft /> Ubah detail
              </Button>
            </div>
          </form>
        </ConfirmSlip>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24 lg:pb-0">
      <PageHeader
        title="Transfer"
        description="Sesama BCA gratis. Ke bank lain Rp 2.500 lewat BI-FAST, layanan transfer real-time Bank Indonesia."
        actions={<Stepper current={0} />}
      />

      <form
        onSubmit={goToConfirm}
        noValidate
        className="grid grid-cols-1 items-start gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_300px]"
      >
        <div className="min-w-0 space-y-8 rounded-2xl border bg-card p-5 sm:p-7">
          <fieldset className="min-w-0 space-y-4" aria-labelledby="recipient-legend">
            <div className="flex items-center justify-between gap-2">
              <h2 id="recipient-legend" className="text-base font-bold tracking-tight">Penerima</h2>
              {!selected && (
                <Button type="button" variant="outline" className="h-11" onClick={() => setPickerOpen(true)}>
                  <BookUser /> Rekening tersimpan
                </Button>
              )}
            </div>

            {selected ? (
              <div className="flex items-center gap-3 rounded-xl bg-secondary/60 p-3">
                <BankAvatar name={selected.name} bank={selected.bank} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{selected.name}</p>
                  <p className="tabular text-xs text-muted-foreground">
                    {selected.bank} · {formatAccountNumber(selected.accountNumber)}
                  </p>
                </div>
                <Button type="button" variant="ghost" className="h-11" onClick={clearRecipient}>
                  <PencilLine /> Ganti
                </Button>
              </div>
            ) : (
              <>
                {recents.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs text-muted-foreground">Terakhir dikirimi</p>
                    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                      {recents.map((r) => {
                        const saved = accounts.find((a) => a.accountNumber === r.accountNumber && a.bank === r.bank);
                        return (
                          <button
                            key={`${r.accountNumber}${r.bank}`}
                            type="button"
                            onClick={() => chooseAccount(saved ?? r)}
                            className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border bg-background py-1 pl-1 pr-3.5 text-left transition-colors hover:bg-secondary"
                          >
                            <BankAvatar name={r.name} bank={r.bank} size="sm" />
                            <span className="leading-tight">
                              <span className="block max-w-[9rem] truncate text-sm font-medium">{r.name}</span>
                              <span className="block text-[11px] text-muted-foreground">{r.bank}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]">
                  <Field id="transfer-bank" label="Bank tujuan" error={errors.bank}>
                    <Select value={draft.bank} onValueChange={update('bank')}>
                      <SelectTrigger id="transfer-bank" className="h-11" aria-invalid={errors.bank ? true : undefined}>
                        <SelectValue placeholder="Pilih bank" />
                      </SelectTrigger>
                      <SelectContent>
                        {BANKS.map((b) => (
                          <SelectItem key={b} value={b}>{b}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Nomor rekening" error={errors.accountNumber}>
                    <Input
                      inputMode="numeric"
                      autoComplete="off"
                      value={formatAccountNumber(draft.accountNumber)}
                      onChange={(e) => update('accountNumber')(onlyDigits(e.target.value).slice(0, 16))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && canInquire && !draft.recipientName) {
                          e.preventDefault();
                          checkAccount();
                        }
                      }}
                      placeholder="10–16 digit"
                      className="tabular h-11"
                    />
                  </Field>
                </div>

                {draft.recipientName ? (
                  <div className="flex items-center gap-3 rounded-xl bg-success-soft px-3 py-2.5" role="status">
                    <BadgeCheck className="h-5 w-5 shrink-0 text-success-text" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{draft.recipientName}</p>
                      <p className="text-xs text-success-text">Nama pemilik rekening dari bank tujuan</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Button
                      ref={inquiryRef}
                      type="button"
                      variant="secondary"
                      className="h-11"
                      onClick={checkAccount}
                      disabled={!canInquire || inquiry.isPending}
                      aria-describedby="inquiry-message"
                    >
                      {inquiry.isPending ? <Loader2 className="animate-spin" /> : <Search />}
                      {inquiry.isPending ? 'Mengecek…' : 'Cek rekening'}
                    </Button>
                    <p
                      id="inquiry-message"
                      role={errors.recipientName ? 'alert' : undefined}
                      className={cn('text-xs', errors.recipientName ? 'font-medium text-destructive' : 'text-muted-foreground')}
                    >
                      {errors.recipientName || 'Nama pemilik muncul setelah dicek, supaya uang tidak salah kirim.'}
                    </p>
                  </div>
                )}

                {!alreadySaved && draft.recipientName && (
                  <div className="flex min-h-11 items-center gap-3">
                    <Checkbox id="save-recipient" className="h-5 w-5" checked={saveRecipient} onCheckedChange={(v) => setSaveRecipient(v === true)} />
                    <Label htmlFor="save-recipient" className="font-normal">Simpan ke rekening tersimpan</Label>
                  </div>
                )}
              </>
            )}
          </fieldset>

          <div className="rule-dashed" aria-hidden="true" />

          <fieldset className="min-w-0 space-y-4" aria-labelledby="amount-legend">
            <h2 id="amount-legend" className="text-base font-bold tracking-tight">Nominal</h2>
            <Field
              label="Jumlah transfer"
              error={errors.amount}
              hint={`Saldo ${formatIDR(balance)} · maksimal ${formatIDR(MAX_TRANSFER)} per transaksi`}
            >
              <AmountInput value={draft.amount} onValueChange={update('amount')} placeholder="0" />
            </Field>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Nominal cepat">
              {QUICK_AMOUNTS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => update('amount')(String(v))}
                  aria-pressed={amount === v}
                  className={cn(
                    'tabular h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors',
                    amount === v ? 'border-ink bg-ink text-ink-foreground dark:border-foreground dark:bg-foreground dark:text-background' : 'bg-background hover:bg-secondary',
                  )}
                >
                  {formatCompact(v)}
                </button>
              ))}
            </div>
            <Field label="Catatan" optional error={errors.description} hint={`${draft.description.length}/60 karakter`}>
              <Input
                value={draft.description}
                maxLength={60}
                onChange={(e) => update('description')(e.target.value)}
                placeholder="Contoh: Patungan makan"
                className="h-11"
              />
            </Field>
          </fieldset>

          <Button type="submit" size="lg" className="hidden lg:inline-flex">Lanjut ke konfirmasi</Button>
        </div>

        <aside aria-label="Ringkasan transfer" className="hidden lg:sticky lg:top-24 lg:block">
          <h2 className="mb-2 text-base font-bold tracking-tight">Ringkasan</h2>
          <SummaryRow label="Nominal" value={formatIDR(amount)} />
          <SummaryRow
            label="Biaya admin"
            value={!draft.bank ? '—' : fee === 0 ? 'Gratis' : formatIDR(fee)}
            tone={draft.bank && fee === 0 ? 'text-success-text' : undefined}
          />
          <div className="rule-dashed my-2" aria-hidden="true" />
          <SummaryRow label="Total didebit" value={formatIDR(total)} strong />
          <SummaryRow
            label="Sisa saldo"
            value={remaining < 0 ? `−${formatIDR(Math.abs(remaining))}` : formatIDR(remaining)}
            tone={remaining < 0 ? 'text-destructive' : 'text-muted-foreground'}
          />
          <p className="mt-5 border-t pt-4 text-xs leading-relaxed text-muted-foreground">
            Dari {profile.bank} <span className="tabular whitespace-nowrap">{formatAccountNumber(profile.accountNumber)}</span> atas nama{' '}
            {profile.name}. Biaya antarbank {formatIDR(INTERBANK_FEE)} mengikuti tarif BI-FAST.
          </p>
        </aside>

        {/* Mobile: total and the next step stay under the thumb. */}
        <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-background/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-6xl items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">
                Total didebit{draft.bank ? (fee ? ` · biaya ${formatIDR(fee)}` : ' · gratis biaya') : ''}
              </p>
              <p className={cn('tabular truncate text-base font-bold', remaining < 0 && 'text-destructive')}>{formatIDR(total)}</p>
            </div>
            <Button type="submit" size="lg">Lanjut</Button>
          </div>
        </div>
      </form>

      <RecipientPicker open={pickerOpen} onOpenChange={setPickerOpen} accounts={accounts} onSelect={chooseAccount} />
    </div>
  );
};

export default Transfer;

import { useState } from 'react';
import { Laptop, Monitor, Moon, RotateCcw, Smartphone, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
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
import Field from '@/components/common/Field';
import PageHeader from '@/components/common/PageHeader';
import PinInput from '@/components/transfer/PinInput';
import {
  useChangePin,
  useProfile,
  useResetDemo,
  useRevokeSession,
  useSessions,
  useUpdateProfile,
} from '@/hooks/queries';
import { PIN_LENGTH } from '@/lib/constants';
import { formatAccountNumber, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';

const ProfileForm = ({ profile }) => {
  const [form, setForm] = useState({ name: profile.name, email: profile.email });
  const [errors, setErrors] = useState({});
  const update = useUpdateProfile();
  const dirty = form.name !== profile.name || form.email !== profile.email;

  const submit = async (e) => {
    e.preventDefault();
    try {
      await update.mutateAsync(form);
      setErrors({});
      toast.success('Profil disimpan');
    } catch (error) {
      if (error.field) setErrors({ [error.field]: error.message });
      else toast.error(error.message);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="max-w-md space-y-4">
      <Field label="Nama lengkap" error={errors.name}>
        <Input value={form.name} autoComplete="name" onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
      </Field>
      <Field label="Email" error={errors.email} hint="Tampil di menu akun. Demo ini tidak mengirim email.">
        <Input type="email" value={form.email} autoComplete="email" onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
      </Field>
      <div className="flex gap-2">
        <Button type="submit" disabled={!dirty || update.isPending}>
          {update.isPending ? 'Menyimpan…' : 'Simpan profil'}
        </Button>
        {dirty && (
          <Button type="button" variant="ghost" onClick={() => { setForm({ name: profile.name, email: profile.email }); setErrors({}); }}>
            Batalkan perubahan
          </Button>
        )}
      </div>
    </form>
  );
};

const THEMES = [
  { value: 'light', label: 'Terang', icon: Sun },
  { value: 'dark', label: 'Gelap', icon: Moon },
  { value: 'system', label: 'Ikuti perangkat', icon: Laptop },
];

const ThemePicker = () => {
  const { theme, setTheme } = useTheme();
  return (
    <div role="radiogroup" aria-label="Tema" className="grid max-w-xl gap-3 sm:grid-cols-3">
      {THEMES.map(({ value, label, icon: Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setTheme(value)}
            className={cn(
              'flex items-center gap-3 rounded-xl border p-4 text-left text-sm font-medium transition-colors',
              active ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-secondary/60',
            )}
          >
            <Icon className={cn('h-5 w-5', active ? 'text-primary' : 'text-muted-foreground')} aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
};

const PinForm = () => {
  const [values, setValues] = useState({ currentPin: '', newPin: '', confirmPin: '' });
  const [errors, setErrors] = useState({});
  const changePin = useChangePin();

  const set = (key) => (v) => {
    setValues((s) => ({ ...s, [key]: v }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (values.newPin !== values.confirmPin) {
      setErrors({ confirmPin: 'Konfirmasi PIN tidak sama' });
      return;
    }
    try {
      await changePin.mutateAsync(values);
      setValues({ currentPin: '', newPin: '', confirmPin: '' });
      setErrors({});
      toast.success('PIN transfer diganti');
    } catch (error) {
      setErrors({ [error.field ?? 'currentPin']: error.message });
    }
  };

  const complete = Object.values(values).every((v) => v.length === PIN_LENGTH);
  const rows = [
    ['currentPin', 'PIN saat ini'],
    ['newPin', 'PIN baru'],
    ['confirmPin', 'Ulangi PIN baru'],
  ];

  return (
    <form onSubmit={submit} className="space-y-5">
      {rows.map(([key, label]) => (
        <div key={key} className="space-y-2">
          <Label htmlFor={key}>{label}</Label>
          <PinInput id={key} value={values[key]} onChange={set(key)} invalid={Boolean(errors[key])} aria-describedby={`${key}-msg`} />
          {errors[key] && <p id={`${key}-msg`} role="alert" className="text-xs font-medium text-destructive">{errors[key]}</p>}
        </div>
      ))}
      <Button type="submit" disabled={!complete || changePin.isPending}>
        {changePin.isPending ? 'Menyimpan…' : 'Ganti PIN'}
      </Button>
    </form>
  );
};

const Sessions = () => {
  const { data: sessions = [], isPending } = useSessions();
  const revoke = useRevokeSession();
  const [target, setTarget] = useState(null);

  const confirm = async () => {
    try {
      await revoke.mutateAsync(target.id);
      toast.success(`Sesi ${target.device} diakhiri`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setTarget(null);
    }
  };

  if (isPending) return <Skeleton className="h-40" />;

  return (
    <>
      <ul className="max-w-xl divide-y rounded-xl border bg-card">
        {sessions.map((s) => {
          const Icon = s.type === 'mobile' ? Smartphone : Monitor;
          return (
            <li key={s.id} className="flex items-center gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-secondary" aria-hidden="true">
                <Icon className="h-5 w-5 text-muted-foreground" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  {s.device}
                  {s.current && <span className="rounded-full bg-success-soft px-2 py-0.5 text-xs font-semibold text-success-text">Perangkat ini</span>}
                </p>
                <p className="text-xs text-muted-foreground">
                  {s.location} · {s.current ? 'Aktif sekarang' : `Terakhir aktif ${formatDateTime(s.lastActive)}`}
                </p>
              </div>
              {!s.current && (
                <Button variant="outline" className="shrink-0" onClick={() => setTarget(s)}>Akhiri sesi</Button>
              )}
            </li>
          );
        })}
      </ul>
      <AlertDialog open={Boolean(target)} onOpenChange={(open) => !open && setTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Akhiri sesi di {target?.device}?</AlertDialogTitle>
            <AlertDialogDescription>Perangkat itu harus masuk ulang untuk memakai Transaksiku lagi.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); confirm(); }} disabled={revoke.isPending}>
              {revoke.isPending ? 'Mengakhiri…' : 'Akhiri sesi'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

const ResetDemo = () => {
  const reset = useResetDemo();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}><RotateCcw /> Reset data demo</Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset data demo?</AlertDialogTitle>
            <AlertDialogDescription>
              Transfer, rekening, profil, dan PIN kembali ke kondisi awal. PIN kembali menjadi 123456.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={reset.isPending}
              onClick={async (e) => {
                e.preventDefault();
                await reset.mutateAsync();
                setOpen(false);
                toast.success('Data demo dikembalikan ke awal');
              }}
            >
              {reset.isPending ? 'Mereset…' : 'Reset data'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

/** One settings topic: what it is on the left, the controls on the right. */
const Section = ({ id, title, description, children }) => (
  <section aria-labelledby={id} className="grid gap-x-10 gap-y-4 border-t py-8 first:border-t-0 first:pt-2 lg:grid-cols-[16rem_minmax(0,1fr)]">
    <div>
      <h2 id={id} className="text-base font-bold tracking-tight">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
    </div>
    <div className="min-w-0">{children}</div>
  </section>
);

const Settings = () => {
  const { data: profile, isPending } = useProfile();

  return (
    <div className="space-y-6">
      <PageHeader title="Pengaturan" description="Profil, tampilan, dan keamanan transfer." />

      <div>
        <Section id="set-profile" title="Data diri" description="Nama ini tampil di struk sebagai pengirim.">
          {isPending ? <Skeleton className="h-40 max-w-md" /> : <ProfileForm key={`${profile.name}${profile.email}`} profile={profile} />}
        </Section>

        <Section id="set-source" title="Rekening sumber" description="Dipakai untuk semua transfer.">
          {profile && (
            <dl className="grid max-w-md grid-cols-2 gap-4 text-sm">
              <div><dt className="text-muted-foreground">Bank</dt><dd className="font-semibold">{profile.bank}</dd></div>
              <div><dt className="text-muted-foreground">Nomor rekening</dt><dd className="tabular font-semibold">{formatAccountNumber(profile.accountNumber)}</dd></div>
            </dl>
          )}
        </Section>

        <Section id="set-theme" title="Tema" description="“Ikuti perangkat” mengikuti mode terang atau gelap di sistem operasi.">
          <ThemePicker />
        </Section>

        <Section id="set-pin" title="PIN transfer" description="Diminta setiap kali mengirim uang. Hindari angka berulang atau berurutan.">
          <PinForm />
        </Section>

        <Section id="set-sessions" title="Perangkat yang masuk" description="Akhiri sesi yang tidak kamu kenali.">
          <Sessions />
        </Section>

        <Section id="set-demo" title="Data demo" description="Semua data fiktif dan hanya tersimpan di browser ini.">
          <ResetDemo />
        </Section>
      </div>
    </div>
  );
};

export default Settings;

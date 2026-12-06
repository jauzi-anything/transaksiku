import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { FlaskConical, X } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import SidebarNav from './SidebarNav';
import Topbar from './Topbar';
import PageSkeleton from './PageSkeleton';
import { titleFor } from './nav';

const BANNER_KEY = 'transaksiku:demo-banner-dismissed';

/** Said once per browser; the footer of the sidebar and the receipt keep a quieter reminder. */
const DemoBanner = () => {
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(BANNER_KEY) === '1');
  if (dismissed) return null;
  const close = () => {
    localStorage.setItem(BANNER_KEY, '1');
    setDismissed(true);
  };
  return (
    <div className="print-hidden flex items-center gap-2 border-b bg-warning-soft py-1 pl-4 pr-1 text-xs leading-snug text-foreground sm:pl-6">
      <FlaskConical className="h-3.5 w-3.5 shrink-0 text-warning-text" aria-hidden="true" />
      <p className="min-w-0 flex-1">
        <strong className="font-semibold">Mode demo.</strong> Semua data fiktif dan hanya tersimpan di browser ini. Tidak ada uang
        sungguhan yang berpindah.
      </p>
      <button
        type="button"
        onClick={close}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted-foreground hover:text-foreground"
        aria-label="Tutup pemberitahuan mode demo"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};

const AppShell = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = `${titleFor(pathname)} · Transaksiku`;
  }, [pathname]);

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Lewati ke konten
      </a>

      <aside className="print-hidden fixed inset-y-0 left-0 z-40 hidden w-64 border-r bg-card lg:block">
        <SidebarNav />
      </aside>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Navigasi utama Transaksiku</SheetDescription>
          <SidebarNav onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="lg:pl-64">
        <Topbar onOpenMenu={() => setMenuOpen(true)} />
        <DemoBanner />
        <main id="main" className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
};

export default AppShell;

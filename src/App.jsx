import { Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import AppShell from '@/components/layout/AppShell';
import AppErrorBoundary from '@/components/common/AppErrorBoundary';
import lazyWithReload from '@/lib/lazyWithReload';
import Index from './pages/Index';
import NotFound from './pages/NotFound';

// Route-level code splitting keeps recharts out of the landing page bundle.
const Dashboard = lazyWithReload(() => import('./pages/Dashboard'));
const Transfer = lazyWithReload(() => import('./pages/Transfer'));
const Rekening = lazyWithReload(() => import('./pages/Rekening'));
const Laporan = lazyWithReload(() => import('./pages/Laporan'));
const Settings = lazyWithReload(() => import('./pages/Settings'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Old /admin/* links keep working.
const LEGACY = {
  dashboard: '',
  rekening: 'rekening',
  transfer: 'transfer',
  laporan: 'laporan',
  settings: 'pengaturan',
};
const LegacyRedirect = () => {
  const { page } = useParams();
  const target = LEGACY[page];
  return <Navigate to={target === undefined ? '/app' : `/app/${target}`.replace(/\/$/, '')} replace />;
};

const App = () => (
  <AppErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem storageKey="transaksiku-theme" disableTransitionOnChange>
        <TooltipProvider delayDuration={200}>
          <Toaster position="top-center" richColors closeButton />
          <BrowserRouter>
            <Suspense fallback={null}>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/app" element={<AppShell />}>
                  <Route index element={<Dashboard />} />
                  <Route path="transfer" element={<Transfer />} />
                  <Route path="rekening" element={<Rekening />} />
                  <Route path="laporan" element={<Laporan />} />
                  <Route path="pengaturan" element={<Settings />} />
                </Route>
                <Route path="/admin" element={<Navigate to="/app" replace />} />
                <Route path="/admin/:page" element={<LegacyRedirect />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </AppErrorBoundary>
);

export default App;

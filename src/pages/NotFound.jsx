import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import Logo from '@/components/common/Logo';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const NotFound = () => {
  useDocumentTitle('Halaman tidak ditemukan');
  return (
  <div className="grid min-h-screen place-items-center bg-background px-6">
    <div className="max-w-sm text-center">
      <Logo className="justify-center" />
      <p className="tabular mt-10 text-6xl font-extrabold tracking-tight text-ink dark:text-foreground">404</p>
      <h1 className="mt-3 text-lg font-semibold">Halaman tidak ditemukan</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Alamat ini tidak ada atau sudah dipindah. Kembali ke ringkasan untuk melanjutkan.
      </p>
      <div className="mt-6 flex justify-center gap-2">
        <Button asChild>
          <Link to="/app">Buka ringkasan</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/">Halaman depan</Link>
        </Button>
      </div>
    </div>
  </div>
);
};

export default NotFound;

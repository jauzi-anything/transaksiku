import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import EmptyState from './EmptyState';

const ErrorState = ({ error, onRetry, title = 'Data gagal dimuat' }) => (
  <EmptyState
    icon={AlertTriangle}
    title={title}
    description={error?.message ?? 'Periksa koneksi, lalu coba lagi.'}
    action={onRetry && <Button variant="outline" onClick={() => onRetry()}>Coba lagi</Button>}
  />
);

export default ErrorState;

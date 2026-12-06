import { Component } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { resetDemoData } from '@/services/api';

/**
 * Last line of defence: without it, any render error leaves a blank page.
 */
class AppErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error(error, info.componentStack);
  }

  handleReset = async () => {
    try {
      await resetDemoData();
    } finally {
      window.location.assign('/app');
    }
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div role="alert" className="grid min-h-screen place-items-center bg-background px-4">
        <div className="max-w-md text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-xl font-bold">Halaman gagal dimuat</h1>
          <p className="mt-2 text-muted-foreground">
            Muat ulang halaman. Jika masih gagal, kembalikan data demo ke kondisi awal.
          </p>
          <p className="mt-3 break-words rounded-md bg-muted px-3 py-2 text-left font-mono text-xs text-muted-foreground">
            {error.message}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Button onClick={() => window.location.reload()}>Muat ulang</Button>
            <Button variant="outline" onClick={this.handleReset}>Reset data demo</Button>
          </div>
        </div>
      </div>
    );
  }
}

export default AppErrorBoundary;

import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, RotateCcw, Settings } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import BankAvatar from '@/components/common/BankAvatar';
import ThemeToggle from './ThemeToggle';
import { titleFor } from './nav';
import { useProfile, useResetDemo } from '@/hooks/queries';

const Topbar = ({ onOpenMenu }) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { data: profile } = useProfile();
  const reset = useResetDemo();
  const [confirmReset, setConfirmReset] = useState(false);

  const handleReset = async () => {
    await reset.mutateAsync();
    setConfirmReset(false);
    toast.success('Data demo dikembalikan ke awal');
    navigate('/app');
  };

  return (
    <header className="print-hidden sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70 sm:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenMenu} aria-label="Buka menu">
        <Menu />
      </Button>
      <p className="text-sm font-semibold lg:hidden">{titleFor(pathname)}</p>

      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-10 gap-2 px-2" aria-label="Menu akun">
              <BankAvatar name={profile?.name ?? ''} bank={profile?.bank} size="sm" />
              <span className="hidden text-sm font-medium sm:inline">{profile?.name}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuLabel className="font-normal">
              <p className="font-semibold">{profile?.name}</p>
              <p className="truncate text-xs text-muted-foreground">{profile?.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/app/pengaturan">
                <Settings className="mr-2 h-4 w-4" /> Pengaturan
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setConfirmReset(true)}>
              <RotateCcw className="mr-2 h-4 w-4" /> Reset data demo
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/">
                <LogOut className="mr-2 h-4 w-4" /> Keluar ke halaman depan
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset data demo?</AlertDialogTitle>
            <AlertDialogDescription>
              Transfer, rekening, dan perubahan profil yang kamu buat akan dihapus. Data contoh dibuat ulang.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); handleReset(); }} disabled={reset.isPending}>
              {reset.isPending ? 'Mereset…' : 'Reset data'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
};

export default Topbar;

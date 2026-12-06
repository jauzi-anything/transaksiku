import { NavLink } from 'react-router-dom';
import Logo from '@/components/common/Logo';
import { NAV_ITEMS } from './nav';
import { cn } from '@/lib/utils';

const SidebarNav = ({ onNavigate }) => (
  <div className="flex h-full flex-col">
    <div className="flex h-16 items-center px-5">
      <NavLink to="/" aria-label="Transaksiku, ke halaman depan" onClick={onNavigate}>
        <Logo />
      </NavLink>
    </div>

    <nav aria-label="Menu utama" className="flex-1 space-y-1 px-3 py-4">
      {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
              isActive
                ? 'bg-secondary font-semibold text-foreground'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                className={cn('h-[18px] w-[18px]', isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground')}
                aria-hidden="true"
              />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>

    <div className="m-3 rounded-lg border border-dashed p-3 text-xs leading-relaxed text-muted-foreground">
      <p className="font-semibold text-foreground">Demo, data fiktif</p>
      PIN transfer: <span className="tabular font-semibold text-foreground">123456</span>
    </div>
  </div>
);

export default SidebarNav;

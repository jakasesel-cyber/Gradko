import { useState } from 'react';
import type { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Building2,
  FilePenLine,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useGradko } from '../../context/GradkoContext';
import { GradkoLogo } from '../brand/GradkoLogo';
import { AlertBanner } from '../ui/AlertBanner';

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/nadzorna-plosca', label: 'Nadzorna plošča', icon: LayoutDashboard },
  { to: '/projekti', label: 'Projekti', icon: Building2 },
  { to: '/gradbeni-dnevnik/nov', label: 'Gradbeni dnevnik', icon: FilePenLine },
  { to: '/porocila', label: 'Poročila', icon: FileText },
];

export function AppLayout({ children }: { children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { session, dataError, logout } = useGradko();
  const navigate = useNavigate();

  const userName = session?.fullName ?? 'Uporabnik';
  const userRole = session?.role ?? 'Vodja gradbišča';

  const handleLogout = async () => {
    await logout();
    setDrawerOpen(false);
    navigate('/prijava');
  };

  const renderNavLinks = (mobile = false) => (
    <nav aria-label="Glavna navigacija" className="flex flex-col gap-gutter-sm">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={() => mobile && setDrawerOpen(false)}
          className={({ isActive }) =>
            [
              'flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg font-label text-label-lg transition-colors duration-state-change',
              mobile ? 'min-h-[44px]' : '',
              isActive
                ? 'bg-primary-container text-on-primary-container'
                : 'text-on-surface-subtle hover:bg-surface-subtle',
            ]
              .filter(Boolean)
              .join(' ')
          }
        >
          <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden print-layout-reset flex flex-col lg:flex-row bg-background text-on-surface">
      {/* Mobilna zgornja vrstica */}
      <header className="no-print lg:hidden sticky top-0 z-30 bg-surface border-b border-outline px-gutter-md py-gutter-sm flex items-center justify-between">
        <NavLink to="/nadzorna-plosca" aria-label="Gradko — Nadzorna plošča">
          <GradkoLogo size="sm" />
        </NavLink>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Odpri navigacijo"
          className="w-11 h-11 rounded-lg border border-outline flex items-center justify-center text-on-surface hover:bg-surface-subtle"
        >
          <Menu className="w-[22px] h-[22px]" aria-hidden="true" />
        </button>
      </header>

      {/* Mobilni navigacijski predal */}
      {drawerOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-on-surface/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw] min-h-screen bg-surface border-r border-outline p-gutter-md flex flex-col justify-between">
            <div className="flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between">
                <GradkoLogo size="md" />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Zapri navigacijo"
                  className="w-11 h-11 rounded-lg flex items-center justify-center text-on-surface-muted hover:bg-surface-subtle"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              {renderNavLinks(true)}
            </div>

            <div className="pt-gutter-md border-t border-outline flex flex-col gap-gutter-sm">
              <div className="flex flex-col px-gutter-sm">
                <span className="font-label text-label-lg text-on-surface">{userName}</span>
                <span className="font-body text-body-sm text-on-surface-muted">
                  {userRole}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-lg text-on-surface-muted hover:bg-surface-subtle hover:text-error font-label text-label-lg text-left"
              >
                <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Odjava</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Namizna leva stranska vrstica */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:shrink-0 lg:h-[100dvh] lg:overflow-y-auto bg-surface border-r border-outline p-gutter-lg flex-col justify-between">
        <div className="flex flex-col gap-gutter-xl">
          <NavLink to="/nadzorna-plosca">
            <GradkoLogo subtitle="Gradbeni dnevnik" size="md" />
          </NavLink>
          {renderNavLinks(false)}
        </div>

        <div className="pt-gutter-md border-t border-outline flex flex-col gap-gutter-md">
          <div className="flex flex-col">
            <span className="font-label text-label-lg text-on-surface">{userName}</span>
            <span className="font-body text-body-sm text-on-surface-muted">
              {userRole}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg text-on-surface-muted hover:bg-surface-subtle hover:text-error font-label text-label-lg transition-colors duration-state-change text-left"
          >
            <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Odjava</span>
          </button>
        </div>
      </aside>

      {/* Glavna vsebina */}
      <main className="flex-1 min-w-0 lg:h-[100dvh] lg:overflow-y-auto print-layout-reset p-gutter-md sm:p-gutter-lg lg:p-gutter-xl">
        {dataError && (
          <div className="max-w-[1120px] mx-auto mb-gutter-lg">
            <AlertBanner
              tone="error"
              title="Napaka pri povezavi s podatkovno bazo"
              message={dataError}
            />
          </div>
        )}
        {children}
      </main>
    </div>
  );
}

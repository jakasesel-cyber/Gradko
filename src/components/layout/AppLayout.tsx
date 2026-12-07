import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Building2,
  ChevronDown,
  ChevronRight,
  Eye,
  FilePenLine,
  FileText,
  Folder,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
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
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);
  const { session, projects, isLoadingData, dataError, logout } = useGradko();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const userName = session?.fullName ?? 'Uporabnik';
  const userRole = session?.role ?? 'Vodja gradbišča';

  const activeProjectIdFromUrl = (() => {
    const detailsMatch = /^\/projekti\/([^/]+)$/.exec(location.pathname);
    if (detailsMatch) return detailsMatch[1];
    if (location.pathname === '/gradbeni-dnevnik/nov') {
      return searchParams.get('projekt');
    }
    return null;
  })();

  useEffect(() => {
    if (
      activeProjectIdFromUrl &&
      projects.some((p) => p.id === activeProjectIdFromUrl)
    ) {
      setExpandedProjectId(activeProjectIdFromUrl);
    }
  }, [activeProjectIdFromUrl, projects]);

  const handleLogout = async () => {
    await logout();
    setDrawerOpen(false);
    navigate('/prijava');
  };

  const handleToggleProject = (projectId: string) => {
    setExpandedProjectId((prev) => (prev === projectId ? null : projectId));
  };

  const renderNavContent = (mobile = false) => (
    <div className="flex flex-col gap-gutter-lg">
      <nav aria-label="Glavna navigacija" className="flex flex-col gap-gutter-sm">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/projekti'}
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

      {/* Ločilna črta in dinamičen seznam projektov */}
      <section
        aria-label="Moji projekti"
        className="pt-gutter-md border-t border-outline flex flex-col gap-gutter-sm"
      >
        <h2 className="px-gutter-md font-label text-label-md text-on-surface-muted uppercase tracking-wider">
          Moji projekti
        </h2>

        {isLoadingData ? (
          <p className="px-gutter-md font-body text-body-sm text-on-surface-muted">
            Nalaganje projektov ...
          </p>
        ) : projects.length === 0 ? (
          <p className="px-gutter-md font-body text-body-sm text-on-surface-muted">
            Še nimate projektov.
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {projects.map((project) => {
              const isExpanded = expandedProjectId === project.id;
              const isDetailsActive = location.pathname === `/projekti/${project.id}`;
              const isNewEntryActive =
                location.pathname === '/gradbeni-dnevnik/nov' &&
                searchParams.get('projekt') === project.id;
              const isProjectActive = isDetailsActive || isNewEntryActive;

              return (
                <li key={project.id} className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => handleToggleProject(project.id)}
                    aria-expanded={isExpanded}
                    title={project.name}
                    className={[
                      'w-full flex items-center justify-between gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg font-label text-label-md transition-colors duration-state-change text-left',
                      mobile ? 'min-h-[44px]' : '',
                      isProjectActive
                        ? 'bg-primary-container text-on-primary-container'
                        : 'text-on-surface-subtle hover:bg-surface-subtle',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <span className="flex items-center gap-gutter-sm min-w-0 flex-1">
                      <Folder
                        className={`w-4 h-4 shrink-0 ${
                          isProjectActive ? 'text-primary' : 'text-on-surface-muted'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{project.name}</span>
                    </span>
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="ml-4 pl-gutter-sm border-l border-outline flex flex-col gap-1">
                      <NavLink
                        to={`/projekti/${project.id}`}
                        onClick={() => mobile && setDrawerOpen(false)}
                        className={[
                          'flex items-center gap-gutter-sm px-gutter-sm py-1.5 rounded-lg font-body text-body-sm transition-colors duration-state-change',
                          mobile ? 'min-h-[40px]' : '',
                          isDetailsActive
                            ? 'text-primary font-label bg-primary-container/60'
                            : 'text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Pregled projekta</span>
                      </NavLink>

                      <NavLink
                        to={`/gradbeni-dnevnik/nov?projekt=${project.id}`}
                        onClick={() => mobile && setDrawerOpen(false)}
                        className={[
                          'flex items-center gap-gutter-sm px-gutter-sm py-1.5 rounded-lg font-body text-body-sm transition-colors duration-state-change',
                          mobile ? 'min-h-[40px]' : '',
                          isNewEntryActive
                            ? 'text-primary font-label bg-primary-container/60'
                            : 'text-on-surface-muted hover:text-on-surface hover:bg-surface-subtle',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Nov dnevni vnos</span>
                      </NavLink>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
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
          <aside className="relative z-50 w-64 max-w-[80vw] h-[100dvh] overflow-hidden bg-surface border-r border-outline p-gutter-md flex flex-col justify-between">
            <div className="flex items-center justify-between shrink-0 pb-gutter-md">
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

            <div className="flex-1 min-h-0 overflow-y-auto pr-1">
              {renderNavContent(true)}
            </div>

            <div className="shrink-0 pt-gutter-md border-t border-outline flex flex-col gap-gutter-sm">
              <div className="flex flex-col px-gutter-sm">
                <span className="font-label text-label-lg text-on-surface truncate">
                  {userName}
                </span>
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
      <aside className="no-print hidden lg:flex lg:w-64 lg:shrink-0 lg:h-[100dvh] lg:overflow-hidden bg-surface border-r border-outline p-gutter-lg flex-col justify-between">
        <div className="shrink-0 pb-gutter-lg">
          <NavLink to="/nadzorna-plosca">
            <GradkoLogo subtitle="Gradbeni dnevnik" size="md" />
          </NavLink>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          {renderNavContent(false)}
        </div>

        <div className="shrink-0 pt-gutter-md border-t border-outline flex flex-col gap-gutter-md">
          <div className="flex flex-col">
            <span className="font-label text-label-lg text-on-surface truncate">
              {userName}
            </span>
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

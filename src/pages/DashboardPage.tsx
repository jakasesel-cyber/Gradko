import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  FolderPlus,
  HardHat,
  Plus,
} from 'lucide-react';
import { useGradko } from '../context/GradkoContext';
import { formatDateSl, formatNumberSl } from '../utils/formatters';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';
import { StatusBadge } from '../components/ui/StatusBadge';

export function DashboardPage() {
  const { projects, entries, isLoadingData, getProjectTotalHours } = useGradko();

  const activeProjects = projects.filter((p) => p.status === 'V izvajanju');
  const completedProjects = projects.filter((p) => p.status === 'Zaključeno');

  const totalHours = projects.reduce(
    (sum, project) => sum + getProjectTotalHours(project.id),
    0,
  );

  const sortedEntries = [...entries].sort((a, b) => b.date.localeCompare(a.date));
  const recentEntries = sortedEntries.slice(0, 3);
  const latestEntryDate = sortedEntries[0] ? formatDateSl(sortedEntries[0].date) : 'Ni vnosov';

  const getProjectName = (projectId: string) =>
    projects.find((p) => p.id === projectId)?.name ?? 'Gradbeni projekt';

  return (
    <div className="max-w-[1120px] mx-auto flex flex-col gap-gutter-lg">
      {/* Glava strani */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg text-on-surface">
            Nadzorna plošča
          </h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Pregled aktivnih gradbišč, opravljenih ur in zadnjih vnosov.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Link
            to="/projekti?nov=1"
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] sm:min-h-[40px] rounded-lg bg-surface text-on-surface border border-outline hover:bg-surface-subtle font-label text-label-lg transition-colors duration-state-change"
          >
            <FolderPlus className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Nov projekt</span>
          </Link>
          <Link
            to="/gradbeni-dnevnik/nov"
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] sm:min-h-[40px] rounded-lg bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors duration-state-change"
          >
            <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Nov dnevni vnos</span>
          </Link>
        </div>
      </header>

      {isLoadingData ? (
        <LoadingState message="Nalaganje pregleda gradbišč ..." />
      ) : (
        <>
          {/* 4 KPI kartice */}
          <section
            aria-label="Ključni kazalniki"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch"
          >
            <Card className="flex flex-col gap-gutter-sm h-full">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-label text-label-md text-on-surface-muted">
                  Aktivni projekti
                </h2>
                <HardHat className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
              </header>
              <p className="font-display text-display-md-mobile sm:text-display-md text-on-surface tabular-nums">
                {activeProjects.length}
              </p>
              <p className="font-body text-body-sm text-on-surface-muted">
                Trenutno v izvajanju
              </p>
            </Card>

            <Card className="flex flex-col gap-gutter-sm h-full">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-label text-label-md text-on-surface-muted">
                  Zaključeni projekti
                </h2>
                <CheckCircle2 className="w-5 h-5 text-success shrink-0" aria-hidden="true" />
              </header>
              <p className="font-display text-display-md-mobile sm:text-display-md text-on-surface tabular-nums">
                {completedProjects.length}
              </p>
              <p className="font-body text-body-sm text-on-surface-muted">
                Uspešno predan naročniku
              </p>
            </Card>

            <Card className="flex flex-col gap-gutter-sm h-full">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-label text-label-md text-on-surface-muted">
                  Skupne delovne ure
                </h2>
                <Clock className="w-5 h-5 text-info shrink-0" aria-hidden="true" />
              </header>
              <p className="font-display text-display-md-mobile sm:text-display-md text-on-surface tabular-nums">
                {formatNumberSl(totalHours, 0)}
              </p>
              <p className="font-body text-body-sm text-on-surface-muted">
                Evidentirano v letu 2026
              </p>
            </Card>

            <Card className="flex flex-col gap-gutter-sm h-full">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-label text-label-md text-on-surface-muted">
                  Število dnevnih vnosov
                </h2>
                <ClipboardList
                  className="w-5 h-5 text-on-surface-muted shrink-0"
                  aria-hidden="true"
                />
              </header>
              <p className="font-display text-display-md-mobile sm:text-display-md text-on-surface tabular-nums">
                {entries.length}
              </p>
              <p className="font-body text-body-sm text-on-surface-muted">
                Zadnji vnos: {latestEntryDate}
              </p>
            </Card>
          </section>

          {/* Dvostolpčna glavna vsebina */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            {/* Aktivni projekti */}
            <Card className="lg:col-span-7 flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Aktivni projekti
                </h2>
                <Link
                  to="/projekti"
                  className="font-label text-label-md text-primary hover:text-primary-hover"
                >
                  Vsi projekti
                </Link>
              </header>

              {activeProjects.length === 0 ? (
                <EmptyState
                  embedded
                  icon={<HardHat className="w-8 h-8" aria-hidden="true" />}
                  title="Ni aktivnih projektov"
                  description="Trenutno ni projektov s statusom V izvajanju. Dodajte nov projekt ali posodobite obstoječega."
                  action={
                    <Link
                      to="/projekti?nov=1"
                      className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-lg bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
                    >
                      <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
                      <span>Nov projekt</span>
                    </Link>
                  }
                />
              ) : (
                <div className="flex flex-col divide-y divide-outline">
                  {activeProjects.map((project) => (
                    <Link
                      key={project.id}
                      to={`/projekti/${project.id}`}
                      className="py-gutter-md first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm hover:bg-surface-subtle -mx-gutter-sm px-gutter-sm rounded-lg transition-colors duration-state-change"
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="font-title text-title-md text-on-surface break-words">
                          {project.name}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-muted break-words">
                          {project.location} · Naročnik: {project.client}
                        </span>
                      </div>
                      <div className="self-start sm:self-center shrink-0">
                        <StatusBadge status={project.status} withDot />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </Card>

            {/* Nedavne aktivnosti */}
            <Card className="lg:col-span-5 flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Nedavne aktivnosti
                </h2>
                <Link
                  to="/porocila"
                  className="font-label text-label-md text-primary hover:text-primary-hover"
                >
                  Poročila
                </Link>
              </header>

              {recentEntries.length === 0 ? (
                <EmptyState
                  embedded
                  icon={<ClipboardList className="w-8 h-8" aria-hidden="true" />}
                  title="Ni nedavnih aktivnosti"
                  description="Dodajte prvi dnevni vnos za spremljanje napredka na gradbišču."
                  action={
                    <Link
                      to="/gradbeni-dnevnik/nov"
                      className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-lg bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
                    >
                      <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
                      <span>Nov dnevni vnos</span>
                    </Link>
                  }
                />
              ) : (
                <div className="flex flex-col gap-gutter-md">
                  {recentEntries.map((entry) => (
                    <article
                      key={entry.id}
                      className="p-gutter-md rounded-lg bg-surface-subtle border border-outline flex flex-col gap-gutter-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                        <span className="font-label text-label-md text-primary tabular-nums">
                          {formatDateSl(entry.date)}
                        </span>
                        <span className="font-label text-label-md text-on-surface-muted tabular-nums">
                          {entry.workers} delavcev · {entry.hours} ur
                        </span>
                      </div>
                      <h3 className="font-title text-title-md text-on-surface break-words">
                        {getProjectName(entry.projectId)}
                      </h3>
                      <p className="font-body text-body-sm text-on-surface-muted line-clamp-2 break-words">
                        {entry.description}
                      </p>
                      <Link
                        to={`/porocila/${entry.id}`}
                        className="font-label text-label-md text-primary hover:text-primary-hover self-start"
                      >
                        Odpri poročilo
                      </Link>
                    </article>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

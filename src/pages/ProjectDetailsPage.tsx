import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ClipboardX,
  FolderX,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useGradko } from '../context/GradkoContext';
import type { DailyEntry, ProjectInput } from '../types/gradko';
import {
  formatDateSl,
  formatEntryCountLabel,
  formatNumberSl,
} from '../utils/formatters';
import { ProjectAiSummaryCard } from '../components/projects/ProjectAiSummaryCard';
import { ProjectFormModal } from '../components/projects/ProjectFormModal';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';
import { ConfirmDialog } from '../components/ui/Modal';
import { ResponsiveTable } from '../components/ui/ResponsiveTable';
import type { TableColumn } from '../components/ui/ResponsiveTable';
import { SitePhotoImage } from '../components/ui/SitePhotoImage';
import { StatusBadge } from '../components/ui/StatusBadge';

export function ProjectDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const {
    projects,
    entries,
    isLoadingData,
    updateProject,
    deleteEntry,
    getProjectTotalHours,
  } = useGradko();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [entryToDelete, setEntryToDelete] = useState<DailyEntry | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const project = useMemo(
    () => projects.find((p) => p.id === id),
    [projects, id],
  );

  const projectEntries = useMemo(
    () =>
      entries
        .filter((e) => e.projectId === id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [entries, id],
  );

  const projectPhotos = useMemo(
    () =>
      projectEntries.flatMap((entry) =>
        entry.photos.map((photo) => ({
          ...photo,
          entryDateLabel: photo.dateLabel || formatDateSl(entry.date),
        })),
      ),
    [projectEntries],
  );

  if (isLoadingData) {
    return (
      <div className="max-w-[1120px] mx-auto">
        <LoadingState message="Nalaganje podrobnosti projekta ..." />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="max-w-[1120px] mx-auto flex flex-col gap-gutter-lg">
        <Link
          to="/projekti"
          className="inline-flex items-center gap-1 min-h-[44px] font-label text-label-md text-on-surface-muted hover:text-primary self-start"
        >
          <ArrowLeft className="w-[18px] h-[18px]" aria-hidden="true" />
          <span>Nazaj na projekte</span>
        </Link>
        <EmptyState
          icon={<FolderX className="w-9 h-9" aria-hidden="true" />}
          title="Projekt ni najden"
          description="Izbrani projekt ne obstaja ali pa je bil izbrisan."
          action={
            <Link
              to="/projekti"
              className="inline-flex items-center justify-center px-gutter-md py-gutter-sm min-h-[44px] rounded-lg bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
            >
              Nazaj na seznam projektov
            </Link>
          }
        />
      </div>
    );
  }

  const totalHours = getProjectTotalHours(project.id);

  const handleSaveEdit = async (input: ProjectInput, editId?: string) => {
    if (!editId) return;
    await updateProject(editId, input);
    setToastMessage('Podatki projekta so bili posodobljeni.');
  };

  const handleConfirmDeleteEntry = async () => {
    if (!entryToDelete) return;
    setDeleting(true);
    try {
      await deleteEntry(entryToDelete.id);
      setToastMessage('Dnevni vnos je bil izbrisan.');
      setEntryToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const entryColumns: TableColumn<DailyEntry>[] = [
    {
      key: 'date',
      header: 'Datum',
      cellClassName: 'tabular-nums whitespace-nowrap',
      render: (e) => (
        <span className="font-label text-label-lg text-on-surface">
          {formatDateSl(e.date)}
        </span>
      ),
    },
    {
      key: 'weather',
      header: 'Vreme',
      cellClassName: 'whitespace-nowrap',
      render: (e) => (
        <span className="font-body text-body-md text-on-surface-muted">
          {e.weather || '—'}
        </span>
      ),
    },
    {
      key: 'summary',
      header: 'Povzetek opravljenih del',
      headerClassName: 'min-w-[180px]',
      cellClassName: 'min-w-[180px]',
      render: (e) => (
        <span className="font-body text-body-md text-on-surface line-clamp-2">
          {e.description}
        </span>
      ),
    },
    {
      key: 'workers',
      header: 'Delavci',
      align: 'right',
      cellClassName: 'tabular-nums',
      render: (e) => (
        <span className="font-body text-body-md text-on-surface">{e.workers}</span>
      ),
    },
    {
      key: 'hours',
      header: 'Ure',
      align: 'right',
      cellClassName: 'tabular-nums',
      render: (e) => (
        <span className="font-body text-body-md text-on-surface">{e.hours}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Dejanja',
      align: 'right',
      cellClassName: 'whitespace-nowrap',
      render: (e) => (
        <div className="inline-flex items-center gap-gutter-sm">
          <Link
            to={`/porocila/${e.id}`}
            className="font-label text-label-md text-primary hover:text-primary-hover"
          >
            Odpri poročilo
          </Link>
          <button
            type="button"
            onClick={() => setEntryToDelete(e)}
            aria-label={`Izbriši vnos z dne ${formatDateSl(e.date)}`}
            className="p-1.5 rounded-lg text-on-surface-muted hover:text-error hover:bg-error-container transition-colors duration-state-change"
          >
            <Trash2 className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-[1120px] mx-auto flex flex-col gap-gutter-lg">
      {/* Drobtinica + glava */}
      <div className="flex flex-col gap-gutter-sm print-hide-when-ai-summary">
        <Link
          to="/projekti"
          className="inline-flex items-center gap-1 min-h-[44px] font-label text-label-md text-on-surface-muted hover:text-primary self-start"
        >
          <ArrowLeft className="w-[18px] h-[18px]" aria-hidden="true" />
          <span>Nazaj na projekte</span>
        </Link>

        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm min-w-0">
            <h1 className="font-headline text-headline-lg text-on-surface text-balance break-words">
              {project.name}
            </h1>
            <StatusBadge status={project.status} withDot />
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Button
              variant="secondary"
              onClick={() => setEditModalOpen(true)}
              icon={<Pencil className="w-[18px] h-[18px]" aria-hidden="true" />}
            >
              Uredi projekt
            </Button>
            <Link
              to={`/gradbeni-dnevnik/nov?projekt=${project.id}`}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] sm:min-h-[40px] rounded-lg bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors duration-state-change"
            >
              <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Nov dnevni vnos</span>
            </Link>
          </div>
        </header>
      </div>

      {toastMessage && (
        <AlertBanner
          tone="success"
          message={toastMessage}
          onClose={() => setToastMessage('')}
        />
      )}

      {/* Metapodatki projekta */}
      <Card className="flex flex-col gap-gutter-lg print-hide-when-ai-summary">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-muted">Lokacija</span>
            <span className="font-body text-body-md text-on-surface break-words">
              {project.location}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-muted">Naročnik</span>
            <span className="font-body text-body-md text-on-surface break-words">
              {project.client}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-muted">
              Nadzorni inženir
            </span>
            <span className="font-body text-body-md text-on-surface break-words">
              {project.supervisorName || 'Ni vneseno'}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-muted">
              Datum začetka
            </span>
            <span className="font-body text-body-md text-on-surface tabular-nums">
              {formatDateSl(project.startDate)}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-muted">
              Predviden zaključek
            </span>
            <span className="font-body text-body-md text-on-surface tabular-nums">
              {formatDateSl(project.expectedEndDate)}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-muted">
              Skupne delovne ure
            </span>
            <span className="font-title text-title-md text-primary tabular-nums">
              {formatNumberSl(totalHours, 0)} ur
            </span>
          </div>
        </div>

        <div className="pt-gutter-md border-t border-outline flex flex-col gap-1">
          <span className="font-label text-label-md text-on-surface-muted">
            Opis projekta
          </span>
          <p className="font-body text-body-md text-on-surface-subtle max-w-prose text-pretty">
            {project.description}
          </p>
        </div>
      </Card>

      {/* AI-povzetek napredka */}
      <ProjectAiSummaryCard project={project} entries={projectEntries} />

      {/* Vnosi v gradbeni dnevnik */}
      <Card className="flex flex-col gap-gutter-md print-hide-when-ai-summary">
        <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-on-surface">
            Vnosi v gradbeni dnevnik
          </h2>
          <span className="font-label text-label-md text-on-surface-muted tabular-nums whitespace-nowrap shrink-0">
            {formatEntryCountLabel(projectEntries.length)}
          </span>
        </header>

        {projectEntries.length === 0 ? (
          <EmptyState
            embedded
            icon={<ClipboardX className="w-8 h-8" aria-hidden="true" />}
            title="Ni evidentiranih dnevnih vnosov"
            description="Za ta projekt še ni dodanih vnosov v gradbeni dnevnik."
            action={
              <Link
                to={`/gradbeni-dnevnik/nov?projekt=${project.id}`}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-lg bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
              >
                <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
                <span>Nov dnevni vnos</span>
              </Link>
            }
          />
        ) : (
          <ResponsiveTable
            items={projectEntries}
            columns={entryColumns}
            getKey={(e) => e.id}
            tableWrapperClassName="overflow-x-auto border border-outline rounded-lg"
            renderMobileCard={(e) => (
              <article className="bg-surface-subtle border border-outline rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-lg text-on-surface tabular-nums">
                    {formatDateSl(e.date)}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-muted">
                    {e.weather || '—'}
                  </span>
                </div>
                <p className="font-body text-body-md text-on-surface text-pretty break-words">
                  {e.description}
                </p>
                <div className="flex flex-wrap items-center gap-gutter-md font-body text-body-sm text-on-surface-subtle">
                  <span>
                    Delavci:{' '}
                    <strong className="font-label text-on-surface tabular-nums">
                      {e.workers}
                    </strong>
                  </span>
                  <span>
                    Delovne ure:{' '}
                    <strong className="font-label text-primary tabular-nums">
                      {e.hours} ur
                    </strong>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline">
                  <Link
                    to={`/porocila/${e.id}`}
                    className="flex-1 inline-flex items-center justify-center px-gutter-md py-gutter-sm min-h-[44px] rounded-lg bg-surface border border-outline font-label text-label-md text-primary hover:bg-surface-variant"
                  >
                    Odpri poročilo
                  </Link>
                  <button
                    type="button"
                    onClick={() => setEntryToDelete(e)}
                    className="inline-flex items-center justify-center gap-1 px-gutter-md py-gutter-sm min-h-[44px] rounded-lg bg-surface border border-error font-label text-label-md text-error hover:bg-error-container"
                  >
                    <Trash2 className="w-[18px] h-[18px]" aria-hidden="true" />
                    <span>Izbriši</span>
                  </button>
                </div>
              </article>
            )}
          />
        )}
      </Card>

      {/* Fotografije gradbišča */}
      <Card className="flex flex-col gap-gutter-md print-hide-when-ai-summary">
        <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-on-surface">
            Fotografije gradbišča
          </h2>
          <span className="font-body text-body-sm text-on-surface-muted whitespace-nowrap">
            Zadnji posnetki z objekta
          </span>
        </header>

        {projectPhotos.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-muted">
            Za ta projekt še ni naloženih fotografij. Fotografije lahko priložite ob novem dnevnem vnosu.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            {projectPhotos.slice(0, 6).map((photo) => (
              <figure key={photo.id} className="flex flex-col gap-gutter-sm">
                <SitePhotoImage
                  src={photo.url}
                  alt={photo.caption || photo.filename}
                  className="w-full h-48 object-cover rounded-lg border border-outline"
                />
                <figcaption className="font-body text-body-sm text-on-surface-muted break-words">
                  {photo.entryDateLabel} · {photo.caption || photo.filename}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </Card>

      {/* Urejanje projekta */}
      <ProjectFormModal
        open={editModalOpen}
        project={project}
        onClose={() => setEditModalOpen(false)}
        onSave={handleSaveEdit}
      />

      {/* Potrditev izbrisa dnevnega vnosa */}
      <ConfirmDialog
        open={Boolean(entryToDelete)}
        title="Izbris dnevnega vnosa"
        description={
          entryToDelete
            ? `Ali ste prepričani, da želite trajno izbrisati dnevni vnos z dne ${formatDateSl(entryToDelete.date)}?`
            : ''
        }
        confirmLabel="Izbriši vnos"
        onConfirm={handleConfirmDeleteEntry}
        onCancel={() => setEntryToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Eye, FolderX, Pencil, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useGradko } from '../context/GradkoContext';
import type { Project, ProjectInput, ProjectStatus } from '../types/gradko';
import { formatDateSl } from '../utils/formatters';
import { ProjectFormModal } from '../components/projects/ProjectFormModal';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';
import { ConfirmDialog } from '../components/ui/Modal';
import { ResponsiveTable } from '../components/ui/ResponsiveTable';
import type { TableColumn } from '../components/ui/ResponsiveTable';
import { StatusBadge } from '../components/ui/StatusBadge';

export function ProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { projects, isLoadingData, createProject, updateProject, deleteProject } = useGradko();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    if (searchParams.get('nov') === '1' || window.location.hash === '#nov-projekt') {
      setEditingProject(null);
      setModalOpen(true);
      if (searchParams.get('nov') === '1') {
        const next = new URLSearchParams(searchParams);
        next.delete('nov');
        setSearchParams(next, { replace: true });
      }
    }
  }, [searchParams, setSearchParams]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [projects, searchQuery, statusFilter]);

  const handleOpenCreate = () => {
    setEditingProject(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (project: Project) => {
    setEditingProject(project);
    setModalOpen(true);
  };

  const handleSaveProject = async (input: ProjectInput, editId?: string) => {
    if (editId) {
      await updateProject(editId, input);
      setToastMessage('Spremembe projekta so bile shranjene.');
    } else {
      await createProject(input);
      setToastMessage('Nov projekt je bil uspešno dodan.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!projectToDelete) return;
    setDeleting(true);
    try {
      await deleteProject(projectToDelete.id);
      setToastMessage(`Projekt "${projectToDelete.name}" je bil izbrisan.`);
      setProjectToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
  };

  const columns: TableColumn<Project>[] = [
    {
      key: 'name',
      header: 'Naziv projekta',
      render: (p) => (
        <Link
          to={`/projekti/${p.id}`}
          className="font-label text-label-lg text-on-surface hover:text-primary transition-colors duration-state-change"
        >
          {p.name}
        </Link>
      ),
    },
    {
      key: 'location',
      header: 'Lokacija gradbišča',
      render: (p) => (
        <span className="font-body text-body-md text-on-surface-muted">{p.location}</span>
      ),
    },
    {
      key: 'client',
      header: 'Naročnik',
      render: (p) => (
        <span className="font-body text-body-md text-on-surface-subtle">{p.client}</span>
      ),
    },
    {
      key: 'startDate',
      header: 'Datum začetka',
      headerClassName: 'whitespace-nowrap',
      cellClassName: 'tabular-nums whitespace-nowrap',
      render: (p) => (
        <span className="font-body text-body-md text-on-surface-muted">
          {formatDateSl(p.startDate)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => <StatusBadge status={p.status} />,
    },
    {
      key: 'actions',
      header: 'Dejanja',
      align: 'right',
      render: (p) => (
        <div className="inline-flex items-center gap-1">
          <Link
            to={`/projekti/${p.id}`}
            aria-label={`Ogled projekta ${p.name}`}
            className="p-1.5 rounded-lg text-on-surface-muted hover:text-primary hover:bg-surface-variant transition-colors duration-state-change"
          >
            <Eye className="w-[18px] h-[18px]" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => handleOpenEdit(p)}
            aria-label={`Uredi projekt ${p.name}`}
            className="p-1.5 rounded-lg text-on-surface-muted hover:text-primary hover:bg-surface-variant transition-colors duration-state-change"
          >
            <Pencil className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setProjectToDelete(p)}
            aria-label={`Izbriši projekt ${p.name}`}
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
      {/* Glava */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg text-on-surface">Projekti</h1>
          <p className="font-body text-body-md text-on-surface-muted">
            Upravljanje gradbenih projektov, lokacij, naročnikov in statusov.
          </p>
        </div>
        <Button
          onClick={handleOpenCreate}
          icon={<Plus className="w-[18px] h-[18px]" aria-hidden="true" />}
          className="self-start sm:self-auto"
        >
          Nov projekt
        </Button>
      </header>

      {/* Povratna informacija */}
      {toastMessage && (
        <AlertBanner
          tone="success"
          message={toastMessage}
          onClose={() => setToastMessage('')}
        />
      )}

      {/* Iskalnik in filter */}
      <Card padding="md" className="flex flex-col sm:flex-row gap-gutter-md items-stretch sm:items-center justify-between">
        <label className="relative flex items-center flex-1">
          <Search
            className="w-5 h-5 text-on-surface-muted absolute left-3 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Išči po nazivu, lokaciji ali naročniku ..."
            className="w-full rounded-lg border border-outline bg-surface pl-10 pr-gutter-md py-gutter-sm min-h-[44px] sm:min-h-[40px] text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </label>

        <div className="flex items-center gap-gutter-sm">
          <label
            htmlFor="status-filter"
            className="font-label text-label-md text-on-surface-muted whitespace-nowrap"
          >
            Status:
          </label>
          <select
            id="status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ProjectStatus)}
            className="flex-1 sm:flex-initial rounded-lg border border-outline bg-surface px-gutter-md py-gutter-sm min-h-[44px] sm:min-h-[40px] text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
          >
            <option value="all">Vsi statusi</option>
            <option value="Načrtovano">Načrtovano</option>
            <option value="V izvajanju">V izvajanju</option>
            <option value="Zaključeno">Zaključeno</option>
          </select>
        </div>
      </Card>

      {/* Seznam ali prazno stanje */}
      {isLoadingData ? (
        <LoadingState message="Nalaganje projektov ..." />
      ) : filteredProjects.length === 0 ? (
        <EmptyState
          icon={<FolderX className="w-9 h-9" aria-hidden="true" />}
          title="Ni najdenih projektov"
          description={
            projects.length === 0
              ? 'Trenutno še ni ustvarjenih gradbenih projektov. Dodajte svoj prvi projekt.'
              : 'Noben gradbeni projekt ne ustreza izbranim filtrom. Ponastavite iskanje ali dodajte nov projekt.'
          }
          action={
            projects.length === 0 ? (
              <Button
                onClick={handleOpenCreate}
                icon={<Plus className="w-[18px] h-[18px]" aria-hidden="true" />}
              >
                Nov projekt
              </Button>
            ) : (
              <Button
                variant="secondary"
                onClick={handleResetFilters}
                icon={<RotateCcw className="w-[18px] h-[18px]" aria-hidden="true" />}
              >
                Ponastavi filtre
              </Button>
            )
          }
        />
      ) : (
        <ResponsiveTable
          items={filteredProjects}
          columns={columns}
          getKey={(p) => p.id}
          renderMobileCard={(p) => (
            <article className="bg-surface border border-outline rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
              <div className="flex items-start justify-between gap-gutter-sm">
                <Link
                  to={`/projekti/${p.id}`}
                  className="font-title text-title-md text-on-surface hover:text-primary min-w-0 break-words"
                >
                  {p.name}
                </Link>
                <div className="shrink-0">
                  <StatusBadge status={p.status} />
                </div>
              </div>
              <p className="font-body text-body-sm text-on-surface-muted break-words">
                {p.location}
              </p>
              <p className="font-body text-body-sm text-on-surface-subtle break-words">
                Naročnik: {p.client} · Začetek:{' '}
                <span className="tabular-nums">{formatDateSl(p.startDate)}</span>
              </p>
              <div className="flex flex-wrap items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline">
                <Link
                  to={`/projekti/${p.id}`}
                  className="px-gutter-md py-1.5 min-h-[40px] inline-flex items-center rounded-lg border border-outline text-label-md font-label text-on-surface hover:bg-surface-subtle"
                >
                  Ogled
                </Link>
                <button
                  type="button"
                  onClick={() => handleOpenEdit(p)}
                  className="px-gutter-md py-1.5 min-h-[40px] inline-flex items-center rounded-lg border border-outline text-label-md font-label text-on-surface hover:bg-surface-subtle"
                >
                  Uredi
                </button>
                <button
                  type="button"
                  onClick={() => setProjectToDelete(p)}
                  className="px-gutter-md py-1.5 min-h-[40px] inline-flex items-center rounded-lg border border-error text-label-md font-label text-error hover:bg-error-container"
                >
                  Izbriši
                </button>
              </div>
            </article>
          )}
        />
      )}

      {/* Modal za ustvarjanje / urejanje projekta */}
      <ProjectFormModal
        open={modalOpen}
        project={editingProject}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveProject}
      />

      {/* Potrditveni dialog za izbris */}
      <ConfirmDialog
        open={Boolean(projectToDelete)}
        title="Izbris projekta"
        description={
          projectToDelete
            ? `Ali ste prepričani, da želite trajno izbrisati projekt "${projectToDelete.name}" in vse povezane vnose?`
            : ''
        }
        confirmLabel="Izbriši projekt"
        onConfirm={handleConfirmDelete}
        onCancel={() => setProjectToDelete(null)}
        loading={deleting}
      />
    </div>
  );
}

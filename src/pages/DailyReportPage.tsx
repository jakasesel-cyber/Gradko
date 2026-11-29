import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FileDown, FileText, Pencil, Plus } from 'lucide-react';
import { useGradko } from '../context/GradkoContext';
import { formatDateSl, formatNumberSl } from '../utils/formatters';
import { GradkoLogo } from '../components/brand/GradkoLogo';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { LoadingState } from '../components/ui/LoadingState';
import { SitePhotoImage } from '../components/ui/SitePhotoImage';

export function DailyReportPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { entries, projects, isLoadingData } = useGradko();

  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState('');

  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => b.date.localeCompare(a.date)),
    [entries],
  );

  const activeEntry = useMemo(() => {
    if (id) return entries.find((e) => e.id === id);
    return sortedEntries[0];
  }, [id, entries, sortedEntries]);

  const project = useMemo(
    () => (activeEntry ? projects.find((p) => p.id === activeEntry.projectId) : undefined),
    [activeEntry, projects],
  );

  const handleExportPdf = () => {
    if (!activeEntry) return;
    setExportingPdf(true);
    setPdfNotice('');

    window.setTimeout(() => {
      setExportingPdf(false);
      setPdfNotice(
        `PDF dokument poročila št. ${activeEntry.reportNumber} je pripravljen. V oknu za tiskanje izberite »Shrani kot PDF«.`,
      );
      window.print();
    }, 250);
  };

  if (isLoadingData) {
    return (
      <div className="max-w-[920px] mx-auto">
        <LoadingState message="Nalaganje dnevnega poročila ..." />
      </div>
    );
  }

  if (!activeEntry) {
    return (
      <div className="max-w-[920px] mx-auto flex flex-col gap-gutter-lg">
        <EmptyState
          icon={<FileText className="w-9 h-9" aria-hidden="true" />}
          title="Dnevno poročilo ni na voljo"
          description="Izbrano poročilo ne obstaja ali pa v sistemu še ni evidentiranih dnevnih vnosov."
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
      </div>
    );
  }

  return (
    <div className="max-w-[920px] mx-auto flex flex-col gap-gutter-lg">
      {/* Orodna vrstica (skrita pri tisku) */}
      <header className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Link
            to={project ? `/projekti/${project.id}` : '/projekti'}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] sm:min-h-[40px] rounded-lg bg-surface text-on-surface border border-outline hover:bg-surface-subtle font-label text-label-lg"
          >
            <ArrowLeft className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Nazaj na projekt</span>
          </Link>

          {sortedEntries.length > 1 && (
            <select
              aria-label="Izberi dnevno poročilo"
              value={activeEntry.id}
              onChange={(e) => navigate(`/porocila/${e.target.value}`)}
              className="rounded-lg border border-outline bg-surface px-gutter-md py-gutter-sm min-h-[44px] sm:min-h-[40px] text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary max-w-full"
            >
              {sortedEntries.map((entry) => {
                const entryProj = projects.find((p) => p.id === entry.projectId);
                return (
                  <option key={entry.id} value={entry.id}>
                    {entry.reportNumber} · {formatDateSl(entry.date)}
                    {entryProj ? ` (${entryProj.name})` : ''}
                  </option>
                );
              })}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Link
            to={`/gradbeni-dnevnik/${activeEntry.id}/uredi`}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] sm:min-h-[40px] rounded-lg bg-surface text-on-surface border border-outline hover:bg-surface-subtle font-label text-label-lg"
          >
            <Pencil className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Uredi vnos</span>
          </Link>
          <Button
            onClick={handleExportPdf}
            loading={exportingPdf}
            loadingText="Priprava PDF ..."
            icon={<FileDown className="w-[18px] h-[18px]" aria-hidden="true" />}
          >
            Izvozi PDF
          </Button>
        </div>
      </header>

      {pdfNotice && (
        <AlertBanner
          tone="success"
          message={pdfNotice}
          onClose={() => setPdfNotice('')}
          className="no-print"
        />
      )}

      {/* Uradni list poročila */}
      <article className="print-sheet bg-surface border border-outline rounded-lg p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
        {/* Glava dokumenta */}
        <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-gutter-md pb-gutter-lg border-b border-outline">
          <GradkoLogo subtitle="Digitalni gradbeni dnevnik" size="lg" />

          <div className="flex flex-col sm:text-right gap-1">
            <h1 className="font-headline text-headline-md text-on-surface text-balance">
              Dnevno poročilo št. {activeEntry.reportNumber}
            </h1>
            <span className="font-body text-body-md text-on-surface-muted tabular-nums">
              Datum poročila: {formatDateSl(activeEntry.date)}
            </span>
          </div>
        </header>

        {/* Podatki o projektu in razmerah */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md bg-surface-subtle border border-outline rounded-lg p-gutter-md print-break-inside-avoid">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-muted">Projekt</span>
            <span className="font-label text-label-lg text-on-surface break-words">
              {project?.name ?? 'Neznan projekt'}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-muted">
              Lokacija gradbišča
            </span>
            <span className="font-body text-body-md text-on-surface break-words">
              {project?.location ?? '—'}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-muted">Naročnik</span>
            <span className="font-body text-body-md text-on-surface break-words">
              {project?.client ?? '—'}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-muted">
              Vremenske razmere
            </span>
            <span className="font-body text-body-md text-on-surface">
              {activeEntry.weather}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-muted">
              Število delavcev
            </span>
            <span className="font-title text-title-md text-on-surface tabular-nums">
              {activeEntry.workers} delavcev
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface-muted">
              Skupno število delovnih ur
            </span>
            <span className="font-title text-title-md text-primary tabular-nums">
              {activeEntry.hours} ur
            </span>
          </div>
        </section>

        {/* Opis del */}
        <section className="flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-md text-on-surface">
            Opis opravljenih gradbenih del
          </h2>
          <p className="font-body text-body-md text-on-surface-subtle max-w-prose text-pretty whitespace-pre-line">
            {activeEntry.description}
          </p>
        </section>

        {/* Porabljen material */}
        <section className="flex flex-col gap-gutter-sm print-break-inside-avoid">
          <h2 className="font-title text-title-md text-on-surface">Porabljen material</h2>
          {activeEntry.materials.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-muted">
              V tem dnevnem vnosu ni evidentirane porabe materiala.
            </p>
          ) : (
            <>
              {/* Namizna in tiskalna tabela */}
              <div className="hidden sm:block print:block border border-outline rounded-lg overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-surface-subtle border-b border-outline">
                    <tr>
                      <th
                        scope="col"
                        className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-muted"
                      >
                        Material
                      </th>
                      <th
                        scope="col"
                        className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-muted text-right"
                      >
                        Količina
                      </th>
                      <th
                        scope="col"
                        className="px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-muted whitespace-nowrap"
                      >
                        Merska enota
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {activeEntry.materials.map((mat) => (
                      <tr key={mat.id}>
                        <td className="px-gutter-md py-gutter-sm font-body text-body-md text-on-surface">
                          {mat.name}
                        </td>
                        <td className="px-gutter-md py-gutter-sm font-body text-body-md text-on-surface text-right tabular-nums">
                          {formatNumberSl(mat.quantity)}
                        </td>
                        <td className="px-gutter-md py-gutter-sm font-body text-body-md text-on-surface-muted">
                          {mat.unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobilne kartice za materiale */}
              <div className="sm:hidden print:hidden flex flex-col gap-gutter-sm">
                {activeEntry.materials.map((mat) => (
                  <div
                    key={mat.id}
                    className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-lg border border-outline bg-surface-subtle"
                  >
                    <span className="font-body text-body-md text-on-surface break-words">
                      {mat.name}
                    </span>
                    <span className="font-label text-label-lg text-on-surface tabular-nums whitespace-nowrap shrink-0">
                      {formatNumberSl(mat.quantity)} {mat.unit}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Fotografije z gradbišča */}
        <section className="flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-md text-on-surface">
            Fotografije z gradbišča
          </h2>
          {activeEntry.photos.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-muted">
              Temu dnevnemu poročilu ni priloženih fotografij.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              {activeEntry.photos.map((photo, index) => (
                <figure
                  key={photo.id}
                  className="flex flex-col gap-1 print-break-inside-avoid"
                >
                  <SitePhotoImage
                    src={photo.url}
                    alt={photo.caption || photo.filename}
                    className="w-full h-48 object-cover rounded-lg border border-outline"
                  />
                  <figcaption className="font-body text-body-sm text-on-surface-muted break-words">
                    Slika {index + 1}: {photo.caption || photo.filename}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </section>

        {/* Dodatne opombe */}
        <section className="flex flex-col gap-gutter-sm pt-gutter-md border-t border-outline print-break-inside-avoid">
          <h2 className="font-title text-title-md text-on-surface">Dodatne opombe</h2>
          <p className="font-body text-body-md text-on-surface-subtle max-w-prose whitespace-pre-line">
            {activeEntry.notes || 'Brez dodatnih opomb.'}
          </p>
        </section>

        {/* Podpisi */}
        <footer className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-lg pt-gutter-lg border-t border-outline print-break-inside-avoid">
          <div className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface-muted">
              Odgovorni vodja del
            </span>
            <span className="font-label text-label-lg text-on-surface">
              {activeEntry.siteManagerName || 'Ni vneseno'}
            </span>
          </div>
          <div className="flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface-muted">
              Nadzorni inženir
            </span>
            <span className="font-label text-label-lg text-on-surface">
              {project?.supervisorName || activeEntry.supervisorName || 'Ni vneseno'}
            </span>
          </div>
        </footer>
      </article>
    </div>
  );
}

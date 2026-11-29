import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Camera, Plus, Trash2, X } from 'lucide-react';
import { useGradko } from '../context/GradkoContext';
import type { MaterialItem, MaterialUnit, SitePhoto } from '../types/gradko';
import { formatDateSl } from '../utils/formatters';
import { AlertBanner } from '../components/ui/AlertBanner';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { InputField, SelectField, TextareaField } from '../components/ui/FormFields';
import { LoadingState } from '../components/ui/LoadingState';
import { SitePhotoImage } from '../components/ui/SitePhotoImage';

const MATERIAL_UNITS: MaterialUnit[] = ['m³', 't', 'kg', 'm²', 'm', 'kos'];

interface MaterialDraft {
  id: string;
  name: string;
  quantity: string;
  unit: MaterialUnit;
}

const DEFAULT_DRAFT_MATERIALS: MaterialDraft[] = [
  { id: 'mat-draft-1', name: 'Beton C25/30', quantity: '24.5', unit: 'm³' },
  { id: 'mat-draft-2', name: 'Armaturne mreže Q335', quantity: '18', unit: 'kos' },
  { id: 'mat-draft-3', name: 'Distančniki za armaturo 30 mm', quantity: '120', unit: 'kos' },
];

const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Napaka pri branju slike'));
    reader.readAsDataURL(file);
  });
}

export function DailyEntryFormPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    projects,
    entries,
    session,
    isLoadingData,
    createEntry,
    updateEntry,
  } = useGradko();

  const existingEntry = id ? entries.find((e) => e.id === id) : undefined;
  const isEditing = Boolean(existingEntry);

  const [projectId, setProjectId] = useState('');
  const [date, setDate] = useState('2026-11-28');
  const [weather, setWeather] = useState('Oblačno, 6 °C, brez padavin');
  const [workers, setWorkers] = useState('14');
  const [hours, setHours] = useState('112');
  const [description, setDescription] = useState(
    'Betoniranje temeljne plošče v sektorju B z avtomešalci in črpalko. Izvedeno vibriranje betona ter kontrola zaščitnega sloja armature pred zalivanjem.',
  );
  const [materials, setMaterials] = useState<MaterialDraft[]>(DEFAULT_DRAFT_MATERIALS);
  const [photos, setPhotos] = useState<SitePhoto[]>([]);
  const [notes, setNotes] = useState(
    'Opravljen redni pregled gradbišča s strani odgovornega nadzornika (ing. Gregor Vidmar). Brez pripomb.',
  );

  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (existingEntry) {
      setProjectId(existingEntry.projectId);
      setDate(existingEntry.date);
      setWeather(existingEntry.weather);
      setWorkers(String(existingEntry.workers));
      setHours(String(existingEntry.hours));
      setDescription(existingEntry.description);
      setMaterials(
        existingEntry.materials.length > 0
          ? existingEntry.materials.map((m) => ({
              id: m.id,
              name: m.name,
              quantity: String(m.quantity),
              unit: m.unit,
            }))
          : [{ id: `mat-${Date.now()}`, name: '', quantity: '', unit: 'm³' }],
      );
      setPhotos(existingEntry.photos);
      setNotes(existingEntry.notes);
      return;
    }

    const queryProjectId = searchParams.get('projekt');
    if (queryProjectId && projects.some((p) => p.id === queryProjectId)) {
      setProjectId(queryProjectId);
    } else if (!projectId && projects.length > 0) {
      setProjectId(projects[0].id);
    }
  }, [existingEntry, projects, searchParams, projectId]);

  const handleAddMaterial = () => {
    setMaterials((prev) => [
      ...prev,
      { id: `mat-${Date.now()}-${prev.length}`, name: '', quantity: '', unit: 'm³' },
    ]);
  };

  const handleRemoveMaterial = (rowId: string) => {
    setMaterials((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== rowId) : prev));
  };

  const handleMaterialChange = (
    rowId: string,
    field: keyof MaterialDraft,
    value: string,
  ) => {
    setMaterials((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, [field]: value } : row)),
    );
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const uploadedPhotos: SitePhoto[] = [];
    const rejectedMessages: string[] = [];

    for (const file of Array.from(files)) {
      if (!ALLOWED_PHOTO_MIME_TYPES.has(file.type)) {
        rejectedMessages.push(
          `Datoteka »${file.name}« ni v podprtem formatu (dovoljeni so JPEG, PNG in WebP).`,
        );
        continue;
      }
      if (file.size > MAX_PHOTO_SIZE_BYTES) {
        rejectedMessages.push(
          `Datoteka »${file.name}« presega največjo dovoljeno velikost 5 MB.`,
        );
        continue;
      }

      try {
        const dataUrl = await fileToDataUrl(file);
        uploadedPhotos.push({
          id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          url: dataUrl,
          filename: file.name,
          caption: file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
          dateLabel: formatDateSl(date),
        });
      } catch {
        rejectedMessages.push(`Datoteke »${file.name}« ni bilo mogoče prebrati.`);
      }
    }

    if (uploadedPhotos.length > 0) {
      setPhotos((prev) => [...prev, ...uploadedPhotos]);
    }
    if (rejectedMessages.length > 0) {
      setErrorMessage(rejectedMessages.join(' '));
    }
    e.target.value = '';
  };

  const handleRemovePhoto = (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const workerCount = Number(workers);
    const totalHours = Number(hours);

    if (!projectId) {
      setErrorMessage('Izberite gradbeni projekt.');
      return;
    }

    if (!date) {
      setErrorMessage('Izberite veljaven datum vnosa.');
      return;
    }

    if (!description.trim() || workerCount < 1 || totalHours < 1) {
      setErrorMessage(
        'Izpolnite vsa obvezna polja (opis opravljenih del, število delavcev in delovne ure).',
      );
      return;
    }

    const validMaterials: MaterialItem[] = [];
    for (const row of materials) {
      const trimmedName = row.name.trim();
      const qty = Number(row.quantity);
      if (!trimmedName && !row.quantity) continue;
      if (!trimmedName || !Number.isFinite(qty) || qty <= 0) {
        setErrorMessage(
          'Pri vsakem dodanem materialu vnesite naziv materiala in pozitivno količino.',
        );
        return;
      }
      validMaterials.push({
        id: row.id,
        name: trimmedName,
        quantity: qty,
        unit: row.unit,
      });
    }

    setSubmitting(true);
    try {
      const payload = {
        projectId,
        date,
        weather: weather.trim() || 'Ni podatka',
        workers: workerCount,
        hours: totalHours,
        description: description.trim(),
        materials: validMaterials,
        photos,
        notes: notes.trim(),
        siteManagerName: session?.fullName ?? 'Marko Novak',
        supervisorName: existingEntry?.supervisorName ?? 'ing. Gregor Vidmar',
      };

      const saved = existingEntry
        ? await updateEntry(existingEntry.id, payload)
        : await createEntry(payload);

      setSuccessMessage('Dnevni vnos je uspešno shranjen. Preusmerjanje na dnevno poročilo ...');
      window.setTimeout(() => {
        navigate(`/porocila/${saved.id}`);
      }, 500);
    } catch {
      setErrorMessage('Shranjevanje dnevnega vnosa ni uspelo. Poskusite znova.');
      setSubmitting(false);
    }
  };

  if (isLoadingData) {
    return (
      <div className="max-w-[880px] mx-auto">
        <LoadingState message="Nalaganje obrazca dnevnega vnosa ..." />
      </div>
    );
  }

  return (
    <div className="max-w-[880px] mx-auto flex flex-col gap-gutter-lg">
      <header className="flex flex-col gap-1">
        <h1 className="font-headline text-headline-lg text-on-surface">
          {isEditing ? 'Uredi dnevni vnos' : 'Nov dnevni vnos'}
        </h1>
        <p className="font-body text-body-md text-on-surface-muted">
          Evidentirajte dnevne gradbene aktivnosti, delovno silo, porabo materiala in fotografije gradbišča.
        </p>
      </header>

      {successMessage && <AlertBanner tone="success" message={successMessage} />}
      {errorMessage && (
        <AlertBanner
          tone="error"
          message={errorMessage}
          onClose={() => setErrorMessage('')}
        />
      )}

      {projects.length === 0 ? (
        <Card className="flex flex-col gap-gutter-md items-start">
          <p className="font-body text-body-md text-on-surface">
            Pred dodajanjem dnevnega vnosa ustvarite vsaj en gradbeni projekt.
          </p>
          <Link
            to="/projekti?nov=1"
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] rounded-lg bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg"
          >
            <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
            <span>Ustvari projekt</span>
          </Link>
        </Card>
      ) : (
        <Card padding="lg">
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-lg">
            {/* Osnovni podatki */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              <SelectField
                label="Projekt"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="md:col-span-2"
              >
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </SelectField>

              <InputField
                label="Datum"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="tabular-nums"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              <InputField
                label="Vremenske razmere"
                type="text"
                value={weather}
                onChange={(e) => setWeather(e.target.value)}
                placeholder="npr. Jasno, 14 °C"
              />
              <InputField
                label="Število delavcev"
                type="number"
                min={1}
                value={workers}
                onChange={(e) => setWorkers(e.target.value)}
                className="tabular-nums"
              />
              <InputField
                label="Skupno število delovnih ur"
                type="number"
                min={1}
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="tabular-nums"
              />
            </div>

            <TextareaField
              label="Opis opravljenih del"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Podrobno opišite izvedena gradbena dela ..."
            />

            {/* Porabljen material */}
            <section className="flex flex-col gap-gutter-md pt-gutter-md border-t border-outline">
              <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex flex-col">
                  <h2 className="font-title text-title-md text-on-surface">
                    Porabljen material
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Dodajte vse materiale, vgrajene v sklopu dnevnih del.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  onClick={handleAddMaterial}
                  icon={<Plus className="w-[18px] h-[18px] text-primary" aria-hidden="true" />}
                  className="text-primary"
                >
                  Dodaj material
                </Button>
              </header>

              <div className="flex flex-col gap-gutter-sm">
                {materials.map((row, index) => (
                  <div
                    key={row.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-gutter-sm items-end p-gutter-sm sm:p-0 rounded-lg border border-outline sm:border-0 bg-surface-subtle sm:bg-transparent"
                  >
                    <label className="sm:col-span-6 flex flex-col gap-1">
                      <span className="font-label text-label-md text-on-surface-muted">
                        Porabljen material #{index + 1}
                      </span>
                      <input
                        type="text"
                        value={row.name}
                        onChange={(e) => handleMaterialChange(row.id, 'name', e.target.value)}
                        placeholder="Naziv materiala"
                        className="w-full rounded-lg border border-outline bg-surface px-gutter-md py-gutter-sm min-h-[44px] sm:min-h-[40px] text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                      />
                    </label>

                    <label className="sm:col-span-3 flex flex-col gap-1">
                      <span className="font-label text-label-md text-on-surface-muted">
                        Količina
                      </span>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={row.quantity}
                        onChange={(e) => handleMaterialChange(row.id, 'quantity', e.target.value)}
                        placeholder="0"
                        className="w-full rounded-lg border border-outline bg-surface px-gutter-md py-gutter-sm min-h-[44px] sm:min-h-[40px] text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary tabular-nums"
                      />
                    </label>

                    <label className="sm:col-span-2 flex flex-col gap-1">
                      <span className="font-label text-label-md text-on-surface-muted">
                        Merska enota
                      </span>
                      <select
                        value={row.unit}
                        onChange={(e) =>
                          handleMaterialChange(row.id, 'unit', e.target.value as MaterialUnit)
                        }
                        className="w-full rounded-lg border border-outline bg-surface px-gutter-sm py-gutter-sm min-h-[44px] sm:min-h-[40px] text-body-md text-on-surface focus:border-primary focus:ring-1 focus:ring-primary"
                      >
                        {MATERIAL_UNITS.map((unit) => (
                          <option key={unit} value={unit}>
                            {unit}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveMaterial(row.id)}
                        disabled={materials.length === 1}
                        aria-label={`Odstrani vrstico materiala ${index + 1}`}
                        className="w-11 h-11 sm:w-10 sm:h-10 rounded-lg border border-outline text-on-surface-muted hover:text-error hover:border-error disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center"
                      >
                        <Trash2 className="w-[18px] h-[18px]" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Fotografije gradbišča */}
            <section className="flex flex-col gap-gutter-md pt-gutter-md border-t border-outline">
              <div className="flex flex-col gap-1">
                <h2 className="font-title text-title-md text-on-surface">
                  Fotografije gradbišča
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Naložite več fotografij izvedenih del (JPEG, PNG, WebP; največ 5 MB na datoteko).
                </p>
              </div>

              <label className="border border-dashed border-outline-strong rounded-lg bg-surface-subtle p-gutter-lg flex flex-col items-center justify-center gap-gutter-sm cursor-pointer hover:border-primary transition-colors duration-state-change text-center">
                <Camera className="w-7 h-7 text-primary" aria-hidden="true" />
                <span className="font-label text-label-lg text-on-surface">
                  Izberite fotografije z gradbišča
                </span>
                <span className="font-body text-body-sm text-on-surface-muted">
                  Možna je izbira več datotek hkrati
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
              </label>

              {photos.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  {photos.map((photo) => (
                    <div
                      key={photo.id}
                      className="relative rounded-lg border border-outline overflow-hidden"
                    >
                      <SitePhotoImage
                        src={photo.url}
                        alt={photo.caption || photo.filename}
                        className="w-full h-36 object-cover"
                      />
                      <div className="p-gutter-sm bg-surface flex items-center justify-between gap-gutter-sm">
                        <span className="font-body text-body-sm text-on-surface-muted truncate">
                          {photo.filename}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(photo.id)}
                          aria-label={`Odstrani fotografijo ${photo.filename}`}
                          className="p-1 rounded-lg text-on-surface-muted hover:text-error shrink-0"
                        >
                          <X className="w-[18px] h-[18px]" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Dodatne opombe */}
            <div className="pt-gutter-md border-t border-outline">
              <TextareaField
                label="Dodatne opombe"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Opombe glede varstva pri delu, dobave materiala ali navodil nadzornika ..."
              />
            </div>

            {/* Dejanja */}
            <footer className="flex flex-wrap items-center justify-end gap-gutter-sm pt-gutter-md border-t border-outline">
              <Link
                to={projectId ? `/projekti/${projectId}` : '/projekti'}
                className="inline-flex items-center justify-center px-gutter-md py-gutter-sm min-h-[44px] sm:min-h-[40px] rounded-lg bg-surface text-on-surface border border-outline hover:bg-surface-subtle font-label text-label-lg"
              >
                Prekliči
              </Link>
              <Button
                type="submit"
                loading={submitting || Boolean(successMessage)}
                loadingText="Shranjevanje ..."
              >
                Shrani vnos
              </Button>
            </footer>
          </form>
        </Card>
      )}
    </div>
  );
}

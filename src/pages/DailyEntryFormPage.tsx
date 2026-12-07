import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Camera, Plus, Trash2, X } from 'lucide-react';
import { useGradko } from '../context/GradkoContext';
import type { MaterialItem, MaterialUnit, SitePhoto } from '../types/gradko';
import { formatDateSl } from '../utils/formatters';
import {
  parseMaterialQuantity,
  parseWorkHours,
  parseWorkersCount,
} from '../utils/numberValidation';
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

const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_PHOTO_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function getTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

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
  const [date, setDate] = useState(getTodayIso);
  const [weather, setWeather] = useState('');
  const [workers, setWorkers] = useState('');
  const [hours, setHours] = useState('');
  const [description, setDescription] = useState('');
  const [materials, setMaterials] = useState<MaterialDraft[]>([]);
  const [photos, setPhotos] = useState<SitePhoto[]>([]);
  const [notes, setNotes] = useState('');

  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const [projectError, setProjectError] = useState('');
  const [dateError, setDateError] = useState('');
  const [workersError, setWorkersError] = useState('');
  const [hoursError, setHoursError] = useState('');
  const [descriptionError, setDescriptionError] = useState('');
  const [materialErrors, setMaterialErrors] = useState<
    Record<string, { name?: string; quantity?: string }>
  >({});

  useEffect(() => {
    if (existingEntry) {
      setProjectId(existingEntry.projectId);
      setDate(existingEntry.date);
      setWeather(existingEntry.weather);
      setWorkers(String(existingEntry.workers));
      setHours(String(existingEntry.hours));
      setDescription(existingEntry.description);
      setMaterials(
        existingEntry.materials.map((m) => ({
          id: m.id,
          name: m.name,
          quantity: String(m.quantity),
          unit: m.unit,
        })),
      );
      setPhotos(existingEntry.photos);
      setNotes(existingEntry.notes);
      return;
    }

    if (isLoadingData) return;

    const queryProjectId = searchParams.get('projekt');
    if (queryProjectId) {
      if (projects.some((p) => p.id === queryProjectId)) {
        setProjectId(queryProjectId);
        setProjectError('');
      } else {
        setProjectError('Izbrani projekt ne obstaja ali nimate dovoljenja za dostop do njega.');
        if (!projectId && projects.length > 0) {
          setProjectId(projects[0].id);
        }
      }
    } else if (!projectId && projects.length > 0) {
      setProjectId(projects[0].id);
    }
  }, [existingEntry, projects, searchParams, projectId, isLoadingData]);

  const handleAddMaterial = () => {
    setMaterials((prev) => [
      ...prev,
      { id: `mat-${Date.now()}-${prev.length}`, name: '', quantity: '', unit: 'm³' },
    ]);
  };

  const handleRemoveMaterial = (rowId: string) => {
    setMaterials((prev) => prev.filter((item) => item.id !== rowId));
    setMaterialErrors((prev) => {
      if (!prev[rowId]) return prev;
      const next = { ...prev };
      delete next[rowId];
      return next;
    });
  };

  const handleMaterialChange = (
    rowId: string,
    field: keyof MaterialDraft,
    value: string,
  ) => {
    setMaterials((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, [field]: value } : row)),
    );
    if (field === 'name' || field === 'quantity') {
      setMaterialErrors((prev) => {
        const existing = prev[rowId];
        if (!existing?.[field]) return prev;
        return {
          ...prev,
          [rowId]: { ...existing, [field]: undefined },
        };
      });
    }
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
    if (submitLockRef.current || submitting) return;
    setErrorMessage('');
    setSuccessMessage('');
    setProjectError('');
    setDateError('');
    setWorkersError('');
    setHoursError('');
    setDescriptionError('');
    setMaterialErrors({});

    let hasErrors = false;

    if (!projectId) {
      setProjectError('Izberite gradbeni projekt.');
      hasErrors = true;
    }

    if (!date) {
      setDateError('Izberite veljaven datum vnosa.');
      hasErrors = true;
    }

    const workersResult = parseWorkersCount(workers);
    if (!workersResult.ok) {
      setWorkersError(workersResult.error);
      hasErrors = true;
    }

    const hoursResult = parseWorkHours(hours);
    if (!hoursResult.ok) {
      setHoursError(hoursResult.error);
      hasErrors = true;
    }

    if (!description.trim()) {
      setDescriptionError('Vnesite opis opravljenih del.');
      hasErrors = true;
    }

    const validMaterials: MaterialItem[] = [];
    const nextMaterialErrors: Record<string, { name?: string; quantity?: string }> = {};

    for (const row of materials) {
      const trimmedName = row.name.trim();
      const trimmedQty = row.quantity.trim();
      if (!trimmedName && !trimmedQty) continue;

      const rowErr: { name?: string; quantity?: string } = {};
      if (!trimmedName) {
        rowErr.name = 'Vnesite naziv materiala.';
      }

      const qtyResult = parseMaterialQuantity(row.quantity);
      if (!qtyResult.ok) {
        rowErr.quantity = qtyResult.error;
      }

      if (rowErr.name || rowErr.quantity) {
        nextMaterialErrors[row.id] = rowErr;
        hasErrors = true;
      } else if (qtyResult.ok) {
        validMaterials.push({
          id: row.id,
          name: trimmedName,
          quantity: qtyResult.value,
          unit: row.unit,
        });
      }
    }

    if (Object.keys(nextMaterialErrors).length > 0) {
      setMaterialErrors(nextMaterialErrors);
    }

    if (hasErrors || !workersResult.ok || !hoursResult.ok) {
      setErrorMessage('Preverite označena polja in odpravite napake pred shranjevanjem.');
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      const selectedProject = projects.find((p) => p.id === projectId);
      const payload = {
        projectId,
        date,
        weather: weather.trim() || 'Ni podatka',
        workers: workersResult.value,
        hours: hoursResult.value,
        description: description.trim(),
        materials: validMaterials,
        photos,
        notes: notes.trim(),
        siteManagerName: session?.fullName ?? '',
        supervisorName: selectedProject?.supervisorName || existingEntry?.supervisorName || '',
      };

      const saved = existingEntry
        ? await updateEntry(existingEntry.id, payload)
        : await createEntry(payload);

      setSuccessMessage('Dnevni vnos je uspešno shranjen. Preusmerjanje na dnevno poročilo ...');
      window.setTimeout(() => {
        submitLockRef.current = false;
        setSubmitting(false);
        navigate(`/porocila/${saved.id}`);
      }, 500);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Shranjevanje dnevnega vnosa ni uspelo. Preverite internetno povezavo in poskusite znova.',
      );
      submitLockRef.current = false;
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
                onChange={(e) => {
                  setProjectId(e.target.value);
                  if (projectError) setProjectError('');
                }}
                error={projectError}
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
                onChange={(e) => {
                  setDate(e.target.value);
                  if (dateError) setDateError('');
                }}
                error={dateError}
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
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={workers}
                onChange={(e) => {
                  setWorkers(e.target.value);
                  if (workersError) setWorkersError('');
                }}
                error={workersError}
                className="tabular-nums"
              />
              <InputField
                label="Skupno število delovnih ur"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={hours}
                onChange={(e) => {
                  setHours(e.target.value);
                  if (hoursError) setHoursError('');
                }}
                error={hoursError}
                className="tabular-nums"
              />
            </div>

            <TextareaField
              label="Opis opravljenih del"
              rows={4}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (descriptionError) setDescriptionError('');
              }}
              error={descriptionError}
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
                {materials.length === 0 ? (
                  <p className="font-body text-body-sm text-on-surface-muted rounded-lg border border-dashed border-outline p-gutter-md">
                    Seznam porabljenega materiala je prazen. Za dodajanje kliknite »Dodaj material«.
                  </p>
                ) : (
                  materials.map((row, index) => {
                    const rowError = materialErrors[row.id];
                    return (
                    <div
                      key={row.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-gutter-sm items-start p-gutter-sm sm:p-0 rounded-lg border border-outline sm:border-0 bg-surface-subtle sm:bg-transparent"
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
                          aria-invalid={Boolean(rowError?.name)}
                          className={[
                            'w-full rounded-lg border bg-surface px-gutter-md py-gutter-sm min-h-[44px] sm:min-h-[40px] text-body-md text-on-surface focus:ring-1',
                            rowError?.name
                              ? 'border-error focus:border-error focus:ring-error'
                              : 'border-outline focus:border-primary focus:ring-primary',
                          ].join(' ')}
                        />
                        {rowError?.name && (
                          <p role="alert" className="font-body text-body-sm text-error">
                            {rowError.name}
                          </p>
                        )}
                      </label>

                      <label className="sm:col-span-3 flex flex-col gap-1">
                        <span className="font-label text-label-md text-on-surface-muted">
                          Količina
                        </span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={row.quantity}
                          onChange={(e) => handleMaterialChange(row.id, 'quantity', e.target.value)}
                          placeholder="0,00"
                          aria-invalid={Boolean(rowError?.quantity)}
                          className={[
                            'w-full rounded-lg border bg-surface px-gutter-md py-gutter-sm min-h-[44px] sm:min-h-[40px] text-body-md text-on-surface focus:ring-1 tabular-nums',
                            rowError?.quantity
                              ? 'border-error focus:border-error focus:ring-error'
                              : 'border-outline focus:border-primary focus:ring-primary',
                          ].join(' ')}
                        />
                        {rowError?.quantity && (
                          <p role="alert" className="font-body text-body-sm text-error">
                            {rowError.quantity}
                          </p>
                        )}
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

                      <div className="sm:col-span-1 flex justify-end sm:pt-[22px]">
                        <button
                          type="button"
                          onClick={() => handleRemoveMaterial(row.id)}
                          aria-label={`Odstrani vrstico materiala ${index + 1}`}
                          className="w-11 h-11 sm:w-10 sm:h-10 rounded-lg border border-outline text-on-surface-muted hover:text-error hover:border-error flex items-center justify-center"
                        >
                          <Trash2 className="w-[18px] h-[18px]" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    );
                  })
                )}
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

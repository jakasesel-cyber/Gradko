import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { Project, ProjectInput, ProjectStatus } from '../../types/gradko';
import { isValidSlOrIsoDate, toIsoDate } from '../../utils/formatters';
import { AlertBanner } from '../ui/AlertBanner';
import { Button } from '../ui/Button';
import { InputField, SelectField, TextareaField } from '../ui/FormFields';
import { Modal } from '../ui/Modal';

interface ProjectFormModalProps {
  open: boolean;
  project?: Project | null;
  onClose: () => void;
  onSave: (input: ProjectInput, editId?: string) => Promise<void>;
}

interface FormErrors {
  name?: string;
  location?: string;
  client?: string;
  startDate?: string;
  expectedEndDate?: string;
}

export function ProjectFormModal({ open, project, onClose, onSave }: ProjectFormModalProps) {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [client, setClient] = useState('');
  const [supervisorName, setSupervisorName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [expectedEndDate, setExpectedEndDate] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('Načrtovano');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setSubmitError('');
    submitLockRef.current = false;
    if (project) {
      setName(project.name);
      setLocation(project.location);
      setClient(project.client);
      setSupervisorName(project.supervisorName ?? '');
      setStartDate(toIsoDate(project.startDate));
      setExpectedEndDate(toIsoDate(project.expectedEndDate));
      setStatus(project.status);
      setDescription(project.description);
    } else {
      setName('');
      setLocation('');
      setClient('');
      setSupervisorName('');
      setStartDate('');
      setExpectedEndDate('');
      setStatus('Načrtovano');
      setDescription('');
    }
  }, [open, project]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitLockRef.current || submitting) return;
    setSubmitError('');
    const nextErrors: FormErrors = {};

    const startIso = toIsoDate(startDate);
    const endIso = toIsoDate(expectedEndDate);

    if (!name.trim()) nextErrors.name = 'Vnesite naziv projekta.';
    if (!location.trim()) nextErrors.location = 'Vnesite lokacijo gradbišča.';
    if (!client.trim()) nextErrors.client = 'Vnesite naročnika.';
    if (!startDate || !isValidSlOrIsoDate(startDate)) {
      nextErrors.startDate = 'Izberite veljaven datum začetka.';
    }
    if (!expectedEndDate || !isValidSlOrIsoDate(expectedEndDate)) {
      nextErrors.expectedEndDate = 'Izberite veljaven datum zaključka.';
    } else if (startIso && endIso && endIso < startIso) {
      nextErrors.expectedEndDate = 'Predviden zaključek ne more biti pred datumom začetka.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    try {
      await onSave(
        {
          name: name.trim(),
          location: location.trim(),
          client: client.trim(),
          supervisorName: supervisorName.trim(),
          startDate: startIso,
          expectedEndDate: endIso,
          status,
          description: description.trim(),
        },
        project?.id,
      );
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Shranjevanje projekta ni uspelo. Preverite internetno povezavo in poskusite znova.',
      );
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={project ? 'Uredi projekt' : 'Nov projekt'}>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-md">
        {submitError && (
          <AlertBanner
            tone="error"
            title="Shranjevanje ni uspelo"
            message={submitError}
            onClose={() => setSubmitError('')}
          />
        )}
        <InputField
          label="Naziv projekta"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="npr. Prenova zdravstvenega doma Kranj"
          error={errors.name}
        />

        <InputField
          label="Lokacija gradbišča"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="npr. Gosposvetska ulica 9, Kranj"
          error={errors.location}
        />

        <InputField
          label="Naročnik"
          value={client}
          onChange={(e) => setClient(e.target.value)}
          placeholder="npr. Mestna občina Kranj"
          error={errors.client}
        />

        <InputField
          label="Nadzorni inženir (neobvezno)"
          value={supervisorName}
          onChange={(e) => setSupervisorName(e.target.value)}
          placeholder="npr. ing. Gregor Vidmar"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <InputField
            label="Datum začetka"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            error={errors.startDate}
            className="tabular-nums"
          />
          <InputField
            label="Predviden zaključek"
            type="date"
            value={expectedEndDate}
            onChange={(e) => setExpectedEndDate(e.target.value)}
            error={errors.expectedEndDate}
            className="tabular-nums"
          />
        </div>

        <SelectField
          label="Status projekta"
          value={status}
          onChange={(e) => setStatus(e.target.value as ProjectStatus)}
        >
          <option value="Načrtovano">Načrtovano</option>
          <option value="V izvajanju">V izvajanju</option>
          <option value="Zaključeno">Zaključeno</option>
        </SelectField>

        <TextareaField
          label="Opis projekta"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Kratek opis obsega gradbenih del in posebnosti gradbišča ..."
        />

        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Prekliči
          </Button>
          <Button type="submit" loading={submitting} loadingText="Shranjevanje ...">
            Shrani projekt
          </Button>
        </footer>
      </form>
    </Modal>
  );
}

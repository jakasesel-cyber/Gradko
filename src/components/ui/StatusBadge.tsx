import type { ProjectStatus } from '../../types/gradko';

interface StatusBadgeProps {
  status: ProjectStatus;
  withDot?: boolean;
}

const STATUS_STYLES: Record<ProjectStatus, { container: string; dot: string }> = {
  'V izvajanju': {
    container: 'bg-primary-container text-on-primary-container',
    dot: 'bg-primary',
  },
  Načrtovano: {
    container: 'bg-info-container text-on-info-container',
    dot: 'bg-info',
  },
  Zaključeno: {
    container: 'bg-success-container text-on-success-container',
    dot: 'bg-success',
  },
};

export function StatusBadge({ status, withDot = false }: StatusBadgeProps) {
  const style = STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded-lg font-label text-label-md whitespace-nowrap ${style.container}`}
    >
      {withDot && <span className={`w-2 h-2 rounded-full ${style.dot}`} aria-hidden="true" />}
      <span>{status}</span>
    </span>
  );
}

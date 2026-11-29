import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

type AlertTone = 'success' | 'error' | 'info' | 'warning';

interface AlertBannerProps {
  tone: AlertTone;
  title?: string;
  message: string;
  onClose?: () => void;
  className?: string;
}

const TONE_MAP: Record<
  AlertTone,
  { wrapper: string; text: string; Icon: typeof CheckCircle2; role: 'alert' | 'status' }
> = {
  success: {
    wrapper: 'border-success bg-success-container',
    text: 'text-on-success-container',
    Icon: CheckCircle2,
    role: 'status',
  },
  error: {
    wrapper: 'border-error bg-error-container',
    text: 'text-on-error-container',
    Icon: AlertCircle,
    role: 'alert',
  },
  info: {
    wrapper: 'border-info bg-info-container',
    text: 'text-on-info-container',
    Icon: Info,
    role: 'status',
  },
  warning: {
    wrapper: 'border-warning bg-warning-container',
    text: 'text-on-warning-container',
    Icon: AlertCircle,
    role: 'status',
  },
};

export function AlertBanner({
  tone,
  title,
  message,
  onClose,
  className = '',
}: AlertBannerProps) {
  const { wrapper, text, Icon, role } = TONE_MAP[tone];

  return (
    <div
      role={role}
      className={`rounded-lg border px-gutter-md py-gutter-sm flex items-start justify-between gap-gutter-sm ${wrapper} ${className}`}
    >
      <div className="flex items-start gap-gutter-sm min-w-0">
        <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${text}`} aria-hidden="true" />
        <div className="flex flex-col gap-0.5 min-w-0">
          {title && <span className={`font-label text-label-lg ${text}`}>{title}</span>}
          <span className={`font-body text-body-md ${text} break-words`}>{message}</span>
        </div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Zapri obvestilo"
          className={`p-1 rounded-lg hover:opacity-75 shrink-0 ${text}`}
        >
          <X className="w-[18px] h-[18px]" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

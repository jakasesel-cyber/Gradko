import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message = 'Nalaganje podatkov ...' }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-surface border border-outline rounded-lg p-gutter-xl flex flex-col items-center justify-center gap-gutter-sm text-center"
    >
      <Loader2 className="w-7 h-7 text-primary animate-spin" aria-hidden="true" />
      <p className="font-body text-body-md text-on-surface-muted">{message}</p>
    </div>
  );
}

import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  embedded?: boolean;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  embedded = false,
}: EmptyStateProps) {
  return (
    <section
      className={[
        'text-center flex flex-col items-center gap-gutter-md',
        embedded
          ? 'py-gutter-lg'
          : 'bg-surface border border-outline rounded-lg p-gutter-xl',
      ].join(' ')}
    >
      <div className="text-on-surface-muted">{icon}</div>
      <div className="flex flex-col gap-1 max-w-md">
        <h2 className="font-title text-title-md text-on-surface">{title}</h2>
        <p className="font-body text-body-md text-on-surface-muted">{description}</p>
      </div>
      {action && <div>{action}</div>}
    </section>
  );
}

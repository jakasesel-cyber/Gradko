interface GradkoLogoProps {
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function GradkoLogo({ subtitle, size = 'md' }: GradkoLogoProps) {
  const boxClass =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-10 h-10' : 'w-9 h-9';
  const iconClass =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';
  const titleClass =
    size === 'lg' ? 'font-headline text-headline-lg' : 'font-title text-title-md';

  return (
    <div className="flex items-center gap-gutter-sm">
      <div
        className={`${boxClass} rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0`}
      >
        <svg
          className={iconClass}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M2 18h20" />
          <path d="M4 18v-3a8 8 0 0 1 16 0v3" />
          <path d="M12 7V4" />
          <path d="M9 11V7.5" />
          <path d="M15 11V7.5" />
        </svg>
      </div>
      <div className="flex flex-col">
        <span className={`${titleClass} text-on-surface leading-none`}>Gradko</span>
        {subtitle && (
          <span className="font-label text-label-md text-on-surface-muted leading-tight mt-0.5">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}

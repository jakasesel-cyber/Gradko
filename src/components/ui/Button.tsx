import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  loadingText?: string;
  icon?: ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  secondary:
    'bg-surface text-on-surface border border-outline hover:bg-surface-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary',
  danger:
    'bg-error text-on-error hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error',
  ghost:
    'bg-transparent text-on-surface-muted hover:bg-surface-subtle hover:text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary',
};

export function Button({
  variant = 'primary',
  loading = false,
  loadingText,
  icon,
  fullWidth = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={[
        'inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm min-h-[44px] sm:min-h-[40px] rounded-lg font-label text-label-lg transition-colors duration-state-change ease-state-change disabled:opacity-60 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-[18px] h-[18px] animate-spin shrink-0" aria-hidden="true" />
      ) : (
        icon && <span className="inline-flex shrink-0">{icon}</span>
      )}
      <span>{loading && loadingText ? loadingText : children}</span>
    </button>
  );
}

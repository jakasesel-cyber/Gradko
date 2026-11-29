import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

interface BaseFieldProps {
  label: string;
  error?: string;
  hint?: string;
  headerRight?: ReactNode;
  className?: string;
}

const baseInputClass = (hasError: boolean, hasLeftIcon = false, hasRightControl = false) =>
  [
    'w-full rounded-lg border bg-surface py-gutter-sm min-h-[44px] sm:min-h-[40px] text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary transition-colors duration-state-change',
    hasError ? 'border-error' : 'border-outline',
    hasLeftIcon ? 'pl-10' : 'px-gutter-md',
    hasRightControl ? 'pr-10' : hasLeftIcon ? 'pr-gutter-md' : '',
  ]
    .filter(Boolean)
    .join(' ');

interface InputFieldProps extends BaseFieldProps, Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
  leftIcon?: ReactNode;
  rightElement?: ReactNode;
}

export function InputField({
  label,
  error,
  hint,
  headerRight,
  leftIcon,
  rightElement,
  className = '',
  id,
  ...props
}: InputFieldProps) {
  const inputId = id || props.name || `field-${label.toLowerCase().replace(/\s+/g, '-')}`;
  const errorId = `${inputId}-error`;

  return (
    <div className={`flex flex-col gap-gutter-sm w-full ${className}`}>
      <div className="flex items-center justify-between gap-gutter-sm">
        <label htmlFor={inputId} className="font-label text-label-lg text-on-surface">
          {label}
        </label>
        {headerRight}
      </div>
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="absolute left-3 text-on-surface-muted pointer-events-none inline-flex">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          className={baseInputClass(Boolean(error), Boolean(leftIcon), Boolean(rightElement))}
          {...props}
        />
        {rightElement && <div className="absolute right-2 flex items-center">{rightElement}</div>}
      </div>
      {hint && !error && <p className="font-body text-body-sm text-on-surface-muted">{hint}</p>}
      {error && (
        <span id={errorId} role="alert" className="font-body text-body-sm text-error">
          {error}
        </span>
      )}
    </div>
  );
}

interface SelectFieldProps extends BaseFieldProps, Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className'> {
  children: ReactNode;
}

export function SelectField({
  label,
  error,
  hint,
  className = '',
  id,
  children,
  ...props
}: SelectFieldProps) {
  const selectId = id || props.name || `select-${label.toLowerCase().replace(/\s+/g, '-')}`;
  const errorId = `${selectId}-error`;

  return (
    <div className={`flex flex-col gap-gutter-sm w-full ${className}`}>
      <label htmlFor={selectId} className="font-label text-label-lg text-on-surface">
        {label}
      </label>
      <select
        id={selectId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        className={baseInputClass(Boolean(error))}
        {...props}
      >
        {children}
      </select>
      {hint && !error && <p className="font-body text-body-sm text-on-surface-muted">{hint}</p>}
      {error && (
        <span id={errorId} role="alert" className="font-body text-body-sm text-error">
          {error}
        </span>
      )}
    </div>
  );
}

interface TextareaFieldProps
  extends BaseFieldProps,
    Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'> {}

export function TextareaField({
  label,
  error,
  hint,
  className = '',
  id,
  rows = 4,
  ...props
}: TextareaFieldProps) {
  const textareaId = id || props.name || `textarea-${label.toLowerCase().replace(/\s+/g, '-')}`;
  const errorId = `${textareaId}-error`;

  return (
    <div className={`flex flex-col gap-gutter-sm w-full ${className}`}>
      <label htmlFor={textareaId} className="font-label text-label-lg text-on-surface">
        {label}
      </label>
      <textarea
        id={textareaId}
        rows={rows}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? errorId : undefined}
        className={[
          'w-full rounded-lg border bg-surface px-gutter-md py-gutter-sm text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary transition-colors duration-state-change',
          error ? 'border-error' : 'border-outline',
        ].join(' ')}
        {...props}
      />
      {hint && !error && <p className="font-body text-body-sm text-on-surface-muted">{hint}</p>}
      {error && (
        <span id={errorId} role="alert" className="font-body text-body-sm text-error">
          {error}
        </span>
      )}
    </div>
  );
}

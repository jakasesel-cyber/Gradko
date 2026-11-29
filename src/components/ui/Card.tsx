import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padding?: 'md' | 'lg' | 'xl';
  subtle?: boolean;
}

const PADDING_CLASSES = {
  md: 'p-gutter-md',
  lg: 'p-gutter-lg',
  xl: 'p-gutter-lg sm:p-gutter-xl',
};

export function Card({
  children,
  padding = 'lg',
  subtle = false,
  className = '',
  ...props
}: CardProps) {
  return (
    <div
      className={[
        subtle ? 'bg-surface-subtle' : 'bg-surface',
        'border border-outline rounded-lg',
        PADDING_CLASSES[padding],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}

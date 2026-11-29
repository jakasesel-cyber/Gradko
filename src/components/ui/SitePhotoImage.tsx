import { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface SitePhotoImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function SitePhotoImage({ src, alt, className = 'w-full h-48 object-cover' }: SitePhotoImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`${className} bg-surface-subtle flex flex-col items-center justify-center gap-1 text-on-surface-muted p-gutter-md text-center`}
      >
        <ImageOff className="w-6 h-6" aria-hidden="true" />
        <span className="font-body text-body-sm">Predogled fotografije ni na voljo</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setHasError(true)}
      className={className}
    />
  );
}

import React, { useState } from 'react';
import { Shield } from 'lucide-react';
import { resolveAssetUrl } from '../lib/assets';

interface SafeImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
}) => {
  const [hasError, setHasError] = useState(false);
  const resolvedSrc = resolveAssetUrl(src);

  if (!resolvedSrc || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-purple-950/10 via-stone-100 to-purple-900/15 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Shield className="h-8 w-8 text-[#4C1D95]/60" aria-hidden="true" />
        <span className="mt-2 text-xs font-medium text-stone-600 line-clamp-2">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};

import { Coffee } from 'lucide-react';
import React, { useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({ src, alt, className = '', fallbackLabel }) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-coffee-soft to-coffee-tint text-roasted-coffee dark:from-kds-surface dark:to-kds-card dark:text-amber-warm ${className}`}
        aria-label={alt}
      >
        <Coffee className="w-7 h-7 opacity-75" />
        {fallbackLabel && (
          <span className="mt-1 px-1 text-[10px] font-medium text-center leading-tight line-clamp-1 opacity-80">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

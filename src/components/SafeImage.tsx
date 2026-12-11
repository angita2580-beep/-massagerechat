import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  fallbackTitle?: string;
  className?: string;
  priority?: boolean;
}

export function SafeImage({ src, alt, fallbackTitle, className = '', priority = false }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const initials = (fallbackTitle || alt || 'SS')
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('');

    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#242424] to-[#1A1A1A] text-[#E5E5E5] select-none ${className}`}
      >
        <ShieldCheck className="w-6 h-6 mb-2 text-[#F2B705] opacity-85" strokeWidth={1.5} />
        <span className="font-display text-2xl font-semibold tracking-wide">{initials}</span>
        {fallbackTitle && (
          <span className="mt-1 text-xs text-[#A3A3A3] px-3 text-center truncate max-w-full">
            {fallbackTitle}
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
      loading={priority ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

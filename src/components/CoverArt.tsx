import { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface CoverArtProps {
  src?: string;
  alt: string;
  fallbackGradient: string;
  sizeClass?: string;
  roundedClass?: string;
  className?: string;
  iconSize?: number;
}

export function CoverArt({
  src,
  alt,
  fallbackGradient,
  sizeClass = 'w-12 h-12',
  roundedClass = 'rounded-lg',
  className = '',
  iconSize = 20,
}: CoverArtProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} ${roundedClass} bg-gradient-to-br ${fallbackGradient} flex items-center justify-center shrink-0 text-slate-600/80 border border-slate-200/70 ${className}`}
        aria-label={alt}
      >
        <Disc3 size={iconSize} strokeWidth={1.5} aria-hidden="true" />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} ${roundedClass} overflow-hidden shrink-0 bg-slate-100 ${className}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover block"
      />
    </div>
  );
}

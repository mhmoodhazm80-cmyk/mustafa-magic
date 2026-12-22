import { useState } from 'react';
import { isValidImageSrc } from '../utils/storeApi';

export type SuitName = 'spade' | 'diamond' | 'club' | 'heart';

export function SuitIcon({
  suit,
  className = 'w-4 h-4',
}: {
  suit: SuitName;
  className?: string;
}) {
  if (suit === 'spade') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 2.2C9.2 6.3 4 9.7 4 13.7c0 2.5 1.9 4.4 4.3 4.4 1.3 0 2.4-.6 3.1-1.5-.2 2.1-1.1 3.7-2.6 4.7-.3.2-.2.7.2.7h6c.4 0 .5-.5.2-.7-1.5-1-2.4-2.6-2.6-4.7.7.9 1.8 1.5 3.1 1.5 2.4 0 4.3-1.9 4.3-4.4 0-4-5.2-7.4-8-11.5Z" />
      </svg>
    );
  }
  if (suit === 'diamond') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 2.5 4.2 12 12 21.5 19.8 12 12 2.5Z" />
      </svg>
    );
  }
  if (suit === 'club') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 2.8a3.6 3.6 0 0 0-3.2 5.3A3.8 3.8 0 0 0 4 11.7a3.8 3.8 0 0 0 5.9 3.2c-.3 2.5-1.1 4.6-2.7 5.8-.3.2-.1.8.3.8h9c.4 0 .6-.6.3-.8-1.6-1.2-2.4-3.3-2.7-5.8a3.8 3.8 0 0 0 5.9-3.2 3.8 3.8 0 0 0-4.8-3.6A3.6 3.6 0 0 0 12 2.8Z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 20.6S4 15.2 4 9.5A4.4 4.4 0 0 1 12 6.8a4.4 4.4 0 0 1 8 2.7c0 5.7-8 11.1-8 11.1Z" />
    </svg>
  );
}

export function MagicOrnamentRule({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-4 ${className}`} aria-hidden="true">
      <span className="h-px flex-1 bg-gradient-to-l from-[#c9a44c]/45 to-transparent" />
      <span className="flex items-center gap-2 text-[#c9a44c]/80">
        <SuitIcon suit="diamond" className="w-2.5 h-2.5" />
        <SuitIcon suit="spade" className="w-3.5 h-3.5" />
        <SuitIcon suit="diamond" className="w-2.5 h-2.5" />
      </span>
      <span className="h-px flex-1 bg-gradient-to-r from-[#c9a44c]/45 to-transparent" />
    </div>
  );
}

export function SafeProductImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);
  const valid = isValidImageSrc(src) && !failed;

  if (!valid) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 bg-[#141418] text-[#c9a44c]/70 ${className}`}
        role="img"
        aria-label={alt}
      >
        <SuitIcon suit="spade" className="w-9 h-9" />
        {fallbackTitle && (
          <span className="px-4 text-center text-xs text-[#a69f92]">{fallbackTitle}</span>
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
}

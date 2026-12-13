import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';

export default function SafeImage({
  src,
  alt = 'Wedora image',
  className = '',
  fallbackClassName = '',
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-champagne to-blush text-gold-dark ${fallbackClassName || className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="h-7 w-7 opacity-60" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

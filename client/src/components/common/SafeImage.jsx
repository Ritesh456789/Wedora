import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import api from '../../services/api';

const resolveImageSrc = (src) => {
  if (!src) return '';
  if (src.startsWith('/uploads/')) {
    const base = api?.defaults?.baseURL || '';
    if (base.startsWith('http')) {
      return `${base.replace(/\/api\/v1\/?$/, '')}${src}`;
    }
  }
  return src;
};

export default function SafeImage({
  src,
  alt = 'Wedora image',
  className = '',
  fallbackClassName = '',
}) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveImageSrc(src);

  if (!resolvedSrc || failed) {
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
      src={resolvedSrc}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

import React from 'react';

export function SkeletonCard({ lines = 3 }) {
  return (
    <div className="card-luxury animate-pulse overflow-hidden p-4">
      <div className="mb-4 h-44 w-full rounded-xl bg-champagne" />
      <div className="mb-2 h-5 w-2/3 rounded bg-champagne" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div key={idx} className="mb-2 h-3.5 w-full rounded bg-champagne/70" />
      ))}
    </div>
  );
}

export function SkeletonStats({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card-luxury animate-pulse p-5">
          <div className="mb-3 h-3 w-24 rounded bg-champagne" />
          <div className="h-7 w-32 rounded bg-champagne" />
        </div>
      ))}
    </div>
  );
}

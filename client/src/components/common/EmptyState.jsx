import React from 'react';
import { Sparkles } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Sparkles,
  title,
  description,
  action,
}) {
  return (
    <div className="card-luxury flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-champagne text-gold-dark">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="font-serif text-xl font-semibold text-charcoal">{title}</h3>
      {description && (
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

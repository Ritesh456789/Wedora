import React from 'react';

const STATUS_STYLES = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  ACCEPTED: 'bg-sky-50 text-sky-800 border-sky-200',
  CONFIRMED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  COMPLETED: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  APPROVED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  SUCCEEDED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  PAID: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  ADVANCE_PAID: 'bg-sky-50 text-sky-800 border-sky-200',
  UNPAID: 'bg-stone-100 text-stone-700 border-stone-200',
  REJECTED: 'bg-rose-50 text-rose-800 border-rose-200',
  DECLINED: 'bg-rose-50 text-rose-800 border-rose-200',
  CANCELLED: 'bg-stone-100 text-stone-600 border-stone-200',
  FAILED: 'bg-rose-50 text-rose-800 border-rose-200',
  TODO: 'bg-stone-100 text-stone-700 border-stone-200',
  IN_PROGRESS: 'bg-amber-50 text-amber-800 border-amber-200',
  HIGH: 'bg-rose-50 text-burgundy border-rose-200',
  MEDIUM: 'bg-amber-50 text-amber-800 border-amber-200',
  LOW: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  FLAGGED: 'bg-rose-50 text-rose-800 border-rose-200',
  HIDDEN: 'bg-stone-200 text-stone-700 border-stone-300',
};

export default function StatusBadge({ status }) {
  const style =
    STATUS_STYLES[status] || 'bg-champagne text-charcoal border-border';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${style}`}
    >
      {String(status || '').replace(/_/g, ' ')}
    </span>
  );
}

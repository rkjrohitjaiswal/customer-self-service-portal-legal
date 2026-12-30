import React from 'react';
import { PriorityLevel, RequestStatus } from '../types/legal';

const STATUS_STYLES: Record<RequestStatus, string> = {
  Submitted: 'bg-slate-100 text-slate-700 border-slate-200',
  'Under Review': 'bg-amber-50 text-amber-800 border-amber-200',
  Assigned: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  'In Progress': 'bg-blue-50 text-blue-800 border-blue-200',
  'Awaiting Customer Information': 'bg-orange-50 text-orange-800 border-orange-200',
  Completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-800 border-rose-200'
};

const DOT_STYLES: Record<RequestStatus, string> = {
  Submitted: 'bg-slate-500',
  'Under Review': 'bg-amber-500',
  Assigned: 'bg-indigo-500',
  'In Progress': 'bg-blue-600',
  'Awaiting Customer Information': 'bg-orange-500',
  Completed: 'bg-emerald-600',
  Rejected: 'bg-rose-600'
};

export const StatusBadge: React.FC<{ status: RequestStatus }> = ({ status }) => {
  const style = STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-700 border-slate-200';
  const dot = DOT_STYLES[status] ?? 'bg-slate-500';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${style}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {status}
    </span>
  );
};

const PRIORITY_STYLES: Record<PriorityLevel, string> = {
  Low: 'bg-slate-100 text-slate-600',
  Medium: 'bg-sky-50 text-sky-700',
  High: 'bg-amber-50 text-amber-800',
  Urgent: 'bg-rose-50 text-rose-700 font-semibold'
};

export const PriorityBadge: React.FC<{ priority: PriorityLevel }> = ({ priority }) => {
  const style = PRIORITY_STYLES[priority] ?? 'bg-slate-100 text-slate-600';
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${style}`}
    >
      {priority}
    </span>
  );
};

import React from 'react';
import {
  CheckCircle2,
  Clock,
  FileCheck2,
  AlertCircle,
  UserCheck,
  XCircle,
  Send
} from 'lucide-react';
import { RequestStatus, StatusHistoryEntry } from '../types/legal';

interface RequestTimelineProps {
  entries: StatusHistoryEntry[];
  currentStatus?: RequestStatus;
}

const STATUS_ICONS: Record<RequestStatus, React.ReactNode> = {
  Submitted: <Send className="h-4 w-4 text-slate-600" />,
  'Under Review': <Clock className="h-4 w-4 text-amber-600" />,
  Assigned: <UserCheck className="h-4 w-4 text-indigo-600" />,
  'In Progress': <FileCheck2 className="h-4 w-4 text-blue-600" />,
  'Awaiting Customer Information': <AlertCircle className="h-4 w-4 text-orange-600" />,
  Completed: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
  Rejected: <XCircle className="h-4 w-4 text-rose-600" />
};

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

export const RequestTimeline: React.FC<RequestTimelineProps> = ({
  entries,
  currentStatus
}) => {
  if (!entries || entries.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
        No status updates recorded yet.
      </div>
    );
  }

  return (
    <ol className="relative space-y-6 border-l-2 border-slate-200 ml-3 pl-6" aria-label="Request status timeline">
      {entries.map((entry, idx) => {
        const isLatest = idx === entries.length - 1;
        const icon = STATUS_ICONS[entry.status] ?? <Clock className="h-4 w-4 text-slate-500" />;

        return (
          <li key={`${entry.status}-${entry.timestamp}-${idx}`} className="relative">
            <span
              className={`absolute -left-[35px] flex h-7 w-7 items-center justify-center rounded-full border bg-white shadow-sm ${
                isLatest ? 'border-gold-500 ring-4 ring-gold-100' : 'border-slate-200'
              }`}
            >
              {icon}
            </span>

            <div
              className={`rounded-xl border p-4 transition-colors ${
                isLatest
                  ? 'border-navy-900/15 bg-navy-50/40'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-navy-900">
                    {entry.status}
                  </h4>
                  {isLatest && currentStatus === entry.status && (
                    <span className="rounded bg-gold-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-gold-600">
                      Current
                    </span>
                  )}
                </div>
                <time
                  dateTime={entry.timestamp}
                  className="text-xs font-medium text-slate-500"
                >
                  {formatDateTime(entry.timestamp)}
                </time>
              </div>

              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {entry.description}
              </p>

              {entry.responsibleParty && (
                <p className="mt-2 text-xs text-slate-500">
                  Responsible:{' '}
                  <span className="font-medium text-navy-800">
                    {entry.responsibleParty}
                  </span>
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
};

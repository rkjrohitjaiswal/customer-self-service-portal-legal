import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  FilePlus2,
  Loader,
  ArrowRight,
  BarChart3
} from 'lucide-react';
import { dashboardApi } from '../api/endpoints';
import { extractErrorMessage } from '../api/client';
import { DashboardSummaryResponse } from '../types/legal';
import { useAuthStore } from '../store/authStore';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec'
];

export const DashboardPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const [data, setData] = useState<DashboardSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await dashboardApi.getSummary();
      setData(response);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard overview.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSummary();
  }, [fetchSummary]);

  if (loading) {
    return <LoadingState message="Loading your legal matter overview..." />;
  }

  if (error) {
    return <ErrorState title="Dashboard Unavailable" message={error} onRetry={fetchSummary} />;
  }

  const summary = data?.summary ?? {
    totalRequests: 0,
    pendingRequests: 0,
    inProgressRequests: 0,
    completedRequests: 0,
    rejectedRequests: 0,
    statusBreakdown: {}
  };

  const kpiCards = [
    {
      label: 'Total Legal Requests',
      value: summary.totalRequests,
      icon: Briefcase,
      accent: 'text-navy-900 bg-navy-50'
    },
    {
      label: 'Pending Review',
      value: summary.pendingRequests,
      icon: Clock,
      accent: 'text-amber-700 bg-amber-50'
    },
    {
      label: 'In Progress',
      value: summary.inProgressRequests,
      icon: Loader,
      accent: 'text-blue-700 bg-blue-50'
    },
    {
      label: 'Completed',
      value: summary.completedRequests,
      icon: CheckCircle2,
      accent: 'text-emerald-700 bg-emerald-50'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-navy-900/10 bg-navy-900 p-6 text-white shadow-elevated sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gold-400">
            Client Matter Overview
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold sm:text-3xl">
            Welcome back, {user?.name || 'Client'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-300">
            {user?.company
              ? `${user.company} — Monitor active matters, counsel updates, and submissions.`
              : 'Monitor active legal matters, counsel updates, and new submissions.'}
          </p>
        </div>

        <Link
          to="/requests/new"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gold-500 px-5 py-3 text-sm font-semibold text-navy-950 transition hover:bg-gold-400"
        >
          <FilePlus2 className="h-4 w-4" />
          New Legal Request
        </Link>
      </div>

      {/* KPI Cards */}
      <section aria-label="Request statistics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition hover:border-navy-900/20"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {card.label}
                </span>
                <div className={`rounded-xl p-2.5 ${card.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-navy-900">{card.value}</p>
            </div>
          );
        })}
      </section>

      {/* Recent Activity & Category / Monthly Analytics */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Activity & Latest Updates */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-semibold text-navy-900">
                Recent Activity &amp; Latest Updates
              </h2>
              <p className="text-xs text-slate-500">
                Most recently updated matters and counsel notes
              </p>
            </div>
            <Link
              to="/requests"
              className="inline-flex items-center gap-1 text-xs font-semibold text-navy-800 hover:text-gold-600"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {!data?.recentActivity || data.recentActivity.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                title="No legal requests yet"
                description="Submit your first legal service request to begin tracking counsel progress."
                action={
                  <Link
                    to="/requests/new"
                    className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
                  >
                    Create Request
                  </Link>
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.recentActivity.map((item) => (
                <li key={item._id} className="py-4 first:pt-4 last:pb-0">
                  <Link
                    to={`/requests/${item._id}`}
                    className="group block rounded-xl p-2 -mx-2 transition hover:bg-slate-50"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-gold-600">
                          {item.requestCode}
                        </span>
                        <span className="text-xs text-slate-400">•</span>
                        <span className="text-xs font-medium text-slate-500">
                          {item.category}
                        </span>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>

                    <p className="mt-1.5 text-sm font-semibold text-navy-900 group-hover:text-navy-700">
                      {item.title}
                    </p>

                    {item.latestUpdate && (
                      <p className="mt-1 line-clamp-1 text-xs text-slate-600">
                        Latest: {item.latestUpdate.description}
                      </p>
                    )}

                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                      <span>
                        {item.assignedTo ? `Counsel: ${item.assignedTo}` : 'Awaiting counsel assignment'}
                      </span>
                      <time dateTime={item.updatedAt}>
                        Updated {new Date(item.updatedAt).toLocaleDateString()}
                      </time>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Category & Monthly Statistics */}
        <section className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
              <BarChart3 className="h-4 w-4 text-gold-600" />
              <h2 className="text-base font-semibold text-navy-900">
                Requests by Practice Area
              </h2>
            </div>

            {!data?.categoryBreakdown || data.categoryBreakdown.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No category data available yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {data.categoryBreakdown.map((cat) => {
                  const pct =
                    summary.totalRequests > 0
                      ? Math.round((cat.count / summary.totalRequests) * 100)
                      : 0;
                  return (
                    <div key={cat.category}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700">{cat.category}</span>
                        <span className="font-semibold text-navy-900">
                          {cat.count} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-navy-800 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <h2 className="border-b border-slate-100 pb-4 text-base font-semibold text-navy-900">
              Monthly Submission Volume
            </h2>
            {!data?.monthlyStatistics || data.monthlyStatistics.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No monthly statistics yet.</p>
            ) : (
              <div className="mt-4 grid grid-cols-3 gap-3">
                {data.monthlyStatistics.map((m) => (
                  <div
                    key={`${m.year}-${m.month}`}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center"
                  >
                    <p className="text-xs font-medium text-slate-500">
                      {MONTH_NAMES[m.month - 1] ?? m.month} {m.year}
                    </p>
                    <p className="mt-1 text-xl font-bold text-navy-900">{m.count}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

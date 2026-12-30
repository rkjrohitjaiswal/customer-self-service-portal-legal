import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  FileText,
  Paperclip,
  UserCheck,
  Briefcase
} from 'lucide-react';
import { requestsApi } from '../api/endpoints';
import { extractErrorMessage } from '../api/client';
import { DocumentAttachment, LegalRequest, REQUEST_STATUSES, RequestStatus } from '../types/legal';
import { useAuthStore } from '../store/authStore';
import { PriorityBadge, StatusBadge } from '../components/StatusBadge';
import { RequestTimeline } from '../components/RequestTimeline';
import { ErrorState, LoadingState } from '../components/StateViews';

export const RequestDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const user = useAuthStore((s) => s.user);
  const [request, setRequest] = useState<LegalRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newStatus, setNewStatus] = useState<RequestStatus>('Under Review');
  const [statusNote, setStatusNote] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [updating, setUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const fetchDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await requestsApi.getById(id);
      setRequest(res.request);
      setNewStatus(res.request.status);
      setAssignedTo(res.request.assignedTo || '');
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load request details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchDetail();
  }, [fetchDetail]);

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !statusNote.trim()) return;
    setUpdating(true);
    setUpdateError(null);
    try {
      const res = await requestsApi.updateStatus(id, {
        status: newStatus,
        description: statusNote.trim(),
        assignedTo: assignedTo.trim() || undefined
      });
      setRequest(res.request);
      setStatusNote('');
    } catch (err) {
      setUpdateError(extractErrorMessage(err, 'Failed to update request status.'));
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <LoadingState message="Loading matter details..." />;
  }

  if (error || !request) {
    return (
      <ErrorState
        title="Matter Details Unavailable"
        message={error || 'Request not found.'}
        onRetry={fetchDetail}
      />
    );
  }

  const handleDownloadDocument = async (doc: DocumentAttachment) => {
    setDownloadingFile(doc.fileName);
    setDownloadError(null);
    try {
      const blob = await requestsApi.downloadDocument(request._id, doc.fileName);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = doc.originalName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      setDownloadError(extractErrorMessage(err, 'Unable to download document.'));
    } finally {
      setDownloadingFile(null);
    }
  };

  const canUpdateStatus = user?.role === 'attorney' || user?.role === 'admin';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/requests"
          className="inline-flex items-center gap-2 text-sm font-medium text-navy-800 hover:text-gold-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Requests
        </Link>
      </div>

      {/* Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs font-semibold text-gold-600">
                {request.requestCode}
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-xs font-medium text-slate-500">
                {request.category}
              </span>
              <PriorityBadge priority={request.caseDetails?.priority ?? 'Medium'} />
            </div>
            <h1 className="mt-2 font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
              {request.title}
            </h1>
          </div>
          <StatusBadge status={request.status} />
        </div>

        <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-xs text-slate-600 sm:grid-cols-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gold-600" />
            <span>
              Submitted:{' '}
              <strong className="text-navy-900">
                {new Date(request.createdAt).toLocaleString()}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-gold-600" />
            <span>
              Assigned Counsel:{' '}
              <strong className="text-navy-900">
                {request.assignedTo || 'Pending Assignment'}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 text-gold-600" />
            <span>
              Matter Ref:{' '}
              <strong className="text-navy-900">
                {request.caseDetails?.matterReference || 'N/A'}
              </strong>
            </span>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Details */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <h2 className="flex items-center gap-2 text-base font-semibold text-navy-900">
              <FileText className="h-4 w-4 text-gold-600" />
              Matter Description
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {request.description}
            </p>

            <dl className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-slate-500">Jurisdiction</dt>
                <dd className="mt-0.5 font-medium text-navy-900">
                  {request.caseDetails?.jurisdiction || 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Opposing Party</dt>
                <dd className="mt-0.5 font-medium text-navy-900">
                  {request.caseDetails?.opposingParty || 'None / Not applicable'}
                </dd>
              </div>
              {request.caseDetails?.targetDate && (
                <div>
                  <dt className="text-xs font-medium text-slate-500">Target Date</dt>
                  <dd className="mt-0.5 font-medium text-navy-900">
                    {new Date(request.caseDetails.targetDate).toLocaleDateString()}
                  </dd>
                </div>
              )}
              {request.caseDetails?.additionalNotes && (
                <div className="sm:col-span-2">
                  <dt className="text-xs font-medium text-slate-500">Additional Notes</dt>
                  <dd className="mt-1 whitespace-pre-line text-slate-700">
                    {request.caseDetails.additionalNotes}
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {/* Supporting Documents */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <h2 className="flex items-center gap-2 text-base font-semibold text-navy-900">
              <Paperclip className="h-4 w-4 text-gold-600" />
              Supporting Documents ({request.documents?.length ?? 0})
            </h2>

            {downloadError && (
              <p role="alert" className="mt-2 text-xs text-rose-600">
                {downloadError}
              </p>
            )}

            {!request.documents || request.documents.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No supporting documents were attached to this request.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {request.documents.map((doc) => (
                  <li
                    key={doc.fileName}
                    className="flex items-center justify-between py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-navy-900">{doc.originalName}</p>
                      <p className="text-xs text-slate-500">
                        {(doc.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={downloadingFile === doc.fileName}
                      onClick={() => void handleDownloadDocument(doc)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-50"
                    >
                      {downloadingFile === doc.fileName ? 'Downloading...' : 'Download'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right Timeline & Counsel Actions */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <h2 className="mb-5 text-base font-semibold text-navy-900">
              Request Status Timeline
            </h2>
            <RequestTimeline
              entries={request.statusHistory}
              currentStatus={request.status}
            />
          </section>

          {canUpdateStatus && (
            <section className="rounded-2xl border border-navy-900/15 bg-white p-6 shadow-card">
              <h3 className="text-base font-semibold text-navy-900">
                Counsel Status Update
              </h3>
              {updateError && (
                <p className="mt-2 text-xs text-rose-600">{updateError}</p>
              )}
              <form onSubmit={handleStatusUpdate} className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    New Status
                  </label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as RequestStatus)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    {REQUEST_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Assigned Counsel
                  </label>
                  <input
                    type="text"
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    placeholder="e.g., Claire Dubois, Esq."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Update Description
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Summarize action taken..."
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={updating}
                  className="w-full rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
                >
                  {updating ? 'Updating...' : 'Record Status Update'}
                </button>
              </form>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

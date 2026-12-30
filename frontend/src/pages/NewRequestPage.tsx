import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  FileUp,
  Trash2,
  Edit3,
  Send
} from 'lucide-react';
import { requestsApi } from '../api/endpoints';
import { extractErrorMessage } from '../api/client';
import { LEGAL_CATEGORIES, PRIORITY_LEVELS } from '../types/legal';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
  'text/plain'
]);

const multiStepSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Request title must be at least 3 characters.')
    .max(200),
  category: z.enum(LEGAL_CATEGORIES, {
    errorMap: () => ({ message: 'Please select a legal service category.' })
  }),
  description: z
    .string()
    .trim()
    .min(10, 'Please provide a description of at least 10 characters.')
    .max(5000),
  priority: z.enum(PRIORITY_LEVELS),
  matterReference: z.string().trim().max(100).optional(),
  jurisdiction: z.string().trim().max(120).optional(),
  opposingParty: z.string().trim().max(160).optional(),
  targetDate: z.string().optional(),
  additionalNotes: z.string().trim().max(2000).optional()
});

type RequestFormValues = z.infer<typeof multiStepSchema>;

const STEPS = [
  { id: 1, title: 'Request Information' },
  { id: 2, title: 'Case Details' },
  { id: 3, title: 'Supporting Documents' },
  { id: 4, title: 'Review & Submit' }
];

export const NewRequestPage: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const {
    register,
    trigger,
    getValues,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<RequestFormValues>({
    resolver: zodResolver(multiStepSchema),
    mode: 'onTouched',
    defaultValues: {
      title: '',
      category: 'Contract Review',
      description: '',
      priority: 'Medium',
      matterReference: '',
      jurisdiction: '',
      opposingParty: '',
      targetDate: '',
      additionalNotes: ''
    }
  });

  const handleNext = async () => {
    if (step === 1) {
      const valid = await trigger(['title', 'category', 'description']);
      if (!valid) return;
    } else if (step === 2) {
      const valid = await trigger([
        'priority',
        'matterReference',
        'jurisdiction',
        'opposingParty',
        'targetDate',
        'additionalNotes'
      ]);
      if (!valid) return;
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;

    if (files.length + selected.length > 5) {
      setFileError('A maximum of 5 supporting documents is allowed.');
      return;
    }

    for (const file of selected) {
      if (!ALLOWED_TYPES.has(file.type)) {
        setFileError(
          `Unsupported file type for "${file.name}". Allowed: PDF, DOC, DOCX, PNG, JPG, TXT.`
        );
        return;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setFileError(`"${file.name}" exceeds the 5 MB file size limit.`);
        return;
      }
    }

    setFiles((prev) => [...prev, ...selected]);
    e.target.value = '';
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
    setFileError(null);
  };

  const onSubmit = async (values: RequestFormValues) => {
    setSubmitError(null);
    try {
      const res = await requestsApi.create({
        title: values.title,
        category: values.category,
        description: values.description,
        caseDetails: {
          priority: values.priority,
          matterReference: values.matterReference || undefined,
          jurisdiction: values.jurisdiction || undefined,
          opposingParty: values.opposingParty || undefined,
          targetDate: values.targetDate || undefined,
          additionalNotes: values.additionalNotes || undefined
        },
        files
      });
      setSuccessMessage(`Request ${res.request.requestCode} submitted successfully.`);
      setTimeout(() => {
        navigate(`/requests/${res.request._id}`, { replace: true });
      }, 600);
    } catch (err) {
      setSubmitError(extractErrorMessage(err, 'Failed to submit legal request.'));
    }
  };

  const currentValues = getValues();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-navy-900 sm:text-3xl">
          Submit New Legal Request
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Provide matter details and supporting documents for counsel review.
        </p>
      </div>

      {/* Stepper */}
      <nav aria-label="Form progress" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STEPS.map((item) => {
            const isActive = step === item.id;
            const isCompleted = step > item.id;
            return (
              <li
                key={item.id}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium ${
                  isActive
                    ? 'bg-navy-900 text-white'
                    : isCompleted
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-slate-50 text-slate-500'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isActive
                      ? 'bg-gold-500 text-navy-950'
                      : isCompleted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {isCompleted ? <Check className="h-3.5 w-3.5" /> : item.id}
                </span>
                <span className="truncate">{item.title}</span>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Form Card */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8"
      >
        {submitError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {submitError}
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
          >
            {successMessage}
          </div>
        )}

        {/* Step 1 */}
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-navy-900">
              Step 1: Request Information
            </h2>

            <div>
              <label htmlFor="title" className="block text-sm font-medium text-slate-700">
                Request Title <span className="text-rose-500">*</span>
              </label>
              <input
                id="title"
                type="text"
                placeholder="e.g., Enterprise SaaS Master Services Agreement Review"
                {...register('title')}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              />
              {errors.title && (
                <p className="mt-1 text-xs text-rose-600">{errors.title.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="category"
                className="block text-sm font-medium text-slate-700"
              >
                Legal Service Category <span className="text-rose-500">*</span>
              </label>
              <select
                id="category"
                {...register('category')}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-navy-700 focus:outline-none"
              >
                {LEGAL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1 text-xs text-rose-600">{errors.category.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="description"
                className="block text-sm font-medium text-slate-700"
              >
                Request Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="description"
                rows={5}
                placeholder="Describe the legal issue, objectives, and key questions for counsel..."
                {...register('description')}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              />
              {errors.description && (
                <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
              )}
            </div>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-navy-900">Step 2: Case Details</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="priority"
                  className="block text-sm font-medium text-slate-700"
                >
                  Priority Level
                </label>
                <select
                  id="priority"
                  {...register('priority')}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  {PRIORITY_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="targetDate"
                  className="block text-sm font-medium text-slate-700"
                >
                  Target Completion Date
                </label>
                <input
                  id="targetDate"
                  type="date"
                  {...register('targetDate')}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="matterReference"
                  className="block text-sm font-medium text-slate-700"
                >
                  Internal Matter Reference
                </label>
                <input
                  id="matterReference"
                  type="text"
                  placeholder="e.g., CORP-2026-19"
                  {...register('matterReference')}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="jurisdiction"
                  className="block text-sm font-medium text-slate-700"
                >
                  Jurisdiction / Governing Law
                </label>
                <input
                  id="jurisdiction"
                  type="text"
                  placeholder="e.g., State of New York / Delaware"
                  {...register('jurisdiction')}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="opposingParty"
                className="block text-sm font-medium text-slate-700"
              >
                Counterparty / Opposing Party (if applicable)
              </label>
              <input
                id="opposingParty"
                type="text"
                placeholder="Company or individual name"
                {...register('opposingParty')}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="additionalNotes"
                className="block text-sm font-medium text-slate-700"
              >
                Additional Details
              </label>
              <textarea
                id="additionalNotes"
                rows={3}
                placeholder="Any special instructions or stakeholder contacts..."
                {...register('additionalNotes')}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        )}

        {/* Step 3 */}
        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-navy-900">
              Step 3: Supporting Documents
            </h2>
            <p className="text-sm text-slate-500">
              Attach relevant contracts, filings, or correspondence (optional, max 5 files,
              5 MB each: PDF, DOC, DOCX, PNG, JPG, TXT).
            </p>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-8 text-center transition hover:border-navy-700 hover:bg-navy-50/30">
              <FileUp className="h-8 w-8 text-navy-700" />
              <span className="mt-2 text-sm font-semibold text-navy-900">
                Click to select supporting documents
              </span>
              <span className="mt-1 text-xs text-slate-500">
                PDF, Word, PNG, JPG, or TXT up to 5 MB
              </span>
              <input
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.txt"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {fileError && (
              <p role="alert" className="text-xs font-medium text-rose-600">
                {fileError}
              </p>
            )}

            {files.length > 0 && (
              <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
                {files.map((file, idx) => (
                  <li
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-navy-900">{file.name}</p>
                      <p className="text-xs text-slate-500">
                        {(file.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(idx)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Remove ${file.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Step 4 */}
        {step === 4 && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-navy-900">
              Step 4: Review and Submit
            </h2>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-navy-900">
                  1. Request Information
                </h3>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-gold-600"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
              </div>
              <dl className="mt-3 space-y-2 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Title</dt>
                  <dd className="font-medium text-navy-900">{currentValues.title}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Category</dt>
                  <dd className="font-medium text-navy-900">{currentValues.category}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Description</dt>
                  <dd className="whitespace-pre-line text-slate-700">
                    {currentValues.description}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-navy-900">2. Case Details</h3>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-gold-600"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
              </div>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-slate-500">Priority</dt>
                  <dd className="font-medium text-navy-900">{currentValues.priority}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Matter Reference</dt>
                  <dd className="font-medium text-navy-900">
                    {currentValues.matterReference || 'N/A'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Jurisdiction</dt>
                  <dd className="font-medium text-navy-900">
                    {currentValues.jurisdiction || 'Not specified'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Opposing Party</dt>
                  <dd className="font-medium text-navy-900">
                    {currentValues.opposingParty || 'None'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-navy-900">
                  3. Supporting Documents ({files.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:text-gold-600"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
              </div>
              {files.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No files attached.</p>
              ) : (
                <ul className="mt-2 list-disc pl-5 text-xs text-slate-700">
                  {files.map((f, i) => (
                    <li key={`${f.name}-${i}`}>{f.name}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Navigation Footer */}
        <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
          <button
            type="button"
            disabled={step === 1 || isSubmitting}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Back
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800"
            >
              Continue
              <ChevronRight className="h-4 w-4 text-gold-400" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-gold-500 px-6 py-2.5 text-sm font-semibold text-navy-950 transition hover:bg-gold-400 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {isSubmitting ? 'Submitting...' : 'Submit Legal Request'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

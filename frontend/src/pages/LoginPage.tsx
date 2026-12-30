import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Scale, Lock, Mail, ArrowRight, Shield } from 'lucide-react';
import { authApi } from '../api/endpoints';
import { extractErrorMessage } from '../api/client';
import { useAuthStore } from '../store/authStore';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid corporate email address.'),
  password: z.string().min(1, 'Password is required.')
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [serverError, setServerError] = useState<string | null>(null);

  const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' }
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const response = await authApi.login(values);
      setAuth(response.user, response.token);
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Unable to sign in. Please verify your credentials.'));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-12">
      {/* Left Firm Branding Panel */}
      <div className="hidden bg-navy-900 px-12 py-16 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-500/40 bg-navy-800 text-gold-400">
              <Scale className="h-6 w-6" />
            </div>
            <div>
              <p className="font-serif text-2xl font-bold tracking-wide">
                Vanguard &amp; Sterling LLP
              </p>
              <p className="text-xs uppercase tracking-[0.2em] text-gold-400">
                Corporate Counsel
              </p>
            </div>
          </div>

          <h1 className="mt-16 font-serif text-4xl font-semibold leading-tight text-white">
            Executive Client Self-Service Portal
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
            Submit new legal matters, upload privileged supporting documentation, and
            track real-time counsel progress in a confidential, enterprise-grade
            workspace.
          </p>
        </div>

        <div className="rounded-2xl border border-navy-800 bg-navy-950/60 p-6">
          <div className="flex items-center gap-2.5 text-gold-400">
            <Shield className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Client Confidentiality
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            All communications and matter filings are encrypted in transit and scoped
            strictly to your authorized corporate account.
          </p>
        </div>
      </div>

      {/* Right Login Form */}
      <div className="flex min-h-screen items-center justify-center px-4 py-12 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-elevated sm:p-10">
          <div className="mb-8 lg:hidden flex items-center gap-2.5">
            <Scale className="h-6 w-6 text-navy-900" />
            <span className="font-serif text-xl font-bold text-navy-900">
              Vanguard &amp; Sterling LLP
            </span>
          </div>

          <h2 className="text-2xl font-bold text-navy-900">Client Sign In</h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Access your corporate legal matters and request history.
          </p>

          {serverError && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-slate-700"
              >
                Corporate Email
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="counsel@company.com"
                  {...register('email')}
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 transition focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-xs text-rose-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...register('password')}
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 transition focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
                />
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-rose-600">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Signing in...' : 'Sign In to Portal'}
              {!isSubmitting && <ArrowRight className="h-4 w-4 text-gold-400" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            New corporate client?{' '}
            <Link
              to="/register"
              className="font-semibold text-navy-800 underline-offset-4 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

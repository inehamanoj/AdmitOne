import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuth } from '../hooks/useAuth';

interface LoginLocationState {
  from?: { pathname?: string };
  registeredMessage?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = (location.state as LoginLocationState | null) ?? null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/events" replace />;
  }

  const validate = (): boolean => {
    const errors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      const redirectTo = locationState?.from?.pathname || '/events';
      navigate(redirectTo, { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else if (err instanceof Error) {
        setServerError(err.message);
      } else {
        setServerError('Unable to sign in. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F6F1] px-4 py-10 sm:flex sm:items-center sm:justify-center sm:px-6">
      <div className="mx-auto grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[#DDD7CC] bg-white shadow-sm md:grid-cols-5">
        <aside className="flex flex-col justify-between bg-[#141413] p-8 text-[#F8F6F1] md:col-span-2">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D94E28] text-sm font-black tracking-tighter text-white">
                A1
              </span>
              <span className="text-lg font-bold tracking-tight">AdmitOne</span>
            </div>
            <h1 className="mt-8 text-2xl font-bold leading-tight tracking-tight">
              Your front-row pass to live experiences.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#A8A29E]">
              Browse upcoming concerts, conferences, sports, and theatre performances with instant
              seat confirmation.
            </p>
          </div>
          <p className="mt-8 border-t border-white/10 pt-4 text-xs uppercase tracking-[0.14em] text-[#A8A29E]">
            Box Office Portal
          </p>
        </aside>

        <section className="p-6 sm:p-10 md:col-span-3">
          <h2 className="text-2xl font-bold tracking-tight text-[#141413]">Sign in</h2>
          <p className="mt-1 text-sm text-[#57534E]">
            Enter your account credentials to continue.
          </p>

          {locationState?.registeredMessage && (
            <div
              role="status"
              className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
            >
              {locationState.registeredMessage}
            </div>
          )}

          {serverError && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-[#141413]">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-[#DDD7CC] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#A8A29E] focus:border-[#D94E28] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D94E28]/20"
              />
              {fieldErrors.email && (
                <p id="login-email-error" className="mt-1.5 text-xs font-medium text-red-700">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-[#141413]"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                placeholder="Enter your password"
                className="mt-1.5 w-full rounded-xl border border-[#DDD7CC] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#A8A29E] focus:border-[#D94E28] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D94E28]/20"
              />
              {fieldErrors.password && (
                <p id="login-password-error" className="mt-1.5 text-xs font-medium text-red-700">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-[#D94E28] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#BE3F1D] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28] focus-visible:ring-offset-2"
            >
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#57534E]">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#D94E28] hover:text-[#BE3F1D] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
            >
              Create one
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}

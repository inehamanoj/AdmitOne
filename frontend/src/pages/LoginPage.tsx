import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { PasswordInput } from '../components/PasswordInput';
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
    <div className="flex min-h-screen items-center justify-center bg-bg px-4 py-4 sm:px-6 sm:py-10">
      <div className="mx-auto grid w-full max-w-4xl overflow-hidden rounded-2xl border border-border bg-surface shadow-card sm:rounded-3xl md:grid-cols-5">
        <aside className="bg-aside-bg px-5 py-4 text-aside-ink md:col-span-2 md:flex md:flex-col md:justify-between md:border-r md:border-aside-border md:p-8">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-sm font-black tracking-tighter text-accent-ink">
                A1
              </span>
              <span className="text-lg font-bold tracking-tight">AdmitOne</span>
            </div>
            <h1 className="mt-2.5 text-base font-bold leading-snug tracking-tight md:mt-8 md:text-2xl md:leading-tight">
              Your front-row pass to live experiences.
            </h1>
            <p className="mt-3 hidden text-sm leading-relaxed text-aside-ink-muted md:block">
              Browse upcoming concerts, conferences, sports, and theatre performances with instant
              seat confirmation.
            </p>
          </div>
          <p className="mt-8 hidden border-t border-aside-border pt-4 text-xs uppercase tracking-[0.14em] text-aside-ink-muted md:block">
            Box Office Portal
          </p>
        </aside>

        <section className="p-5 sm:p-8 md:col-span-3 md:p-10">
          <h2 className="text-2xl font-bold tracking-tight text-ink">Sign in</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Enter your account credentials to continue.
          </p>

          {locationState?.registeredMessage && (
            <div
              role="status"
              className="mt-5 rounded-xl border border-success-border bg-success-surface px-4 py-3 text-sm font-medium text-success-surface-ink"
            >
              {locationState.registeredMessage}
            </div>
          )}

          {serverError && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-danger-border bg-danger-surface px-4 py-3 text-sm font-medium text-danger-surface-ink"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4 sm:mt-6 sm:space-y-5">
            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-ink">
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
                className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
              />
              {fieldErrors.email && (
                <p id="login-email-error" className="mt-1.5 text-xs font-medium text-danger">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-ink"
              >
                Password
              </label>
              <PasswordInput
                id="login-password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
                placeholder="Enter your password"
              />
              {fieldErrors.password && (
                <p id="login-password-error" className="mt-1.5 text-xs font-medium text-danger">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink shadow-xs transition-colors motion-reduce:transition-none hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-ink-muted sm:mt-6">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="inline-flex min-h-11 items-center font-semibold text-accent hover:text-accent-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              Create one
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}

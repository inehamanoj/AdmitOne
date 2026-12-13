import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { PasswordInput } from '../components/PasswordInput';
import { useAuth } from '../hooks/useAuth';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

interface RegisterFieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/events" replace />;
  }

  const validate = (): boolean => {
    const errors: RegisterFieldErrors = {};

    if (!name.trim()) {
      errors.name = 'Full name is required.';
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < MIN_PASSWORD_LENGTH) {
      errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }

    if (confirmPassword !== password) {
      errors.confirmPassword = 'Passwords do not match.';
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
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      navigate('/login', {
        replace: true,
        state: {
          registeredMessage: 'Account created! Sign in with your email and password.',
        },
      });
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else if (err instanceof Error) {
        setServerError(err.message);
      } else {
        setServerError('Registration failed. Please try again.');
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
              Create your box office pass.
            </h1>
            <p className="mt-3 hidden text-sm leading-relaxed text-aside-ink-muted md:block">
              Register once to discover upcoming shows, reserve seats atomically, and manage all
              your bookings in one place.
            </p>
          </div>
          <p className="mt-8 hidden border-t border-aside-border pt-4 text-xs uppercase tracking-[0.14em] text-aside-ink-muted md:block">
            Instant Ticketing
          </p>
        </aside>

        <section className="p-5 sm:p-8 md:col-span-3 md:p-10">
          <h2 className="text-2xl font-bold tracking-tight text-ink">Create account</h2>
          <p className="mt-1 text-sm text-ink-muted">
            Fill in your details to get started.
          </p>

          {serverError && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-danger-border bg-danger-surface px-4 py-3 text-sm font-medium text-danger-surface-ink"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4 sm:mt-6">
            <div>
              <label htmlFor="register-name" className="block text-sm font-semibold text-ink">
                Full name
              </label>
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'register-name-error' : undefined}
                placeholder="Alex Morgan"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
              />
              {fieldErrors.name && (
                <p id="register-name-error" className="mt-1.5 text-xs font-medium text-danger">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="register-email" className="block text-sm font-semibold text-ink">
                Email
              </label>
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
                placeholder="you@example.com"
                className="mt-1.5 min-h-11 w-full rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:bg-surface-raised focus:outline-none focus:ring-2 focus:ring-focus-ring/20"
              />
              {fieldErrors.email && (
                <p id="register-email-error" className="mt-1.5 text-xs font-medium text-danger">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="block text-sm font-semibold text-ink"
              >
                Password
              </label>
              <PasswordInput
                id="register-password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'register-password-error' : undefined}
                placeholder="At least 8 characters"
              />
              {fieldErrors.password && (
                <p id="register-password-error" className="mt-1.5 text-xs font-medium text-danger">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="register-confirm-password"
                className="block text-sm font-semibold text-ink"
              >
                Confirm password
              </label>
              <PasswordInput
                id="register-confirm-password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={
                  fieldErrors.confirmPassword ? 'register-confirm-password-error' : undefined
                }
                placeholder="Re-enter your password"
              />
              {fieldErrors.confirmPassword && (
                <p
                  id="register-confirm-password-error"
                  className="mt-1.5 text-xs font-medium text-danger"
                >
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink shadow-xs transition-colors motion-reduce:transition-none hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-ink-muted sm:mt-6">
            Already registered?{' '}
            <Link
              to="/login"
              className="inline-flex min-h-11 items-center font-semibold text-accent hover:text-accent-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              Sign in
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}

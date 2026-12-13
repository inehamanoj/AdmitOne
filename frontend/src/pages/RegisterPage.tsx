import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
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
              Create your box office pass.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#A8A29E]">
              Register once to discover upcoming shows, reserve seats atomically, and manage all
              your bookings in one place.
            </p>
          </div>
          <p className="mt-8 border-t border-white/10 pt-4 text-xs uppercase tracking-[0.14em] text-[#A8A29E]">
            Instant Ticketing
          </p>
        </aside>

        <section className="p-6 sm:p-10 md:col-span-3">
          <h2 className="text-2xl font-bold tracking-tight text-[#141413]">Create account</h2>
          <p className="mt-1 text-sm text-[#57534E]">
            Fill in your details to get started.
          </p>

          {serverError && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label htmlFor="register-name" className="block text-sm font-semibold text-[#141413]">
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
                className="mt-1.5 w-full rounded-xl border border-[#DDD7CC] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#A8A29E] focus:border-[#D94E28] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D94E28]/20"
              />
              {fieldErrors.name && (
                <p id="register-name-error" className="mt-1.5 text-xs font-medium text-red-700">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="register-email" className="block text-sm font-semibold text-[#141413]">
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
                className="mt-1.5 w-full rounded-xl border border-[#DDD7CC] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#A8A29E] focus:border-[#D94E28] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D94E28]/20"
              />
              {fieldErrors.email && (
                <p id="register-email-error" className="mt-1.5 text-xs font-medium text-red-700">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="block text-sm font-semibold text-[#141413]"
              >
                Password
              </label>
              <input
                id="register-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'register-password-error' : undefined}
                placeholder="At least 8 characters"
                className="mt-1.5 w-full rounded-xl border border-[#DDD7CC] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#A8A29E] focus:border-[#D94E28] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D94E28]/20"
              />
              {fieldErrors.password && (
                <p id="register-password-error" className="mt-1.5 text-xs font-medium text-red-700">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="register-confirm-password"
                className="block text-sm font-semibold text-[#141413]"
              >
                Confirm password
              </label>
              <input
                id="register-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                aria-describedby={
                  fieldErrors.confirmPassword ? 'register-confirm-password-error' : undefined
                }
                placeholder="Re-enter your password"
                className="mt-1.5 w-full rounded-xl border border-[#DDD7CC] bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#A8A29E] focus:border-[#D94E28] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D94E28]/20"
              />
              {fieldErrors.confirmPassword && (
                <p
                  id="register-confirm-password-error"
                  className="mt-1.5 text-xs font-medium text-red-700"
                >
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-2 w-full rounded-xl bg-[#D94E28] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#BE3F1D] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28] focus-visible:ring-offset-2"
            >
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#57534E]">
            Already registered?{' '}
            <Link
              to="/login"
              className="font-semibold text-[#D94E28] hover:text-[#BE3F1D] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
            >
              Sign in
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}

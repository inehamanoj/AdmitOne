import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../hooks/useAuth';

interface NavbarProps {
  mobileSearchOpen?: boolean;
  onMobileSearchToggle?: () => void;
}

function ThemeIcon({ isDark }: { isDark: boolean }) {
  if (isDark) {
    return (
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
      </svg>
    );
  }

  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

export function Navbar({ mobileSearchOpen = false, onMobileSearchToggle }: NavbarProps) {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  const isDark = theme === 'dark';
  const themeToggleLabel = isDark ? 'Switch to light theme' : 'Switch to dark theme';

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && mobileMenuRef.current?.contains(event.target)) {
        return;
      }
      setMenuOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur transition-colors motion-reduce:transition-none">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6 sm:py-3">
        <Link
          to="/events"
          onClick={() => setMenuOpen(false)}
          className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-xs font-black tracking-tighter text-accent-ink shadow-xs"
          >
            A1
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-ink">
              AdmitOne
            </span>
            <span className="hidden text-[11px] font-medium text-ink-muted sm:block">
              Box Office
            </span>
          </div>
        </Link>

        <div className="hidden shrink-0 items-center gap-2.5 sm:flex">
          {user && (
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                isAdmin
                  ? 'border-badge-concert-border bg-badge-concert-bg text-badge-concert-ink'
                  : 'border-border bg-surface-subtle text-ink-muted'
              }`}
            >
              {isAdmin ? 'Admin' : 'User'}
            </span>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={themeToggleLabel}
            title={themeToggleLabel}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-ink transition-colors motion-reduce:transition-none hover:border-ink hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <ThemeIcon isDark={isDark} />
          </button>

          <button
            type="button"
            onClick={logout}
            className="inline-flex min-h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-ink transition-colors motion-reduce:transition-none hover:border-ink hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            Log out
          </button>
        </div>

        <div ref={mobileMenuRef} className="relative flex items-center gap-2 sm:hidden">
          <button
            type="button"
            aria-label="Search events"
            aria-expanded={mobileSearchOpen}
            onClick={() => {
              setMenuOpen(false);
              onMobileSearchToggle?.();
            }}
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              mobileSearchOpen
                ? 'border-accent bg-accent text-accent-ink'
                : 'border-border bg-surface text-ink hover:bg-surface-subtle'
            }`}
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="m20 20-3.5-3.5" />
            </svg>
          </button>

          <button
            ref={menuButtonRef}
            type="button"
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-ink transition-colors motion-reduce:transition-none hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="Mobile menu"
              className={`absolute right-0 top-full z-40 mt-2.5 w-56 rounded-2xl border p-2 backdrop-blur-xl backdrop-saturate-150 ${
                isDark
                  ? 'border-white/10 bg-[rgba(38,35,46,0.72)] shadow-[0_22px_44px_-16px_rgba(0,0,0,0.8),0_6px_16px_-8px_rgba(0,0,0,0.5)]'
                  : 'border-black/10 bg-[rgba(240,240,243,0.82)] shadow-[0_22px_44px_-16px_rgba(24,24,27,0.3),0_6px_16px_-10px_rgba(24,24,27,0.16)]'
              }`}
            >
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={toggleTheme}
                  aria-label={themeToggleLabel}
                  className={`inline-flex min-h-11 w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                    isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
                  }`}
                >
                  <span>Theme: {isDark ? 'Dark' : 'Light'}</span>
                  <ThemeIcon isDark={isDark} />
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    logout();
                  }}
                  className={`inline-flex min-h-11 w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                    isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'
                  }`}
                >
                  <span>Log out</span>
                  {user && (
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${
                        isAdmin
                          ? 'border-badge-concert-border bg-badge-concert-bg text-badge-concert-ink'
                          : 'border-border bg-surface-subtle text-ink-muted'
                      }`}
                    >
                      {isAdmin ? 'Admin' : 'User'}
                    </span>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

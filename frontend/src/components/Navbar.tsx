import { type ComponentProps } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../hooks/useAuth';
import PillNav, { type PillNavItem } from './reactbits/PillNav';

interface NavbarProps {
  mobileSearchOpen?: boolean;
  onMobileSearchToggle?: () => void;
}

function RouterLink({
  href,
  ...rest
}: { href?: string } & Omit<ComponentProps<typeof Link>, 'to'>) {
  return <Link to={href ?? '/events'} {...rest} />;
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

function LogoutIcon() {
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
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

export function Navbar({ mobileSearchOpen = false, onMobileSearchToggle }: NavbarProps) {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  const isDark = theme === 'dark';
  const themeToggleLabel = isDark ? 'Switch to light theme' : 'Switch to dark theme';
  const isOnEventsPage = location.pathname === '/events';
  const highlightColor = isDark ? '#eda32a' : '#82202e';

  const logoMark = (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-full w-full">
      <rect width="24" height="24" rx="12" fill="var(--accent)" />
      <text
        x="12"
        y="15.5"
        textAnchor="middle"
        fill="var(--accent-ink)"
        fontSize="10"
        fontWeight="900"
        fontFamily="system-ui, sans-serif"
      >
        A1
      </text>
    </svg>
  );

  const navItems: PillNavItem[] = [
    { label: 'Events', href: '/events' },
    { label: 'My Bookings', href: '/bookings' },
    ...(isAdmin ? [{ label: 'Admin', href: '/admin' }] : []),
  ];

  const mobileThemeLabel = isDark ? 'Light theme' : 'Dark theme';
  const mobileItems: PillNavItem[] = [
    ...navItems,
    {
      label: mobileThemeLabel,
      icon: <ThemeIcon isDark={isDark} />,
      ariaLabel: themeToggleLabel,
    },
    {
      label: 'Log out',
      icon: <LogoutIcon />,
    },
  ];

  const handleMobileItemClick = (item: PillNavItem) => {
    if (!item.href) {
      if (item.label === mobileThemeLabel) {
        toggleTheme();
      } else if (item.label === 'Log out') {
        logout();
      }
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur transition-colors motion-reduce:transition-none">
      <div className="mx-auto max-w-6xl px-4 py-2.5 sm:px-6 sm:py-3">
        <div className="relative w-full sm:hidden">
          <PillNav
            logo={logoMark}
            logoAlt="AdmitOne"
            logoHref="/events"
            linkComponent={RouterLink}
            items={mobileItems}
            activeHref={location.pathname}
            onItemClick={handleMobileItemClick}
            theme={isDark ? 'dark' : 'light'}
            itemStyle="pill"
            hoverEffect="fill"
            indicator="dot"
            bounce={0.1}
            highlightColor={highlightColor}
            collapse="always"
            ariaLabel="Mobile"
          />

          <button
            type="button"
            aria-label="Search events"
            aria-expanded={isOnEventsPage ? mobileSearchOpen : undefined}
            onClick={() => onMobileSearchToggle?.()}
            className={`absolute right-13 top-0 z-[2] inline-flex h-11 w-11 items-center justify-center rounded-full border transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              isOnEventsPage && mobileSearchOpen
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
        </div>

        <div className="hidden sm:flex sm:w-full sm:items-center sm:justify-between sm:gap-4">
          <PillNav
            logo={logoMark}
            logoAlt="AdmitOne"
            logoHref="/events"
            linkComponent={RouterLink}
            items={navItems}
            activeHref={location.pathname}
            theme={isDark ? 'dark' : 'light'}
            itemStyle="pill"
            hoverEffect="fill"
            indicator="dot"
            bounce={0.1}
            highlightColor={highlightColor}
            collapse="never"
            ariaLabel="Primary"
          />

          <div className="flex shrink-0 items-center gap-2.5">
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
        </div>
      </div>
    </header>
  );
}

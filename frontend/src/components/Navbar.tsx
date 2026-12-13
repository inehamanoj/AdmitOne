import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28] ${
      isActive
        ? 'bg-[#141413] text-[#F8F6F1]'
        : 'text-[#57534E] hover:text-[#141413] hover:bg-[#EFECE4]'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-[#DDD7CC] bg-[#F8F6F1]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          to="/events"
          className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D94E28] text-xs font-black tracking-tighter text-white shadow-xs"
          >
            A1
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-[#141413]">
              AdmitOne
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#78716C]">
              Box Office
            </span>
          </div>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1.5 sm:flex">
          <NavLink to="/events" className={navLinkClass}>
            Events
          </NavLink>
          <NavLink to="/bookings" className={navLinkClass}>
            My Bookings
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-3 sm:flex">
          {user && (
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                isAdmin
                  ? 'border-[#F6C8B8] bg-[#FDECE6] text-[#A83515]'
                  : 'border-[#DDD7CC] bg-[#EFECE4] text-[#57534E]'
              }`}
            >
              {user.role}
            </span>
          )}
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-[#DDD7CC] bg-white px-3 py-1.5 text-sm font-medium text-[#141413] transition-colors hover:border-[#141413] hover:bg-[#EFECE4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
          >
            Log out
          </button>
        </div>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg border border-[#DDD7CC] bg-white p-2 text-[#141413] sm:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D94E28]"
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
      </div>

      {menuOpen && (
        <div className="border-t border-[#DDD7CC] bg-[#F8F6F1] px-4 py-3 sm:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1.5">
            <NavLink to="/events" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                Admin
              </NavLink>
            )}
          </nav>
          <div className="mt-3 flex items-center justify-between border-t border-[#DDD7CC] pt-3">
            {user && (
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
                  isAdmin
                    ? 'border-[#F6C8B8] bg-[#FDECE6] text-[#A83515]'
                    : 'border-[#DDD7CC] bg-[#EFECE4] text-[#57534E]'
                }`}
              >
                {user.role}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                logout();
              }}
              className="rounded-lg border border-[#DDD7CC] bg-white px-3 py-1.5 text-sm font-medium text-[#141413] hover:bg-[#EFECE4]"
            >
              Log out
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

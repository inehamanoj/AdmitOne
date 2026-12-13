import { useState, type ComponentProps } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../hooks/useAuth';
import { Navbar } from './Navbar';
import PillNav, { type PillNavItem } from './reactbits/PillNav';

export interface LayoutOutletContext {
  mobileSearchOpen: boolean;
  setMobileSearchOpen: (open: boolean) => void;
}

function RouterLink({
  href,
  ...rest
}: { href?: string } & Omit<ComponentProps<typeof Link>, 'to'>) {
  return <Link to={href ?? '/events'} {...rest} />;
}

export function Layout() {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { theme } = useTheme();

  const isDark = theme === 'dark';
  const highlightColor = isDark ? '#dc2626' : '#b91c1c';

  const footerItems: PillNavItem[] = [
    { label: 'Events', href: '/events' },
    { label: 'My Bookings', href: '/bookings' },
    ...(isAdmin ? [{ label: 'Admin', href: '/admin' }] : []),
  ];

  const handleMobileSearchToggle = () => {
    if (location.pathname !== '/events') {
      setMobileSearchOpen(true);
      navigate('/events');
      return;
    }
    setMobileSearchOpen((prev) => !prev);
  };

  return (
    <div className="min-h-screen text-ink">
      <Navbar
        mobileSearchOpen={location.pathname === '/events' && mobileSearchOpen}
        onMobileSearchToggle={handleMobileSearchToggle}
      />
      <main className="mx-auto max-w-6xl px-4 pt-4 pb-24 sm:px-6 sm:pt-8 sm:pb-24">
        <Outlet context={{ mobileSearchOpen, setMobileSearchOpen } satisfies LayoutOutletContext} />
      </main>
      <footer className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-4">
        <PillNav
          linkComponent={RouterLink}
          items={footerItems}
          activeHref={location.pathname}
          theme={isDark ? 'dark' : 'light'}
          itemStyle="pill"
          hoverEffect="fill"
          indicator="pill"
          bounce={0.1}
          highlightColor={highlightColor}
          highlightTextColor="#ffffff"
          collapse="never"
          ariaLabel="Footer navigation"
          className="pointer-events-auto"
        />
      </footer>
    </div>
  );
}

import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Navbar } from './Navbar';

export interface LayoutOutletContext {
  mobileSearchOpen: boolean;
  setMobileSearchOpen: (open: boolean) => void;
}

export function Layout() {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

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
        mobileSearchOpen={mobileSearchOpen}
        onMobileSearchToggle={handleMobileSearchToggle}
      />
      <main className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-8">
        <Outlet context={{ mobileSearchOpen, setMobileSearchOpen } satisfies LayoutOutletContext} />
      </main>
    </div>
  );
}

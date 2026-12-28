import { Outlet } from 'react-router-dom';
import Logo from '../components/common/Logo.jsx';
import ThemeToggle from '../components/common/ThemeToggle.jsx';
import { useSeo } from '../hooks/useSeo.js';

export default function AuthLayout() {
  useSeo({ noindex: true });
  return (
    <div className="min-h-screen">
      <header className="container-page flex h-16 items-center justify-between">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="mx-auto w-full max-w-[29rem] px-5 pb-12 pt-8 sm:px-8 sm:pt-[9vh]">
        <div className="border-t-2 border-brand-700 pt-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

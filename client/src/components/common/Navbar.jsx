import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, PenLine, Search, X } from 'lucide-react';
import Logo from './Logo.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import UserMenu from './UserMenu.jsx';
import NotificationBell from '../notifications/NotificationBell.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../context/ToastContext.jsx';

const links = [
  { to: '/', label: 'Home' },
  { to: '/explore', label: 'Explore' },
  { to: '/explore#categories', label: 'Categories' },
  { to: '/about', label: 'About' },
];

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'text-brand-700 dark:text-brand-300'
      : 'text-ink-600 hover:text-ink-900 dark:text-ink-300 dark:hover:text-white'
  }`;

export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const toast = useToast();
  const menuButton = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const { hash, pathname } = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [hash, pathname]);
  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  const onSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
    setOpen(false);
  };

  const onMobileLogout = async () => {
    setOpen(false);
    if (!(await logout())) return;
    navigate('/');
    toast.success('Logged out');
  };

  const navigation = links.map(({ label, to }) => {
    const active = to === (pathname === '/explore' && hash === '#categories' ? pathname + hash : pathname);
    return (
      <Link
        key={label}
        to={to}
        aria-current={active ? 'page' : undefined}
        className={linkClass({ isActive: active })}
        onClick={() => setOpen(false)}
      >
        {label}
      </Link>
    );
  });

  return (
    <header className="sticky top-0 z-40 border-b border-ink-200/70 bg-white dark:border-ink-800 dark:bg-ink-950">
      <div className="container-page flex h-16 items-center gap-2 xl:gap-4">
        <Logo />

        <nav className="hidden items-center lg:flex xl:ml-4" aria-label="Main">
          {navigation}
        </nav>

        <form onSubmit={onSearch} className="ml-auto hidden w-44 md:block xl:w-60" role="search">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="input !py-2 pl-9 dark:placeholder:text-ink-300"
              placeholder="Search articles"
              autoComplete="off"
              maxLength={100}
              aria-label="Search articles"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>

          <Link to="/dashboard/write" className="btn-ghost hidden !px-3 lg:inline-flex">
            <PenLine size={16} /> Write
          </Link>

          {loading ? (
            <span className="h-8 w-8" aria-hidden="true" />
          ) : user ? (
            <>
              <NotificationBell />
              <UserMenu />
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost hidden !px-3 sm:inline-flex">
                Log in
              </Link>

              <Link to="/register" className="btn-primary shrink-0 !px-3">
                Sign up
              </Link>
            </>
          )}

          <button
            className="btn-ghost !px-2.5 lg:hidden"
            onClick={() => setOpen((o) => !o)}
            ref={menuButton}
            aria-label="Toggle menu"
            aria-expanded={open}
            aria-controls={open ? 'mobile-navigation' : undefined}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-ink-200 bg-white px-5 py-4 dark:border-ink-800 dark:bg-ink-950 lg:hidden">
          <form onSubmit={onSearch} className="mb-3 md:hidden" role="search">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="input"
              maxLength={100}
              placeholder="Search articles"
              aria-label="Search articles"
            />
          </form>

          <nav id="mobile-navigation" className="flex flex-col" aria-label="Mobile">
            {navigation}

            <NavLink to="/dashboard/write" className={linkClass} onClick={() => setOpen(false)}>
              Write
            </NavLink>

            {user && (
              <NavLink to="/dashboard" end className={linkClass} onClick={() => setOpen(false)}>
                Dashboard
              </NavLink>
            )}
          </nav>

          <div className="mt-4 flex items-center justify-between border-t border-ink-100 pt-4 dark:border-ink-800">
            <span className="text-sm text-ink-500">Appearance</span>
            <ThemeToggle />
          </div>

          <div className="mt-4 flex gap-2">
            {user ? (
              <button className="btn-secondary flex-1" onClick={onMobileLogout}>
                Log out
              </button>
            ) : (
              <>
                <Link to="/login" className="btn-secondary flex-1" onClick={() => setOpen(false)}>
                  Log in
                </Link>

                <Link to="/register" className="btn-primary flex-1" onClick={() => setOpen(false)}>
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

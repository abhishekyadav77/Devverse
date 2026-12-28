import { useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Logo from '../components/common/Logo.jsx';
import ThemeToggle from '../components/common/ThemeToggle.jsx';
import { useSeo } from '../hooks/useSeo.js';

export default function SidebarLayout({ title, items }) {
  useSeo({ noindex: true });
  const toggle = useRef(null);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const current = items.find((i) => i.to === pathname)?.label || 'Edit post';
  return (
    <div className="mx-auto min-h-screen max-w-[94rem] lg:flex">
      <aside
        onKeyDown={(event) => {
          if (open && event.key === 'Escape') {
            setOpen(false);
            toggle.current?.focus();
          }
        }}
        className="border-b border-ink-200 dark:border-ink-800 lg:sticky lg:top-0 lg:h-screen lg:w-56 lg:shrink-0 lg:overflow-y-auto lg:border-b-0 lg:border-r"
      >
        <div className="flex h-16 items-center justify-between gap-2 px-5 sm:px-8 lg:px-5">
          <Logo />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <button
              className="btn-ghost !p-2 lg:hidden"
              aria-expanded={open}
              ref={toggle}
              aria-controls="workspace-nav"
              aria-label={title + ' menu'}
              onClick={() => setOpen(!open)}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        <div className="px-5 pb-3 text-sm text-ink-500 sm:px-8 lg:px-5 lg:pt-7">
          {title}
          <span className="lg:hidden"> / {current}</span>
        </div>
        <nav
          id="workspace-nav"
          aria-label={title}
          className={
            (open ? 'grid ' : 'hidden ') + 'grid-cols-2 gap-1 px-3 pb-4 sm:grid-cols-4 lg:grid lg:grid-cols-1'
          }
        >
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                'flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold ' +
                (isActive
                  ? 'bg-brand-50 text-brand-800 dark:bg-brand-900/40 dark:text-brand-300'
                  : 'text-ink-600 hover:bg-ink-50 dark:text-ink-300 dark:hover:bg-ink-800')
              }
            >
              <Icon size={17} />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <div className="workspace">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

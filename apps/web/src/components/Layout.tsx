import { useEffect, useRef } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getMe } from '../api/me';
import { UnauthorizedError } from '../api/errors';
import LoadError from './LoadError';
import Logo from './Logo';
import Avatar from './Avatar';
import { PlusIcon, WifiOffIcon } from './icons';
import { useOnline } from '../hooks';
import { ui } from '../ui';

// `alsoFor`: other pages that belong under this item (a file opens from the Library,
// Achievements from Tools).
type Role = 'STUDENT' | 'STAFF' | 'FACULTY' | 'ADMIN';

// `only`: the roles that see this item (everyone when left out).
// Exam Crunch and Revise are study tools, so only students get them; Admin is for admins.
const links: { to: string; label: string; end?: boolean; alsoFor?: string[]; only?: Role[] }[] = [
  { to: '/', label: 'Home', end: true },
  { to: '/library', label: 'Library', alsoFor: ['/files'] },
  { to: '/courses', label: 'Courses' },
  { to: '/crunch', label: 'Exam Crunch', only: ['STUDENT'] },
  { to: '/revise', label: 'Revise', only: ['STUDENT'] },
  { to: '/discuss', label: 'Discussions' },
  { to: '/tools', label: 'Tools', alsoFor: ['/achievements', '/calendar'] },
  { to: '/mine', label: 'My files' },
  { to: '/admin/requests', label: 'Admin', alsoFor: ['/admin'], only: ['ADMIN'] },
];

export default function Layout() {
  const me = useQuery({ queryKey: ['me'], queryFn: getMe });
  const online = useOnline();
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement>(null);

  // On phones the menu scrolls sideways: keep the current page's item in view.
  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"], [data-active="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [pathname]);

  // Not signed in: go to the sign-in page.
  if (me.error instanceof UnauthorizedError) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-30 border-b-[1.5px] border-ink bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <Link to="/" className={`flex items-center gap-2.5 rounded-xl ${ui.focus}`}>
            <Logo />
            <span className="text-lg font-extrabold tracking-tight">CampusShare</span>
          </Link>

          {me.isSuccess && (
            <>
              <nav
                ref={navRef}
                aria-label="Main"
                className="order-last -mx-4 w-[calc(100%+2rem)] overflow-x-auto px-4 pb-0.5 xl:order-none xl:mx-0 xl:w-auto xl:px-0"
              >
                <ul className="flex min-w-full gap-1 rounded-full bg-mist p-1 xl:min-w-0">
                    {links.filter((l) => !l.only || l.only.includes(me.data.role)).map((l) => {
                    const under = l.alsoFor?.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ?? false;
                    return (
                      <li key={l.to} className="flex-1 xl:flex-none">
                        <NavLink
                          to={l.to}
                          end={l.end}
                          data-active={under ? 'true' : undefined}
                          className={({ isActive }) =>
                            `flex min-h-10 items-center justify-center rounded-full px-3 text-[13px] font-bold whitespace-nowrap transition-colors sm:px-4 sm:text-sm xl:px-3 ${ui.focus} ${
                              isActive || under ? 'bg-ink text-white' : 'text-ink hover:bg-white'
                            }`
                          }
                        >
                          {l.label}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              <div className="ml-auto flex items-center gap-2">
                <NavLink
                  to="/upload"
                  aria-label="Upload"
                  className={({ isActive }) =>
                    `inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-emerald text-[15px] font-bold text-emerald-ink transition-colors hover:bg-[#00965f] sm:px-5 ${ui.focus} ${
                      isActive ? 'ring-[1.5px] ring-ink ring-offset-2' : ''
                    }`
                  }
                >
                  <PlusIcon className="h-5 w-5" />
                  <span className="hidden sm:inline" aria-hidden="true">Upload</span>
                </NavLink>
                <NavLink
                  to="/profile"
                  aria-label={`Profile: ${me.data.displayName}`}
                  className={({ isActive }) =>
                    `rounded-full ${ui.focus} ${isActive ? 'ring-[1.5px] ring-ink ring-offset-2' : ''}`
                  }
                >
                  <Avatar name={me.data.displayName} />
                </NavLink>
              </div>
            </>
          )}
        </div>
      </header>

      {!online && (
        <div
          role="alert"
          className="flex items-center justify-center gap-2 border-b-[1.5px] border-ink bg-pink px-4 py-2 text-sm font-medium text-pink-ink"
        >
          <WifiOffIcon className="h-4 w-4" />
          You're offline. Changes won't save until you reconnect.
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {me.isPending ? (
          <div className={`h-48 ${ui.skeleton}`} aria-busy="true" aria-label="Loading" />
        ) : me.isError ? (
          <LoadError onRetry={() => me.refetch()} />
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
}

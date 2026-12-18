import { Navigate, NavLink, Outlet } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { getMe } from '../api/me';
import { UnauthorizedError } from '../api/errors';
import LoadError from './LoadError';
import { useOnline } from '../hooks';

const links = [
  { to: '/', label: 'Library', end: true },
  { to: '/crunch', label: 'Exam Crunch' },
  { to: '/revise', label: 'Revise' },
  { to: '/mine', label: 'My files' },
  { to: '/upload', label: 'Upload' },
  { to: '/profile', label: 'Profile' },
];

export default function Layout() {
  const me = useQuery({ queryKey: ['me'], queryFn: getMe });
  const online = useOnline();

  // Not signed in: go to the sign-in page.
  if (me.error instanceof UnauthorizedError) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <span className="text-lg font-semibold">CampusShare</span>
          {me.isSuccess && (
            <nav aria-label="Main" className="flex flex-wrap gap-1">
              {links.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    `rounded-md px-3 py-2 text-sm ${
                      isActive ? 'bg-blue-700 text-white' : 'text-gray-700 hover:bg-gray-100'
                    }`
                  }
                >
                  {l.label}
                </NavLink>
              ))}
            </nav>
          )}
        </div>
      </header>
      {!online && (
        <div role="alert" className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-sm text-amber-900">
          You're offline. Changes won't save until you reconnect.
        </div>
      )}
      <main className="mx-auto max-w-5xl px-4 py-6">
        {me.isPending ? (
          <div className="h-40 rounded-lg bg-gray-200 motion-safe:animate-pulse" aria-busy="true" aria-label="Loading" />
        ) : me.isError ? (
          <LoadError onRetry={() => me.refetch()} />
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
}

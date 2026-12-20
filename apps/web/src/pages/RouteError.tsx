import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import Logo from '../components/Logo';
import { AlertIcon } from '../components/icons';
import { ui } from '../ui';

// Shown when a screen crashes, instead of a blank white page.
export default function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-5 py-12">
      <div className="flex items-center gap-2.5">
        <Logo />
        <span className="text-lg font-extrabold tracking-tight">CampusShare</span>
      </div>
      <div role="alert" className={`mt-8 w-full max-w-md p-8 text-center ${ui.card}`}>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-[1.5px] border-pink-ink bg-pink text-pink-ink">
          <AlertIcon className="h-7 w-7" />
        </span>
        <h1 className="mt-5 text-[30px] leading-tight font-extrabold tracking-tight">
          {notFound ? 'Not found' : 'Something went wrong'}
        </h1>
        <p className="mt-2 text-muted">
          {notFound ? "This page doesn't exist." : 'This screen hit an unexpected problem. Reloading usually fixes it.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {!notFound && (
            <button type="button" onClick={() => window.location.reload()} className={ui.primary}>
              Reload
            </button>
          )}
          <Link to="/library" className={ui.outline}>Go to the Library</Link>
        </div>
      </div>
    </main>
  );
}

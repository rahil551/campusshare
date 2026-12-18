import { isRouteErrorResponse, Link, useRouteError } from 'react-router';

// Shown when a screen crashes, instead of a blank white page.
export default function RouteError() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 text-gray-900">
      <div role="alert" className="w-full max-w-md rounded-lg border border-gray-200 bg-white p-8">
        <p className="text-lg font-semibold">CampusShare</p>
        <h1 className="mt-4 text-2xl font-semibold">{notFound ? 'Not found' : 'Something went wrong'}</h1>
        <p className="mt-2 text-gray-600">
          {notFound
            ? "This page doesn't exist."
            : 'This screen hit an unexpected problem. Reloading usually fixes it.'}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {!notFound && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Reload
            </button>
          )}
          <Link
            to="/"
            className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-100"
          >
            Go to the Library
          </Link>
        </div>
      </div>
    </main>
  );
}

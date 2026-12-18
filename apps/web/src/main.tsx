import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { router } from './router';
import { UnauthorizedError } from './api/errors';
import Toaster from './components/Toaster';
import './index.css';

const queryClient = new QueryClient({
  // A session can end (logout elsewhere, 30 days, stolen token): then any request
  // returns 401. Catch it once here for every query, forget everything, go to /login.
  queryCache: new QueryCache({
    onError: (error) => {
      if (error instanceof UnauthorizedError && window.location.pathname !== '/login') {
        queryClient.clear();
        window.location.assign('/login');
      }
    },
  }),
  defaultOptions: {
    queries: {
      // Retry network hiccups twice, but never retry "not signed in".
      retry: (failureCount, error) => !(error instanceof UnauthorizedError) && failureCount < 2,
    },
  },
});

// Who is signed in: ask the BFF at most every 5 minutes; a 401 won't fix itself by retrying.
queryClient.setQueryDefaults(['me'], { staleTime: 5 * 60 * 1000, retry: false });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <Toaster>
        <RouterProvider router={router} />
      </Toaster>
    </QueryClientProvider>
  </StrictMode>,
);

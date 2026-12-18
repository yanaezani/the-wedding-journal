import type { ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router';
import { AuthContext, type AuthState } from '@/contexts/authContext';

const signedOut: AuthState = { session: null, user: null, isLoading: false };

interface RenderOptions {
  auth?: Partial<AuthState>;
  initialPath?: string;
  routes?: RouteObject[];
}

/** Renders UI with a fresh QueryClient, a fake auth state and an in-memory router. */
export function renderWithProviders(ui: ReactElement | null, options: RenderOptions = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const routes = options.routes ?? [{ path: '*', element: ui }];
  const router = createMemoryRouter(routes, { initialEntries: [options.initialPath ?? '/'] });

  const result = render(
    <QueryClientProvider client={queryClient}>
      <AuthContext value={{ ...signedOut, ...options.auth }}>
        <RouterProvider router={router} />
      </AuthContext>
    </QueryClientProvider>,
  );
  return { ...result, router, queryClient };
}

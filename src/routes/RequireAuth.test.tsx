import type { User } from '@supabase/supabase-js';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RequireAuth } from '@/routes/RequireAuth';
import { renderWithProviders } from '@/test/renderWithProviders';

const routes = [
  { element: <RequireAuth />, children: [{ path: '/app/settings', element: <p>Private settings</p> }] },
  { path: '/login', element: <p>Login page</p> },
];

describe('RequireAuth', () => {
  it('redirects signed-out visitors to login and remembers where they were going', async () => {
    const { router } = renderWithProviders(null, { routes, initialPath: '/app/settings' });

    expect(await screen.findByText('Login page')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?next=%2Fapp%2Fsettings');
    expect(screen.queryByText('Private settings')).not.toBeInTheDocument();
  });

  it('renders private content for signed-in users', async () => {
    renderWithProviders(null, {
      routes,
      initialPath: '/app/settings',
      auth: { user: { id: 'user-1' } as User },
    });

    expect(await screen.findByText('Private settings')).toBeInTheDocument();
  });

  it('shows a loading state while the session is restored', () => {
    renderWithProviders(null, { routes, initialPath: '/app/settings', auth: { isLoading: true } });
    expect(screen.getByText('Opening your journal…')).toBeInTheDocument();
  });
});

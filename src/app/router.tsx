import { createBrowserRouter, type RouteObject } from 'react-router';
import { AppShell } from '@/components/layout/AppShell';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { BudgetPage } from '@/pages/dashboard/BudgetPage';
import { GuestsPage } from '@/pages/dashboard/GuestsPage';
import { OverviewPage } from '@/pages/dashboard/OverviewPage';
import { SettingsPage } from '@/pages/dashboard/SettingsPage';
import { TimelinePage } from '@/pages/dashboard/TimelinePage';
import { OnboardingPage } from '@/pages/onboarding/OnboardingPage';
import { JoinWeddingPage } from '@/pages/public/JoinWeddingPage';
import { LandingPage } from '@/pages/public/LandingPage';
import { NotFoundPage } from '@/pages/public/NotFoundPage';
import { RedirectIfAuthenticated } from '@/routes/RedirectIfAuthenticated';
import { RequireAuth } from '@/routes/RequireAuth';
import { RequireWedding } from '@/routes/RequireWedding';

/**
 * Public and private routes are kept in separate branches.
 * Public: landing, auth pages, partner invitation (/join), and later the guest portal (/invite).
 * Private: everything under /app, which requires a session AND a wedding membership.
 */
export const routes: RouteObject[] = [
  { path: '/', element: <LandingPage /> },
  { path: '/join/:token', element: <JoinWeddingPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  {
    element: <RedirectIfAuthenticated />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      { path: '/onboarding', element: <OnboardingPage /> },
      {
        element: <RequireWedding />,
        children: [
          {
            path: '/app',
            element: <AppShell />,
            children: [
              { index: true, element: <OverviewPage /> },
              { path: 'timeline', element: <TimelinePage /> },
              { path: 'budget', element: <BudgetPage /> },
              { path: 'guests', element: <GuestsPage /> },
              { path: 'settings', element: <SettingsPage /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}

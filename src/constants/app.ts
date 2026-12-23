export const APP_NAME = 'The Wedding Journal';
export const APP_TAGLINE = 'A little space for our forever.';

export const DEFAULT_CURRENCY = 'MYR';
export const DEFAULT_LOCALE = 'ms-MY';
export const DEFAULT_TIMEZONE = 'Asia/Kuala_Lumpur';

export const PASSWORD_MIN_LENGTH = 8;
export const INVITATION_TOKEN_MIN_LENGTH = 20;
export const INVITATION_TOKEN_MAX_LENGTH = 100;

export const ROUTES = {
  home: '/',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  onboarding: '/onboarding',
  join: (token: string) => `/join/${encodeURIComponent(token)}`,
  app: '/app',
  settings: '/app/settings',
  timeline: '/app/timeline',
  budget: '/app/budget',
  guests: '/app/guests',
} as const;

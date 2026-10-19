export const AUTH_CONSTANTS = {
  EXCLUDED_ENDPOINTS: ['/auth/login', '/auth/refresh'],

  LOGIN_ROUTE: '/auth/login',

  HOME_ROUTE: '/home',

  ACCESS_DENIED_ROUTE: '/403',
} as const;

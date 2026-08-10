export const AUTH_CONSTANTS = {

  EXCLUDED_ENDPOINTS: [

    '/auth/login',

    '/auth/refresh'

  ],

  LOGIN_ROUTE: '/login',

  HOME_ROUTE: '/dashboard',

  ACCESS_DENIED_ROUTE: '/403'


} as const;
import { environment } from '../../../environments/environment';

export const API_CONFIG = {
  BASE_URL: environment.apiUrl,

  AUTH: {
    LOGIN: '/auth/login',
    REFRESH: '/auth/refresh',
    PROFILE: '/auth/perfil',
  },

  USERS: '/usuarios',

  ROLES: '/roles',

  PERMISSIONS: '/permisos',

  MENUS: '/menus',

  CATEGORIA_PRODUCTOS: '/categoria-producto',
} as const;

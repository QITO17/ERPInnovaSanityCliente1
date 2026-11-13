import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { JwtService } from '../auth/jwt.service';
import { SessionService } from '../auth/session.service';
import { AUTH_CONSTANTS } from '../constants/auth.constants';

export const AuthGuard: CanActivateFn = () => {
  const jwtService = inject(JwtService);
  const router = inject(Router);
  const auth = inject(AuthService);
  const session = inject(SessionService);

  if (!jwtService.hasValidToken()) {
    // No reutilizar en cada recarga un access token vencido o malformado.
    // El refresh token se reemplazará al iniciar sesión nuevamente.
    jwtService.clearInvalidSession();
    session.clear();
    return router.createUrlTree([AUTH_CONSTANTS.LOGIN_ROUTE]);
  }

  if (session.isAuthenticated()) return true;

  // Tras una recarga sólo persiste el token. Recuperar el perfil antes de
  // montar Home y el sidebar evita mostrar accesos con permisos vacíos.
  return auth.getProfile().pipe(
    map(() => true),
    catchError(() => {
      session.clear();
      return of(router.createUrlTree([AUTH_CONSTANTS.LOGIN_ROUTE]));
    }),
  );
};

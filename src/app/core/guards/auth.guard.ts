import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { RefreshTokenService } from '../auth/refresh-token.service';
import { TokenStorageService } from '../auth/token-storage.service';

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
    if (inject(TokenStorageService).getRefreshToken()) {
      return inject(RefreshTokenService)
        .refresh()
        .pipe(
          switchMap(() => auth.getProfile()),
          map(() => true),
          catchError((error) => {
            if (error.status === 401 || error.status === 403) {
              jwtService.clearInvalidSession();
              session.clear();
              return of(router.createUrlTree([AUTH_CONSTANTS.LOGIN_ROUTE]));
            }
            return of(false);
          }),
        );
    }
    // Sin token renovable, solicitar nuevamente el inicio de sesión.
    jwtService.clearInvalidSession();
    session.clear();
    return router.createUrlTree([AUTH_CONSTANTS.LOGIN_ROUTE]);
  }

  if (session.isAuthenticated()) return true;

  // Tras una recarga sólo persiste el token. Recuperar el perfil antes de
  // montar Home y el sidebar evita mostrar accesos con permisos vacíos.
  return auth.getProfile().pipe(
    map(() => true),
    catchError((error) => {
      if (error.status === 401 || error.status === 403) {
        jwtService.clearInvalidSession();
        session.clear();
        return of(router.createUrlTree([AUTH_CONSTANTS.LOGIN_ROUTE]));
      }
      return of(false);
    }),
  );
};

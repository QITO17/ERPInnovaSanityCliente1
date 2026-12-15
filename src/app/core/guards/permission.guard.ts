import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';

import { SessionService } from '../auth/session.service';
import { AuthService } from '../auth/auth.service';
import { catchError, map, of } from 'rxjs';
import { AUTH_CONSTANTS } from '../constants/auth.constants';

export const PermissionGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const session = inject(SessionService);

  const router = inject(Router);
  const auth = inject(AuthService);

  const permission = route.data['permission'] as string | undefined;
  const anyPermissions = route.data['anyPermissions'] as string[] | undefined;
  const allPermissions = route.data['allPermissions'] as string[] | undefined;

  const isAuthorized = () =>
    permission
      ? session.hasPermission(permission)
      : anyPermissions?.length
        ? session.hasAnyPermission(anyPermissions)
        : allPermissions?.length
          ? session.hasAllPermissions(allPermissions)
          : false;

  if (isAuthorized()) {
    return true;
  }

  if (!session.isAuthenticated()) {
    return auth.getProfile().pipe(
      map(() =>
        isAuthorized()
          ? true
          : router.createUrlTree([AUTH_CONSTANTS.ACCESS_DENIED_ROUTE]),
      ),
      catchError(() => of(router.createUrlTree(['/auth/login']))),
    );
  }

  return router.createUrlTree([AUTH_CONSTANTS.ACCESS_DENIED_ROUTE]);
};

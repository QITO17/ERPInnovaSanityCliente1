import { inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router
} from '@angular/router';

import { SessionService } from '../auth/session.service';
import { AuthService } from '../auth/auth.service';
import { catchError, map, of } from 'rxjs';

export const PermissionGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot
) => {

  const session = inject(SessionService);

  const router = inject(Router);
  const auth = inject(AuthService);

  const permission = route.data['permission'];

  if (!permission) {
    return true;
  }

  if (session.hasPermission(permission)) {
    return true;
  }

  if (!session.isAuthenticated()) {
    return auth.getProfile().pipe(
      map(() => session.hasPermission(permission)
        ? true
        : router.createUrlTree(['/home'])),
      catchError(() => of(router.createUrlTree(['/auth/login'])))
    );
  }

  return router.createUrlTree(['/home']);

};

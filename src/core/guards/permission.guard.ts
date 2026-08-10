import { inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router
} from '@angular/router';

import { SessionService } from '../auth/session.service';
import { AUTH_CONSTANTS } from '../constants/auth.constants';

export const PermissionGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot
) => {

  console.log('PermissionGuard: route.data', route.data);
  const session = inject(SessionService);

  const router = inject(Router);

  const permission = route.data['permission'];

  if (!permission) {
    return true;
  }

  if (session.hasPermission(permission)) {
    return true;
  }

  return router.createUrlTree([
    AUTH_CONSTANTS.ACCESS_DENIED_ROUTE
  ]);

};
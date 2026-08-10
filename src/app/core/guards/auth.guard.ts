import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { JwtService } from '../auth/jwt.service';
import { AUTH_CONSTANTS } from '../constants/auth.constants';

export const AuthGuard: CanActivateFn = () => {

  const jwtService = inject(JwtService);
  const router = inject(Router);

  if (jwtService.hasValidToken()) {
    return true;
  }

  return router.createUrlTree([
    AUTH_CONSTANTS.LOGIN_ROUTE,
  ]);

};
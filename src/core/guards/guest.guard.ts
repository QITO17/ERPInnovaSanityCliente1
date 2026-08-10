import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { JwtService } from '../auth/jwt.service';
import { AUTH_CONSTANTS } from '../constants/auth.constants';

export const GuestGuard: CanActivateFn = () => {

  console.log('GuestGuard: Checking if user is a guest');
  const jwtService = inject(JwtService);
  const router = inject(Router);

  if (jwtService.hasValidToken()) {

    console.log('GuestGuard: User is authenticated, redirecting to home');
    return router.createUrlTree([
      AUTH_CONSTANTS.HOME_ROUTE,
    ]);

  }

  return true;

};
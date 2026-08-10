import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { JwtService } from '../auth/jwt.service';
import { AUTH_CONSTANTS } from '../constants/auth.constants';

// export const AuthGuard: CanActivateFn = () => {

//   const jwtService = inject(JwtService);
//   const router = inject(Router);

//   if (jwtService.hasValidToken()) {
//     return true;
//   }

//   return router.createUrlTree([
//     AUTH_CONSTANTS.LOGIN_ROUTE,
//   ]);

// };

export const AuthGuard: CanActivateFn = () => {

  console.log('====================');
  console.log('ENTRÓ AL AUTH GUARD');

  const jwtService = inject(JwtService);
  const router = inject(Router);

  console.log('Token:', jwtService.getPayload());
  console.log('Token válido:', jwtService.hasValidToken());

  if (jwtService.hasValidToken()) {
    console.log('✔ Acceso permitido');
    return true;
  }

  console.log('❌ Redirigiendo al login');

  return router.createUrlTree([
    AUTH_CONSTANTS.LOGIN_ROUTE,
  ]);
};
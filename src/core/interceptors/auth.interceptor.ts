import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { TokenStorageService } from '../auth/token-storage.service';
import { AUTH_CONSTANTS } from '../constants/auth.constants';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const tokenStorage = inject(TokenStorageService);

  const token = tokenStorage.getToken();

  if (!token) {
    return next(req);
  }

  const excluded = AUTH_CONSTANTS.EXCLUDED_ENDPOINTS.some(endpoint =>
    req.url.includes(endpoint)
  );

  if (excluded) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    })
  );

};
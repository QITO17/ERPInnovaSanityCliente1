import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';

import { RefreshTokenService } from '../auth/refresh-token.service';
import { TokenStorageService } from '../auth/token-storage.service';
import { SessionService } from '../auth/session.service';
import { AUTH_CONSTANTS } from '../constants/auth.constants';
import { Router } from '@angular/router';

export const refreshInterceptor: HttpInterceptorFn = (req, next) => {
  const refreshTokenService = inject(RefreshTokenService);
  const tokenStorage = inject(TokenStorageService);
  const sessionService = inject(SessionService);
  const router = inject(Router);

  const excluded = AUTH_CONSTANTS.EXCLUDED_ENDPOINTS.some((endpoint) => req.url.includes(endpoint));

  if (excluded) {
    return next(req);
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401) {
        return throwError(() => error);
      }

      if (!tokenStorage.getRefreshToken()) {
        tokenStorage.clear();
        sessionService.clear();
        void router.navigate([AUTH_CONSTANTS.LOGIN_ROUTE]);
        return throwError(() => error);
      }

      return refreshTokenService.refresh().pipe(
        catchError((refreshError) => {
          if (refreshError.status === 401 || refreshError.status === 403) {
            tokenStorage.clear();
            sessionService.clear();
            if (router.url !== AUTH_CONSTANTS.LOGIN_ROUTE)
              void router.navigate([AUTH_CONSTANTS.LOGIN_ROUTE]);
          }
          return throwError(() => refreshError);
        }),
        // Un error de negocio del reintento no equivale a una sesión inválida.
        switchMap((token) => next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }))),
      );
    }),
  );
};

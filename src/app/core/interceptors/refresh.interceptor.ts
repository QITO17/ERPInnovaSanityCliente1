import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';

import { RefreshTokenService } from '../auth/refresh-token.service';
import { TokenStorageService } from '../auth/token-storage.service';
import { SessionService } from '../auth/session.service';
import { AUTH_CONSTANTS } from '../constants/auth.constants';

export const refreshInterceptor: HttpInterceptorFn = (req, next) => {
  const refreshTokenService = inject(RefreshTokenService);
  const tokenStorage = inject(TokenStorageService);
  const sessionService = inject(SessionService);

  const excluded = AUTH_CONSTANTS.EXCLUDED_ENDPOINTS.some((endpoint) => req.url.includes(endpoint));

  if (excluded) {
    return next(req);
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401) {
        return throwError(() => error);
      }

      return refreshTokenService.refresh().pipe(
        switchMap(() => {
          const token = tokenStorage.getToken();

          if (!token) {
            sessionService.clear();
            return throwError(() => error);
          }

          return next(
            req.clone({
              setHeaders: {
                Authorization: `Bearer ${token}`,
              },
            }),
          );
        }),

        catchError((refreshError) => {
          tokenStorage.clear();
          sessionService.clear();

          return throwError(() => refreshError);
        }),
      );
    }),
  );
};

import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import Swal from 'sweetalert2';

export const SKIP_GLOBAL_ERROR_ALERT = new HttpContextToken<boolean>(() => false);

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (req.context.get(SKIP_GLOBAL_ERROR_ALERT)) {
        return throwError(() => error);
      }

      const body = error.error as { message?: string } | null;
      const message = body?.message ?? 'Ha ocurrido un error inesperado.';

      if (error.status === 403) {
        void Swal.fire({
          icon: 'warning',
          title: 'Acceso denegado',
          text: message,
          confirmButtonText: 'Aceptar',
        }).then(() => {
          if (router.url !== '/home') {
            void router.navigateByUrl('/home');
          }
        });
      } else {
        void Swal.fire({
          icon: 'error',
          title: 'Error',
          text: message,
          confirmButtonText: 'Aceptar',
        });
      }

      return throwError(() => error);
    }),
  );
};

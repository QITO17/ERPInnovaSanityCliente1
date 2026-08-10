import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import Swal from 'sweetalert2';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {

  const router = inject(Router);

  return next(req).pipe(

    catchError((error: HttpErrorResponse) => {

      const message =
        error.error?.message ||
        'Ha ocurrido un error inesperado.';

    
      if (error.status === 403) {

        Swal.fire({
          icon: 'warning',
          title: 'Acceso denegado',
          text: message,
          confirmButtonText: 'Aceptar'
        }).then(() => {

          if (router.url !== '/home') {
            console.clear();
            router.navigateByUrl('/home');
          }

        });

      } else {

      
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: message,
          confirmButtonText: 'Aceptar'
        });

      }

      return throwError(() => error);

    })

  );
};
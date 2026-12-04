import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, throwError } from 'rxjs';

/** Para pantallas que explican ellas mismas un 404 (por ejemplo, una función aún sin API). */
export const HANDLES_NOT_FOUND = new HttpContextToken<boolean>(() => false);

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const snackBar = inject(MatSnackBar);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const handledByCaller = error.status === 404 && req.context.get(HANDLES_NOT_FOUND);

      if (error.status !== 409 && !handledByCaller) {
        const message =
          typeof error.error === 'string' && error.error
            ? error.error
            : (error.error?.title ?? 'No se pudo completar la solicitud.');

        snackBar.open(message, 'Cerrar', { duration: 5000 });
      }

      return throwError(() => error);
    }),
  );
};

import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';

/** Agrega el token a las llamadas al gateway y, si el gateway responde 401, cierra la sesion. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  const alGateway = req.url.startsWith(environment.apiUrl);
  const peticion = token && alGateway ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(peticion).pipe(catchError((e: HttpErrorResponse) => {
    if (e.status === 401 && token && !req.url.endsWith('/auth/login')) auth.expirada();
    return throwError(() => e);
  }));
};

import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { tap } from 'rxjs';
import { SILENCIOSO } from './contexto';

export const headersInterceptor: HttpInterceptorFn = (req, next) => {
  const requestId = crypto.randomUUID();

  const peticion = req.clone({
    setHeaders: {
      'Content-Type': 'application/json',
      'X-Request-Id': requestId,
      'X-Client': 'ms-frontend'
    }
  });

  return next(peticion).pipe(
    tap(evento => {
      if (evento instanceof HttpResponse && !req.context.get(SILENCIOSO)) {
        console.log(
          `[${requestId}] ${req.method} ${req.url} -> ${evento.status}`,
          `X-Gateway: ${evento.headers.get('X-Gateway')}`
        );
      }
    })
  );
};

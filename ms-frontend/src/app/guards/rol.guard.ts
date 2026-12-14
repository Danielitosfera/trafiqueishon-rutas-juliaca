import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, Rol } from '../services/auth.service';

/** Deja pasar solo si hay sesion con alguno de los roles; si no, manda a /ingresar. (La proteccion real esta en el gateway.) */
export const exigirRol = (...roles: Rol[]): CanActivateFn => () => {
  const auth = inject(AuthService);
  const r = auth.rol();
  return r && roles.includes(r) ? true : inject(Router).createUrlTree(['/ingresar']);
};

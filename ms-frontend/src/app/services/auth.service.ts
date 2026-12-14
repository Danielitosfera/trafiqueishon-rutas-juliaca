import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { silencioso } from '../interceptors/contexto';
import { environment } from '../../environments/environment';

export type Rol = 'ADMIN' | 'CHOFER';
export interface Sesion { token: string; rol: Rol; nombre: string; }

const CLAVE = 'trafiqueishon.sesion';

/** Sesion de administrador o chofer. El pasajero NO inicia sesion: usa un alias anonimo (ver PasajeroService). */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  readonly sesion = signal<Sesion | null>(this.leer());
  readonly rol = computed(() => this.sesion()?.rol ?? null);
  readonly esAdmin = computed(() => this.rol() === 'ADMIN');
  readonly esChofer = computed(() => this.rol() === 'CHOFER');
  readonly token = computed(() => this.sesion()?.token ?? null);

  loginAdmin(usuario: string, clave: string): Observable<Sesion> {
    return this.http.post<Sesion>(`${environment.apiUrl}/auth/login`, { usuario, clave }, { context: silencioso() }).pipe(tap(s => this.guardar(s)));
  }

  loginChofer(codigo: string): Observable<Sesion> {
    return this.http.post<Sesion>(`${environment.apiUrl}/auth/login`, { codigo }, { context: silencioso() }).pipe(tap(s => this.guardar(s)));
  }

  salir(): void {
    this.sesion.set(null);
    localStorage.removeItem(CLAVE);
    this.router.navigateByUrl('/mapa');
  }

  /** El gateway dijo 401: la sesion vencio o fue revocada. */
  expirada(): void {
    if (!this.sesion()) return;
    this.sesion.set(null);
    localStorage.removeItem(CLAVE);
    this.router.navigateByUrl('/ingresar');
  }

  private guardar(s: Sesion): void {
    this.sesion.set(s);
    localStorage.setItem(CLAVE, JSON.stringify(s));
  }

  private leer(): Sesion | null {
    try {
      const s = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Sesion | null;
      if (!s?.token) return null;
      const exp = JSON.parse(atob(s.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp as number;
      return exp * 1000 > Date.now() ? s : null;
    } catch { return null; }
  }
}

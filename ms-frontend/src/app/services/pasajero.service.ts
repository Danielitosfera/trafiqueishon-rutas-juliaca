import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { catchError, map, Observable, of, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';
import { silencioso } from '../interceptors/contexto';

const ID = 'trafiqueishon.pasajero', HIST = 'trafiqueishon.historial';

/**
 * Pasajero anonimo. El alias se crea solo cuando el pasajero hace algo util (elegir una linea), no al abrir la pagina:
 * asi un robot que solo carga la pagina no llena la base, y el gateway limita ademas las altas por IP.
 * Mientras el pasajero no active "Ayudar a mejorar", no se guarda ningun viaje.
 */
@Injectable({ providedIn: 'root' })
export class PasajeroService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/pasajero`;
  readonly alias = signal<string | null>(localStorage.getItem('trafiqueishon.alias'));
  readonly ayudar = signal(localStorage.getItem(HIST) === '1');

  /** Devuelve el id del pasajero, creandolo la primera vez. Si falla (limite, sin red) devuelve null y la app sigue igual. */
  private asegurar(): Observable<string | null> {
    const id = localStorage.getItem(ID);
    if (id) return of(id);
    const alias = 'pasajero-' + Math.random().toString(36).slice(2, 8);
    return this.http.post<{ id: string; alias: string }>(this.url, { alias, proveedor: 'anonimo' }, { context: silencioso() }).pipe(
      map(p => { localStorage.setItem(ID, p.id); localStorage.setItem('trafiqueishon.alias', p.alias); this.alias.set(p.alias); return p.id; }),
      catchError(() => of(null)));
  }

  /** Registra que el pasajero consulto una linea/paradero. Solo si activo "Ayudar a mejorar". */
  registrarConsulta(rutaId: number, paraderoId: number): void {
    if (!this.ayudar()) return;
    this.asegurar().pipe(switchMap(id => id ? this.http.post(`${this.url}/${id}/viajes`, { rutaId, paraderoId }, { context: silencioso() }) : of(null)),
      catchError(() => of(null))).subscribe();
  }

  alternarAyuda(): void {
    const nuevo = !this.ayudar();
    this.ayudar.set(nuevo);
    localStorage.setItem(HIST, nuevo ? '1' : '0');
    this.asegurar().pipe(switchMap(id => id ? this.http.put(`${this.url}/${id}/historial`, { guardar: nuevo }, { context: silencioso() }) : of(null)),
      catchError(() => of(null))).subscribe();
  }

  /** Borra todo lo del pasajero: su registro en el servidor y lo guardado en este navegador. */
  borrarMisDatos(): void {
    const id = localStorage.getItem(ID);
    ['trafiqueishon.pasajero', 'trafiqueishon.alias', HIST].forEach(k => localStorage.removeItem(k));
    this.alias.set(null);
    this.ayudar.set(false);
    if (id) this.http.delete(`${this.url}/${id}`, { context: silencioso() }).pipe(catchError(() => of(null))).subscribe();
  }
}

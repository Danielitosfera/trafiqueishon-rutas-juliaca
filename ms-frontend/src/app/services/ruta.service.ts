import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Ruta } from '../models/ruta';

@Injectable({ providedIn: 'root' })
export class RutaService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/categoria`;

  listar(): Observable<Ruta[]> {
    return this.http.get<Ruta[]>(this.url);
  }

  buscar(id: number): Observable<Ruta> {
    return this.http.get<Ruta>(`${this.url}/${id}`);
  }

  guardar(item: Ruta): Observable<Ruta> {
    return this.http.post<Ruta>(this.url, item);
  }

  actualizar(id: number, item: Ruta): Observable<Ruta> {
    return this.http.put<Ruta>(`${this.url}/${id}`, item);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}

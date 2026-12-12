import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Empresa } from '../models/empresa';

@Injectable({ providedIn: 'root' })
export class EmpresaService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/empresa`;

  listar(): Observable<Empresa[]> {
    return this.http.get<Empresa[]>(this.url);
  }

  buscar(id: number): Observable<Empresa> {
    return this.http.get<Empresa>(`${this.url}/${id}`);
  }

  guardar(item: Empresa): Observable<Empresa> {
    return this.http.post<Empresa>(this.url, item);
  }

  actualizar(id: number, item: Empresa): Observable<Empresa> {
    return this.http.put<Empresa>(`${this.url}/${id}`, item);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}

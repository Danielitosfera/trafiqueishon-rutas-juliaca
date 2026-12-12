import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Micro } from '../models/micro';

@Injectable({ providedIn: 'root' })
export class MicroService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/producto`;

  listar(): Observable<Micro[]> {
    return this.http.get<Micro[]>(this.url);
  }

  buscar(id: number): Observable<Micro> {
    return this.http.get<Micro>(`${this.url}/${id}`);
  }

  guardar(item: Micro): Observable<Micro> {
    return this.http.post<Micro>(this.url, item);
  }

  actualizar(id: number, item: Micro): Observable<Micro> {
    return this.http.put<Micro>(`${this.url}/${id}`, item);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}

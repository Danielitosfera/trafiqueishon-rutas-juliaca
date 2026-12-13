import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Ruta } from '../models/ruta';
import { Apariencia } from '../vehiculo/vehiculo';
import { silencioso } from '../interceptors/contexto';

export type Sentido = 'IDA' | 'VUELTA';

export interface Trazado {
  sentido: Sentido;
  puntos: [number, number][]; // [lat, lon]
}

export interface RutaCercana {
  ruta: Ruta;
  distanciaM: number;
  trazados: Trazado[];
}

export interface Paradero {
  id: number;
  nombre: string;
  lat: number;
  lon: number;
  distanciaM?: number;
}

export interface ParadaDeRuta {
  orden: number;
  sentido: Sentido;
  paradero: Paradero;
}

export interface MicroEnVivo {
  placa: string;
  rutaId: number;
  sentido: Sentido;
  lat: number;
  lon: number;
  velocidadKmh: number;
  distanciaM?: number | null;   // al punto consultado
  senalHaceSeg: number;
}

export interface Llegada {
  placa: string;
  distanciaM: number;
  llegaEnSeg: number;
  velocidadKmh: number;
  senalHaceSeg: number;
}

export interface Eta {
  rutaId: number;
  sentido: Sentido;
  mensaje: string;
  llegadas: Llegada[];
}

@Injectable({ providedIn: 'root' })
export class MapaService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  cercanas(lat: number, lon: number, n = 5): Observable<RutaCercana[]> {
    const params = new HttpParams().set('lat', lat).set('lon', lon).set('n', n);
    return this.http.get<RutaCercana[]>(`${this.api}/ruta/cercanas`, { params });
  }

  paraderosDeRuta(rutaId: number, sentido: Sentido): Observable<ParadaDeRuta[]> {
    const params = new HttpParams().set('sentido', sentido);
    return this.http.get<ParadaDeRuta[]>(`${this.api}/ruta/${rutaId}/paraderos`, { params });
  }

  paraderosCercanos(lat: number, lon: number, radio = 300): Observable<Paradero[]> {
    const params = new HttpParams().set('lat', lat).set('lon', lon).set('radio', radio);
    return this.http.get<Paradero[]>(`${this.api}/paradero/cercanos`, { params });
  }

  microsCerca(lat: number, lon: number, radio = 3000): Observable<MicroEnVivo[]> {
    const params = new HttpParams().set('lat', lat).set('lon', lon).set('radio', radio);
    return this.http.get<MicroEnVivo[]>(`${this.api}/seguimiento/micros/cercanas`, { params, context: silencioso() });
  }

  eta(rutaId: number, sentido: Sentido, lat: number, lon: number): Observable<Eta> {
    const params = new HttpParams().set('rutaId', rutaId).set('sentido', sentido).set('lat', lat).set('lon', lon);
    return this.http.get<Eta>(`${this.api}/seguimiento/eta`, { params, context: silencioso() });
  }

  /** Apariencia de las micros por placa; el servidor la cachea 30 s, asi que se puede pedir seguido. */
  apariencias(): Observable<Record<string, Apariencia>> {
    return this.http.get<Record<string, Apariencia>>(`${this.api}/micro/apariencias`, { context: silencioso() });
  }
}

import { HttpClient } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { silencioso } from '../../interceptors/contexto';
import { Micro } from '../../models/micro';
import { AuthService } from '../../services/auth.service';
import { MicroService } from '../../services/micro.service';
import { NotificacionService } from '../../services/notificacion.service';

/** Pantalla del chofer: elige su micro y sentido y comparte su posicion GPS cada pocos segundos. */
@Component({
  selector: 'app-chofer-page',
  imports: [FormsModule, RouterLink],
  templateUrl: './chofer-page.html',
  styleUrl: '../login/login-page.css'
})
export class ChoferPage implements OnInit, OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly micros = inject(MicroService);
  private readonly aviso = inject(NotificacionService);
  protected readonly auth = inject(AuthService);
  readonly lista = signal<Micro[]>([]);
  readonly transmitiendo = signal(false);
  readonly estado = signal('Elige tu micro para empezar.');
  readonly enviadas = signal(0);
  placa = '';
  sentido: 'IDA' | 'VUELTA' = 'IDA';
  private vigilancia: number | null = null;
  private ultimoEnvio = 0;
  private bloqueo: { release(): Promise<void> } | null = null;

  ngOnInit(): void {
    this.micros.listar().subscribe(l => this.lista.set(l.filter(m => m.estado === 'OPERATIVO' && m.rutaId)));
  }

  ngOnDestroy(): void { this.detener(); }

  iniciar(): void {
    const micro = this.lista().find(m => m.placa === this.placa);
    if (!micro?.rutaId) { this.aviso.error('Elige una micro con ruta asignada'); return; }
    if (!('geolocation' in navigator)) { this.estado.set('Este dispositivo no tiene GPS.'); return; }
    this.transmitiendo.set(true);
    this.estado.set('Buscando señal GPS…');
    (navigator as any).wakeLock?.request('screen').then((l: any) => (this.bloqueo = l)).catch(() => undefined);
    this.vigilancia = navigator.geolocation.watchPosition(
      pos => this.enviar(micro, pos),
      err => this.estado.set(err.code === 1 ? 'Permiso de ubicación denegado. Actívalo en el navegador (requiere HTTPS).' : 'No se pudo leer el GPS.'),
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 });
  }

  detener(): void {
    if (this.vigilancia !== null) navigator.geolocation.clearWatch(this.vigilancia);
    this.vigilancia = null;
    this.bloqueo?.release().catch(() => undefined);
    this.bloqueo = null;
    if (this.transmitiendo()) this.estado.set('Transmisión detenida.');
    this.transmitiendo.set(false);
  }

  private enviar(micro: Micro, pos: GeolocationPosition): void {
    const ahora = Date.now();
    if (ahora - this.ultimoEnvio < 4000) return;   // una posicion cada 4 s
    this.ultimoEnvio = ahora;
    const kmh = pos.coords.speed != null ? Math.min(120, Math.max(0, pos.coords.speed * 3.6)) : 0;
    this.http.post(`${environment.apiUrl}/seguimiento/posicion`, {
      placa: micro.placa, rutaId: micro.rutaId, sentido: this.sentido,
      lat: pos.coords.latitude, lon: pos.coords.longitude, velocidadKmh: Math.round(kmh)
    }, { context: silencioso() }).subscribe({
      next: () => { this.enviadas.update(n => n + 1); this.estado.set('Transmitiendo tu posición ✔'); },
      error: e => this.estado.set(e.status === 401 ? 'Tu código ya no es válido. Vuelve a ingresar.' : e.status === 429 ? 'Demasiados envíos, espera un momento.' : 'No se pudo enviar (¿sin internet?). Reintentando…')
    });
  }
}

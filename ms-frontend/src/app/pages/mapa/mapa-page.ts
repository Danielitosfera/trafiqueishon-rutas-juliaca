import { HttpClient } from '@angular/common/http';
import { DecimalPipe } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, inject, signal } from '@angular/core';
import * as L from 'leaflet';
import { forkJoin, of } from 'rxjs';
import { silencioso } from '../../interceptors/contexto';
import { Eta, MapaService, ParadaDeRuta, Paradero, RutaCercana, Sentido } from '../../services/mapa.service';
import { NotificacionService } from '../../services/notificacion.service';

type VerSentido = Sentido | 'AMBAS';

const CENTRO_JULIACA: L.LatLngTuple = [-15.4897, -70.1195]; // Terminal Terrestre

@Component({
  selector: 'app-mapa-page',
  imports: [DecimalPipe],
  templateUrl: './mapa-page.html',
  styleUrl: './mapa-page.css'
})
export class MapaPage implements AfterViewInit, OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly service = inject(MapaService);
  private readonly notificacion = inject(NotificacionService);

  readonly cercanas = signal<RutaCercana[]>([]);
  readonly seleccionada = signal<number | null>(null);
  readonly sentido = signal<VerSentido>('AMBAS');
  readonly paraderos = signal<ParadaDeRuta[]>([]);
  readonly buscando = signal(false);
  /** Para la ruta elegida: la parada mas cercana al pasajero y cuanto falta para cada micro, por sentido. */
  readonly etas = signal<{ sentido: Sentido; parada: string; metros: number; eta: Eta }[]>([]);
  readonly sinSenal = signal(false);

  private mapa!: L.Map;
  private readonly capaRutas = L.layerGroup();
  private readonly capaParadas = L.layerGroup();
  private readonly capaOrigen = L.layerGroup();
  private readonly capaMicros = L.layerGroup();
  private readonly microsEnMapa = new Map<string, L.Marker>();
  private temporizador?: ReturnType<typeof setInterval>;
  private paradasPorSentido: Partial<Record<Sentido, ParadaDeRuta[]>> = {};
  private origen: L.LatLngTuple = CENTRO_JULIACA;

  ngAfterViewInit(): void {
    this.mapa = L.map('mapa', { preferCanvas: true }).setView(CENTRO_JULIACA, 14);
    this.mapa.getContainer().style.background = '#eef0ea';
    this.mapa.attributionControl.addAttribution('Calles: datos de OpenStreetMap (ODbL)');
    this.cargarCalles();
    this.capaRutas.addTo(this.mapa);
    this.capaParadas.addTo(this.mapa);
    this.capaOrigen.addTo(this.mapa);
    this.capaMicros.addTo(this.mapa);
    this.mapa.on('click', (e: L.LeafletMouseEvent) => this.fijarOrigen([e.latlng.lat, e.latlng.lng]));
    this.fijarOrigen(CENTRO_JULIACA);
    this.temporizador = setInterval(() => this.actualizarVivo(), 3000);
  }

  /** Calles de Juliaca desde un archivo propio (una sola descarga, sin servidor de mosaicos de terceros). */
  private cargarCalles(): void {
    const ancho: Record<string, number> = { trunk: 4, primary: 4, secondary: 3.5, tertiary: 3 };
    this.http.get<GeoJSON.FeatureCollection>('mapas/juliaca-calles.geojson', { context: silencioso() }).subscribe({
      next: datos =>
        L.geoJSON(datos, {
          interactive: false,
          style: f => {
            const h = (f?.properties as { h?: string }).h ?? '';
            const mayor = h in ancho;
            return { color: mayor ? '#ffffff' : '#fbfbf8', weight: mayor ? ancho[h] : 1.6, opacity: 1 };
          }
        }).addTo(this.mapa).bringToBack(),
      error: () => this.notificacion.error('No se pudo cargar el mapa de calles')
    });
  }

  ngOnDestroy(): void {
    clearInterval(this.temporizador);
    this.mapa?.remove();
  }

  miUbicacion(): void {
    if (!navigator.geolocation) {
      this.notificacion.error('Tu navegador no permite obtener la ubicación');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      p => this.fijarOrigen([p.coords.latitude, p.coords.longitude], true),
      () => this.notificacion.error('No se pudo obtener tu ubicación; toca el mapa para elegir un punto')
    );
  }

  fijarOrigen(punto: L.LatLngTuple, centrar = false): void {
    this.origen = punto;
    this.seleccionada.set(null);
    this.sentido.set('AMBAS');
    this.paraderos.set([]);
    this.etas.set([]);
    this.paradasPorSentido = {};
    this.capaParadas.clearLayers();
    this.capaOrigen.clearLayers();
    L.circleMarker(punto, { radius: 9, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 })
      .bindTooltip('Tu punto').addTo(this.capaOrigen);
    L.circle(punto, { radius: 300, color: '#2563eb', weight: 1, fillOpacity: 0.05, interactive: false })
      .addTo(this.capaOrigen);
    if (centrar) this.mapa.setView(punto, 15);

    this.buscando.set(true);
    this.service.cercanas(punto[0], punto[1], 5).subscribe({
      next: data => {
        this.cercanas.set(data);
        this.buscando.set(false);
        this.dibujar(true);
        this.paraderosCercanos();
        this.actualizarVivo();
      },
      error: () => {
        this.cercanas.set([]);
        this.buscando.set(false);
        this.capaRutas.clearLayers();
      }
    });
  }

  elegir(rutaId: number | null): void {
    this.seleccionada.set(rutaId === this.seleccionada() ? null : rutaId);
    this.sentido.set('AMBAS');
    this.refrescar();
  }

  cambiarSentido(s: VerSentido): void {
    this.sentido.set(s);
    this.refrescar();
  }

  private refrescar(): void {
    this.dibujar(true);
    this.capaParadas.clearLayers();
    this.paraderos.set([]);
    this.etas.set([]);
    this.paradasPorSentido = {};
    const id = this.seleccionada();
    if (id === null) {
      this.paraderosCercanos();
      this.actualizarVivo();
      return;
    }
    forkJoin({
      IDA: this.service.paraderosDeRuta(id, 'IDA'),
      VUELTA: this.service.paraderosDeRuta(id, 'VUELTA')
    }).subscribe({
      next: ({ IDA, VUELTA }) => {
        this.paradasPorSentido = { IDA, VUELTA };
        const mostrada = this.sentido() === 'VUELTA' ? VUELTA : IDA;
        this.paraderos.set(mostrada);
        const color = this.cercanas().find(c => c.ruta.id === id)?.ruta.color ?? '#333';
        mostrada.forEach(p =>
          L.marker([p.paradero.lat, p.paradero.lon], {
            icon: L.divIcon({
              className: 'parada-num',
              html: `<span style="background:${color}">${p.orden}</span>`,
              iconSize: [22, 22]
            })
          }).bindTooltip(p.paradero.nombre).addTo(this.capaParadas)
        );
        this.actualizarVivo();
      }
    });
  }

  /** Cada 3 s: micros en vivo de las rutas visibles y, si hay una ruta elegida, el tiempo de llegada a su parada mas cercana. */
  private actualizarVivo(): void {
    if (!this.mapa) return;
    const elegida = this.seleccionada();
    const color = new Map(this.cercanas().map(c => [c.ruta.id!, c.ruta.color ?? '#333']));
    this.service.microsCerca(this.origen[0], this.origen[1], 3500).subscribe({
      next: micros => {
        this.sinSenal.set(false);
        const visibles = micros
          .filter(m => color.has(m.rutaId) && (elegida === null || m.rutaId === elegida))
          .filter(m => this.sentido() === 'AMBAS' || m.sentido === this.sentido());
        const vigentes = new Set(visibles.map(m => m.placa));
        for (const [placa, marcador] of this.microsEnMapa) {
          if (!vigentes.has(placa)) { this.capaMicros.removeLayer(marcador); this.microsEnMapa.delete(placa); }
        }
        visibles.forEach(m => {
          const texto = `${m.placa} · ${m.sentido} · ${Math.round(m.velocidadKmh)} km/h`;
          const existente = this.microsEnMapa.get(m.placa);
          if (existente) {
            existente.setLatLng([m.lat, m.lon]).setTooltipContent(texto);
            return;
          }
          const marcador = L.marker([m.lat, m.lon], {
            icon: L.divIcon({
              className: 'micro-vivo',
              html: `<span style="background:${color.get(m.rutaId)}">🚌</span>`,
              iconSize: [26, 26]
            })
          }).bindTooltip(texto).addTo(this.capaMicros);
          this.microsEnMapa.set(m.placa, marcador);
        });
      },
      error: () => this.sinSenal.set(true)
    });

    if (elegida === null) return;
    const sentidos: Sentido[] = this.sentido() === 'AMBAS' ? ['IDA', 'VUELTA'] : [this.sentido() as Sentido];
    const pedidos = sentidos.map(s => {
      const parada = this.masCercana(this.paradasPorSentido[s] ?? []);
      return parada
        ? this.service.eta(elegida, s, parada.paradero.lat, parada.paradero.lon)
        : of(null);
    });
    forkJoin(pedidos).subscribe({
      next: etas =>
        this.etas.set(
          etas.flatMap((eta, i) => {
            const parada = this.masCercana(this.paradasPorSentido[sentidos[i]] ?? []);
            return eta && parada
              ? [{ sentido: sentidos[i], parada: parada.paradero.nombre, metros: this.metros(parada.paradero), eta }]
              : [];
          })
        ),
      error: () => this.etas.set([])
    });
  }

  private masCercana(lista: ParadaDeRuta[]): ParadaDeRuta | undefined {
    return lista.reduce<ParadaDeRuta | undefined>(
      (mejor, p) => (!mejor || this.metros(p.paradero) < this.metros(mejor.paradero) ? p : mejor), undefined);
  }

  private metros(p: Paradero): number {
    return L.latLng(this.origen).distanceTo([p.lat, p.lon]);
  }

  private paraderosCercanos(): void {
    this.service.paraderosCercanos(this.origen[0], this.origen[1], 300).subscribe({
      next: (lista: Paradero[]) =>
        lista.forEach(p =>
          L.circleMarker([p.lat, p.lon], { radius: 6, color: '#111', weight: 2, fillColor: '#fff', fillOpacity: 1 })
            .bindTooltip(`${p.nombre} · ${Math.round(p.distanciaM ?? 0)} m`).addTo(this.capaParadas)
        )
    });
  }

  /** Dibuja las rutas visibles: si hay una elegida, solo esa; ida continua, vuelta punteada, con flechas de dirección. */
  private dibujar(ajustar: boolean): void {
    this.capaRutas.clearLayers();
    const elegida = this.seleccionada();
    const visibles = this.cercanas().filter(c => elegida === null || c.ruta.id === elegida);
    const bounds = L.latLngBounds([]);
    for (const c of visibles) {
      const color = c.ruta.color ?? '#333';
      for (const t of c.trazados) {
        if (this.sentido() !== 'AMBAS' && t.sentido !== this.sentido()) continue;
        const linea = L.polyline(t.puntos, {
          color,
          weight: elegida === null ? 4 : 6,
          opacity: 0.85,
          dashArray: t.sentido === 'VUELTA' ? '10 10' : undefined
        }).bindTooltip(`${c.ruta.codigo} · ${t.sentido}`).addTo(this.capaRutas);
        bounds.extend(linea.getBounds());
        this.flechas(t.puntos, color);
      }
    }
    if (ajustar && bounds.isValid()) this.mapa.fitBounds(bounds.pad(0.1));
  }

  private flechas(puntos: [number, number][], color: string): void {
    const paso = Math.max(1, Math.floor(puntos.length / 5));
    for (let i = paso; i < puntos.length - 1; i += paso) {
      const [a, b] = [puntos[i], puntos[i + 1]];
      const dLon = (b[1] - a[1]) * Math.cos((a[0] * Math.PI) / 180);
      const rumbo = (Math.atan2(dLon, b[0] - a[0]) * 180) / Math.PI; // grados desde el norte
      L.marker(a, {
        interactive: false,
        icon: L.divIcon({
          className: 'flecha',
          html: `<span style="color:${color};transform:rotate(${rumbo - 90}deg)">➤</span>`,
          iconSize: [16, 16]
        })
      }).addTo(this.capaRutas);
    }
  }
}

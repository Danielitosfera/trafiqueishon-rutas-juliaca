import { HttpClient } from '@angular/common/http';
import { DecimalPipe } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, inject, signal } from '@angular/core';
import * as L from 'leaflet';
import { forkJoin, of } from 'rxjs';
import { silencioso } from '../../interceptors/contexto';
import { Eta, MapaService, ParadaDeRuta, Paradero, RutaCercana, Sentido } from '../../services/mapa.service';
import { NotificacionService } from '../../services/notificacion.service';

type VerSentido = Sentido | 'AMBAS';

const FONDO = '#181825';

/** Aclara el color de una ruta para que se lea sobre el fondo oscuro (luminosidad minima 62 %). */
export function claro(hex: string | undefined): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex ?? '');
  if (!m) return '#cdd6f4';
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const l = (max + min) / 2;
  const sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  return `hsl(${Math.round(((h * 60) + 360) % 360)}, ${Math.round(Math.max(sat, 0.6) * 100)}%, ${Math.round(Math.max(l, 0.62) * 100)}%)`;
}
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

  readonly claro = claro;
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
  private capasCalles: { linea: L.GeoJSON; hueco: L.GeoJSON | null }[] = [];
  private readonly microsEnMapa = new Map<string, L.Marker>();
  private temporizador?: ReturnType<typeof setInterval>;
  private paradasPorSentido: Partial<Record<Sentido, ParadaDeRuta[]>> = {};
  private origen: L.LatLngTuple = CENTRO_JULIACA;

  ngAfterViewInit(): void {
    this.mapa = L.map('mapa', { preferCanvas: true }).setView(CENTRO_JULIACA, 14);
    this.mapa.getContainer().style.background = FONDO;
    this.mapa.attributionControl.setPrefix(false).addAttribution('Calles: © colaboradores de OpenStreetMap (ODbL)');
    this.cargarCalles();
    this.capaRutas.addTo(this.mapa);
    this.capaParadas.addTo(this.mapa);
    this.capaOrigen.addTo(this.mapa);
    this.capaMicros.addTo(this.mapa);
    this.mapa.on('click', (e: L.LeafletMouseEvent) => this.fijarOrigen([e.latlng.lat, e.latlng.lng]));
    this.fijarOrigen(CENTRO_JULIACA);
    this.temporizador = setInterval(() => this.actualizarVivo(), 3000);
  }

  /**
   * Calles de Juliaca desde un archivo propio (una sola descarga, sin servidor de mosaicos de terceros).
   * Estilo de TrafiTrack: fondo oscuro, calles finas por jerarquia y avenidas como linea doble con hueco.
   */
  private cargarCalles(): void {
    const grupos = [
      { hw: ['service', 'pedestrian'], color: '#34364a', avenida: false },
      { hw: ['residential', 'unclassified', 'living_street', 'road'], color: '#45475a', avenida: false },
      { hw: ['tertiary', 'tertiary_link'], color: '#585b70', avenida: false },
      { hw: ['secondary', 'secondary_link'], color: '#6c7086', avenida: true },
      { hw: ['primary', 'primary_link'], color: '#7f849c', avenida: true },
      { hw: ['trunk', 'trunk_link', 'motorway', 'motorway_link'], color: '#9399b2', avenida: true }
    ];
    this.http.get<GeoJSON.FeatureCollection>('mapas/juliaca-calles.geojson', { context: silencioso() }).subscribe({
      next: datos => {
        this.capasCalles = [];
        for (const g of grupos) {
          const subconjunto = {
            type: 'FeatureCollection',
            features: datos.features.filter(f => g.hw.includes((f.properties as { h: string }).h))
          } as GeoJSON.FeatureCollection;
          const opciones = { interactive: false, lineCap: 'round', lineJoin: 'round' } as L.GeoJSONOptions;
          const linea = L.geoJSON(subconjunto, { ...opciones, style: { color: g.color } }).addTo(this.mapa);
          const hueco = g.avenida ? L.geoJSON(subconjunto, { ...opciones, style: { color: FONDO } }).addTo(this.mapa) : null;
          this.capasCalles.push({ linea, hueco });
        }
        this.mapa.on('zoomend', () => this.estiloCalles());
        this.estiloCalles();
        // las rutas siempre por encima de las calles
        [this.capaRutas, this.capaParadas, this.capaOrigen].forEach(g => g.eachLayer(l => (l as L.Path).bringToFront?.()));
      },
      error: () => this.notificacion.error('No se pudo cargar el mapa de calles')
    });
  }

  private estiloCalles(): void {
    const z = this.mapa.getZoom();
    const total = z >= 16 ? 7 : z >= 15 ? 5.5 : z >= 14 ? 3.8 : 2;
    const hueco = z >= 15 ? 2.6 : z >= 14 ? 1.3 : 0;
    const fina = z >= 16 ? 2 : z >= 15 ? 1.5 : 1;
    this.capasCalles.forEach(({ linea, hueco: h }) => {
      linea.setStyle({ weight: h ? total : fina, opacity: 1 });
      h?.setStyle({ weight: hueco, opacity: hueco ? 1 : 0 });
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
    L.circleMarker(punto, { radius: 9, color: '#10111a', weight: 3, fillColor: '#89b4fa', fillOpacity: 1 })
      .bindTooltip('Tu punto').addTo(this.capaOrigen);
    L.circle(punto, { radius: 300, color: '#89b4fa', weight: 1, dashArray: '4 6', fillOpacity: 0.04, interactive: false })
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
    const color = new Map(this.cercanas().map(c => [c.ruta.id!, claro(c.ruta.color)]));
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
          L.circleMarker([p.lat, p.lon], { radius: 6, color: '#10111a', weight: 2.5, fillColor: '#cdd6f4', fillOpacity: 1 })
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
      const color = claro(c.ruta.color);
      for (const t of c.trazados) {
        if (this.sentido() !== 'AMBAS' && t.sentido !== this.sentido()) continue;
        const grosor = elegida === null ? 4.5 : 6;
        L.polyline(t.puntos, { color: '#10111a', weight: grosor + 3.5, opacity: 0.9, lineCap: 'round', interactive: false })
          .addTo(this.capaRutas);
        const linea = L.polyline(t.puntos, {
          color,
          weight: grosor,
          opacity: 1,
          lineCap: 'round',
          lineJoin: 'round',
          dashArray: t.sentido === 'VUELTA' ? '10 9' : undefined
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

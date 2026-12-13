import { HttpClient } from '@angular/common/http';
import { DecimalPipe } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, effect, inject, signal } from '@angular/core';
import * as L from 'leaflet';
import { forkJoin, of } from 'rxjs';
import { silencioso } from '../../interceptors/contexto';
import { Eta, MapaService, ParadaDeRuta, Paradero, RutaCercana, Sentido } from '../../services/mapa.service';
import { NotificacionService } from '../../services/notificacion.service';
import { TemaService } from '../../services/tema.service';
import { APARIENCIA_BASE, Apariencia, colorSeguro, esc, svgSuperior } from '../../vehiculo/vehiculo';

type VerSentido = Sentido | 'AMBAS';

/** Colores del mapa por tema (el oscuro es el de TrafiTrack). */
const PALETAS = {
  oscuro: { fondo: '#181825', borde: '#10111a', calles: { s: '#34364a', r: '#45475a', t: '#585b70', se: '#6c7086', p: '#7f849c', tr: '#9399b2' } },
  claro: { fondo: '#eef0f4', borde: '#ffffff', calles: { s: '#e3e6ec', r: '#d3d8e0', t: '#bcc3ce', se: '#a7afbd', p: '#939cae', tr: '#7e889d' } }
} as const;

/** Zona de Juliaca que cubre el archivo de calles: no se permite alejarse mas ni salirse de ella. */
const LIMITES: L.LatLngBoundsExpression = [[-15.58, -70.24], [-15.42, -70.06]];
const ZOOM_MIN = 12, ZOOM_MAX = 18;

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
  protected readonly temaService = inject(TemaService);

  readonly claro = (hex?: string) => (this.temaService.tema() === 'oscuro' ? claro(hex) : hex ?? '#555');
  readonly fondoMapa = () => PALETAS[this.temaService.tema()];
  private apariencias: Record<string, Apariencia> = {};
  private vuelta = 0;
  private animando = 0;
  private readonly enMovimiento = new Map<string, { desde: L.LatLngTuple; hasta: L.LatLngTuple; t0: number }>();

  constructor() {
    effect(() => {
      this.temaService.tema();
      if (this.mapa) this.aplicarTema();
    });
  }

  /** Minutos redondeados (minimo 1) para la tarjeta grande del tiempo de llegada. */
  minutos(seg: number): number { return Math.max(1, Math.round(seg / 60)); }
  readonly cercanas = signal<RutaCercana[]>([]);
  readonly seleccionada = signal<number | null>(null);
  readonly sentido = signal<VerSentido>('AMBAS');
  readonly paraderos = signal<ParadaDeRuta[]>([]);
  readonly buscando = signal(false);
  /** Para la ruta elegida: la parada mas cercana al pasajero y cuanto falta para cada micro, por sentido. */
  readonly etas = signal<{ sentido: Sentido; parada: string; metros: number; eta: Eta }[]>([]);
  readonly sinSenal = signal(false);
  /** Color de la ruta elegida (para numerar sus paraderos). */
  readonly rutaColor = () => this.cercanas().find(c => c.ruta.id === this.seleccionada())?.ruta.color;

  private mapa!: L.Map;
  private readonly capaRutas = L.layerGroup();
  private readonly capaParadas = L.layerGroup();
  private readonly capaOrigen = L.layerGroup();
  private readonly capaMicros = L.layerGroup();
  private capasCalles: { clave: string; minZoom: number; linea: L.GeoJSON; hueco: L.GeoJSON | null }[] = [];
  private readonly microsEnMapa = new Map<string, L.Marker>();
  private temporizador?: ReturnType<typeof setInterval>;
  private paradasPorSentido: Partial<Record<Sentido, ParadaDeRuta[]>> = {};
  private origen: L.LatLngTuple = CENTRO_JULIACA;

  ngAfterViewInit(): void {
    this.mapa = L.map('mapa', {
      preferCanvas: true, minZoom: ZOOM_MIN, maxZoom: ZOOM_MAX, maxBounds: LIMITES, maxBoundsViscosity: 1, zoomSnap: 0.5
    }).setView(CENTRO_JULIACA, 14);
    this.mapa.getContainer().style.background = this.fondoMapa().fondo;
    this.mapa.attributionControl.setPrefix(false).addAttribution('Calles: © colaboradores de OpenStreetMap (ODbL)');
    this.cargarCalles();
    this.capaRutas.addTo(this.mapa);
    this.capaParadas.addTo(this.mapa);
    this.capaOrigen.addTo(this.mapa);
    this.capaMicros.addTo(this.mapa);
    this.mapa.on('click', (e: L.LeafletMouseEvent) => this.fijarOrigen([e.latlng.lat, e.latlng.lng]));
    this.fijarOrigen(CENTRO_JULIACA);
    this.service.apariencias().subscribe({ next: a => (this.apariencias = a), error: () => undefined });
    this.mapa.on('zoomend', () => this.reiniciarMicros());
    this.temporizador = setInterval(() => {
      if (document.hidden) return;                     // pestana oculta: no gastar red ni bateria
      if (++this.vuelta % 10 === 0) this.service.apariencias().subscribe({ next: a => (this.apariencias = a), error: () => undefined });
      this.actualizarVivo();
    }, 3000);
  }

  /**
   * Calles de Juliaca desde un archivo propio (una sola descarga, sin servidor de mosaicos de terceros).
   * Estilo de TrafiTrack: calles finas por jerarquia y avenidas como linea doble con hueco.
   * Para que sea liviano en celulares, las calles menores solo se dibujan al acercarse.
   */
  private cargarCalles(): void {
    const grupos = [
      { hw: ['service', 'pedestrian'], clave: 's', avenida: false, minZoom: 16 },
      { hw: ['residential', 'unclassified', 'living_street', 'road'], clave: 'r', avenida: false, minZoom: 14 },
      { hw: ['tertiary', 'tertiary_link'], clave: 't', avenida: false, minZoom: 13 },
      { hw: ['secondary', 'secondary_link'], clave: 'se', avenida: true, minZoom: 0 },
      { hw: ['primary', 'primary_link'], clave: 'p', avenida: true, minZoom: 0 },
      { hw: ['trunk', 'trunk_link', 'motorway', 'motorway_link'], clave: 'tr', avenida: true, minZoom: 0 }
    ] as const;
    this.http.get<GeoJSON.FeatureCollection>('mapas/juliaca-calles.geojson', { context: silencioso() }).subscribe({
      next: datos => {
        this.capasCalles = grupos.map(g => {
          const subconjunto = {
            type: 'FeatureCollection',
            features: datos.features.filter(f => (g.hw as readonly string[]).includes((f.properties as { h: string }).h))
          } as GeoJSON.FeatureCollection;
          const opciones = { interactive: false, lineCap: 'round', lineJoin: 'round', smoothFactor: 1.6 } as L.GeoJSONOptions;
          return {
            clave: g.clave, minZoom: g.minZoom,
            linea: L.geoJSON(subconjunto, { ...opciones, style: { color: '#888' } }),
            hueco: g.avenida ? L.geoJSON(subconjunto, { ...opciones, style: { color: '#000' } }) : null
          };
        });
        this.mapa.on('zoomend', () => this.estiloCalles());
        this.estiloCalles();
      },
      error: () => this.notificacion.error('No se pudo cargar el mapa de calles')
    });
  }

  private estiloCalles(): void {
    const z = this.mapa.getZoom();
    const pal = this.fondoMapa();
    const total = z >= 16 ? 7 : z >= 15 ? 5.5 : z >= 14 ? 3.8 : 2.4;
    const hueco = z >= 15 ? 2.6 : z >= 14 ? 1.3 : 0;
    const fina = z >= 16 ? 1.8 : z >= 15 ? 1.4 : 1;
    this.capasCalles.forEach(({ clave, minZoom, linea, hueco: h }) => {
      const visible = z >= minZoom;
      for (const capa of h ? [linea, h] : [linea]) {
        if (visible && !this.mapa.hasLayer(capa)) capa.addTo(this.mapa);
        if (!visible && this.mapa.hasLayer(capa)) capa.remove();
      }
      linea.setStyle({ color: pal.calles[clave as keyof typeof pal.calles], weight: h ? total : fina, opacity: 1 });
      h?.setStyle({ color: pal.fondo, weight: hueco, opacity: hueco ? 1 : 0 });
    });
    this.alFrente();
  }

  /** Las rutas, paraderos y tu punto siempre por encima de las calles. */
  private alFrente(): void {
    [this.capaRutas, this.capaParadas, this.capaOrigen].forEach(g => g.eachLayer(l => (l as L.Path).bringToFront?.()));
  }

  /** Cambio de tema claro/oscuro: se repinta todo con la otra paleta. */
  private aplicarTema(): void {
    this.mapa.getContainer().style.background = this.fondoMapa().fondo;
    this.estiloCalles();
    this.dibujar(false);
    this.reiniciarMicros();
  }

  ngOnDestroy(): void {
    clearInterval(this.temporizador);
    cancelAnimationFrame(this.animando);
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
    this.capaMicros.clearLayers();
    this.microsEnMapa.clear();
    this.enMovimiento.clear();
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
        const color = this.claro(this.cercanas().find(c => c.ruta.id === id)?.ruta.color);
        mostrada.forEach(p =>
          L.marker([p.paradero.lat, p.paradero.lon], {
            icon: L.divIcon({
              className: 'parada-num',
              html: `<span style="background:${colorSeguro(color)}">${p.orden}</span>`,
              iconSize: [22, 22]
            })
          }).bindTooltip(esc(p.paradero.nombre)).addTo(this.capaParadas)
        );
        this.actualizarVivo();
      }
    });
  }

  /** Cada 3 s: micros en vivo de las rutas visibles y, si hay una ruta elegida, el tiempo de llegada a su parada mas cercana. */
  private actualizarVivo(): void {
    if (!this.mapa) return;
    const elegida = this.seleccionada();
    const color = new Map(this.cercanas().map(c => [c.ruta.id!, this.claro(c.ruta.color)]));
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
          const ap = this.apariencias[m.placa] ?? APARIENCIA_BASE;
          const colorRuta = color.get(m.rutaId)!;
          const rumbo = this.rumbo(m);
          const linea = (ap.numeroLinea || this.cercanas().find(c => c.ruta.id === m.rutaId)?.ruta.codigo || '').slice(0, 5);
          const texto = `${m.placa} · línea ${linea} · ${m.sentido === 'IDA' ? 'ida' : 'vuelta'} · ${Math.round(m.velocidadKmh)} km/h`;
          const existente = this.microsEnMapa.get(m.placa);
          if (existente) {
            existente.setTooltipContent(esc(texto));
            existente.getElement()?.querySelector<SVGElement>('.giro')?.style.setProperty('transform', `rotate(${rumbo - 90}deg)`);
            this.enMovimiento.set(m.placa, { desde: [existente.getLatLng().lat, existente.getLatLng().lng], hasta: [m.lat, m.lon], t0: performance.now() });
            return;
          }
          const textoNum = this.temaService.tema() === 'oscuro' ? '#10111a' : '#ffffff';
          const marcador = L.marker([m.lat, m.lon], {
            icon: L.divIcon({
              className: 'micro-vivo',
              html: `<div class="carro">${svgSuperior(ap, colorRuta, rumbo, this.escalaMicro(), this.temaService.tema() === 'oscuro' ? '#e8ecff' : '#10111a')}${this.mostrarNumero() ? `<b class="num" style="background:${colorSeguro(colorRuta)};color:${textoNum}">${esc(linea)}</b>` : ''}</div>`,
              iconSize: [60, 60],
              iconAnchor: [30, 30]
            })
          }).bindTooltip(esc(texto)).addTo(this.capaMicros);
          this.microsEnMapa.set(m.placa, marcador);
        });
        this.moverSuave();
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

  /** Tamano del carrito segun el zoom (se ve mas grande al acercarse). */
  private escalaMicro(): number {
    const z = this.mapa.getZoom();
    return z <= 13 ? 0.9 : z <= 14 ? 1.1 : z <= 15 ? 1.35 : z <= 16 ? 1.7 : 2.1;
  }

  /** El numero de linea junto al carrito solo se muestra de cerca o con una ruta elegida (si no, tapa el mapa). */
  private mostrarNumero(): boolean {
    return this.mapa.getZoom() >= 15 || this.seleccionada() !== null;
  }

  /** Rumbo (grados desde el norte) segun el tramo de la ruta donde esta la micro: estable y correcto desde el primer cuadro. */
  private rumbo(m: { rutaId: number; sentido: Sentido; lat: number; lon: number }): number {
    const puntos = this.cercanas().find(c => c.ruta.id === m.rutaId)?.trazados.find(t => t.sentido === m.sentido)?.puntos;
    if (!puntos || puntos.length < 2) return 0;
    let mejor = 0, dMin = Infinity;
    puntos.forEach((p, i) => {
      const d = (p[0] - m.lat) ** 2 + (p[1] - m.lon) ** 2;
      if (d < dMin) { dMin = d; mejor = i; }
    });
    const [a, b] = mejor < puntos.length - 1 ? [puntos[mejor], puntos[mejor + 1]] : [puntos[mejor - 1], puntos[mejor]];
    const dLon = (b[1] - a[1]) * Math.cos((a[0] * Math.PI) / 180);
    return Math.round((Math.atan2(dLon, b[0] - a[0]) * 180) / Math.PI);
  }

  /** Desliza cada micro hasta su nueva posicion en vez de saltar (3 s, igual al intervalo de consulta). */
  private moverSuave(): void {
    cancelAnimationFrame(this.animando);
    const paso = (ahora: number) => {
      let activo = false;
      this.enMovimiento.forEach((mov, placa) => {
        const marcador = this.microsEnMapa.get(placa);
        if (!marcador) { this.enMovimiento.delete(placa); return; }
        const t = Math.min(1, (ahora - mov.t0) / 2800);
        marcador.setLatLng([mov.desde[0] + (mov.hasta[0] - mov.desde[0]) * t, mov.desde[1] + (mov.hasta[1] - mov.desde[1]) * t]);
        if (t < 1) activo = true; else this.enMovimiento.delete(placa);
      });
      if (activo) this.animando = requestAnimationFrame(paso);
    };
    this.animando = requestAnimationFrame(paso);
  }

  /** Cambio de zoom o de tema: los carritos se recrean con el tamano y colores nuevos. */
  private reiniciarMicros(): void {
    this.capaMicros.clearLayers();
    this.microsEnMapa.clear();
    this.enMovimiento.clear();
    this.actualizarVivo();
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
            .bindTooltip(esc(`${p.nombre} · ${Math.round(p.distanciaM ?? 0)} m`)).addTo(this.capaParadas)
        )
    });
  }

  /** Dibuja las rutas visibles: si hay una elegida, solo esa; ida continua, vuelta punteada, con flechas de dirección. */
  private dibujar(ajustar: boolean): void {
    this.capaRutas.clearLayers();
    const elegida = this.seleccionada();
    const visibles = this.cercanas().filter(c => elegida === null || c.ruta.id === elegida);
    const bounds = L.latLngBounds([]);
    const borde = this.fondoMapa().borde;
    const grosor = elegida === null ? 4.5 : 6;
    const trazos = visibles.flatMap(c =>
      c.trazados.filter(t => this.sentido() === 'AMBAS' || t.sentido === this.sentido()).map(t => ({ c, t, color: this.claro(c.ruta.color) })));
    const ambos = this.sentido() === 'AMBAS';
    // 1) todos los bordes primero, para que la vuelta no tape la ida cuando comparten calle
    for (const { t } of trazos) {
      L.polyline(t.puntos, { color: borde, weight: grosor + 3.5, opacity: 0.92, lineCap: 'round', interactive: false }).addTo(this.capaRutas);
    }
    // 2) la ida va continua; la vuelta, punteada (si se ven juntas, como trazo fino encima de la ida)
    for (const { c, t, color } of trazos.sort((x, y) => (x.t.sentido === 'IDA' ? -1 : 1) - (y.t.sentido === 'IDA' ? -1 : 1))) {
      const encima = ambos && t.sentido === 'VUELTA';
      const linea = L.polyline(t.puntos, {
        color: encima ? borde : color,
        weight: encima ? Math.max(2, grosor - 2.5) : grosor,
        opacity: encima ? 0.8 : 1,
        lineCap: encima ? 'butt' : 'round',
        lineJoin: 'round',
        dashArray: t.sentido === 'VUELTA' ? '9 9' : undefined
      }).bindTooltip(esc(`${c.ruta.codigo} · ${t.sentido === 'IDA' ? 'ida' : 'vuelta'}`)).addTo(this.capaRutas);
      bounds.extend(linea.getBounds());
      if (!encima) this.flechas(t.puntos, color);
    }
    if (ajustar && bounds.isValid()) this.mapa.fitBounds(bounds.pad(0.1), { maxZoom: 16 });
    this.alFrente();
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
          html: `<span style="color:${colorSeguro(color)};transform:rotate(${rumbo - 90}deg)">➤</span>`,
          iconSize: [16, 16]
        })
      }).addTo(this.capaRutas);
    }
  }
}

import { DecimalPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { AfterViewInit, Component, OnDestroy, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import * as L from 'leaflet';
import { forkJoin, of } from 'rxjs';
import { silencioso } from '../../interceptors/contexto';
import { Eta, MapaService, MicroEnVivo, ParadaDeRuta, Paradero, RutaCercana, Sentido } from '../../services/mapa.service';
import { AuthService } from '../../services/auth.service';
import { PasajeroService } from '../../services/pasajero.service';
import { NotificacionService } from '../../services/notificacion.service';
import { NOMBRE_TEMA, TemaService } from '../../services/tema.service';
import { APARIENCIA_BASE, Apariencia, colorSeguro, esc, htmlMicro } from '../../vehiculo/vehiculo';

type VerSentido = Sentido | 'AMBAS';

const CENTRO_JULIACA: L.LatLngTuple = [-15.4897, -70.1195]; // Terminal Terrestre
/** Zona de Juliaca que cubre el archivo de calles: no se permite alejarse mas ni salirse de ella. */
const LIMITES: L.LatLngBoundsExpression = [[-15.58, -70.24], [-15.42, -70.06]];
const ZOOM_MIN = 12, ZOOM_MAX = 18;

/** Calles pintadas igual que en la web de TrafiTrack: avenidas naranjas con resplandor, calles de barrio gris azulado. */
const CALLES = {
  oscuro: {
    principal: { trunk: '#ffb020', primary: '#ffb020', secondary: '#f59e0b' }, brillo: '#ffb020', brilloOp: 0.13,
    barrio: { tertiary: '#aab4c5', residential: '#8693a8' }, menor: '#4a5568', menorOp: 0.8
  },
  claro: {
    principal: { trunk: '#f59e0b', primary: '#f59e0b', secondary: '#fbbf24' }, brillo: '#f59e0b', brilloOp: 0.16,
    barrio: { tertiary: '#aeb8c8', residential: '#c3cbd8' }, menor: '#d5dbe5', menorOp: 0.9
  }
} as const;
const PRINCIPALES = new Set(['trunk', 'trunk_link', 'motorway', 'motorway_link', 'primary', 'primary_link', 'secondary', 'secondary_link']);
const BARRIO = new Set(['residential', 'tertiary', 'tertiary_link']);

@Component({
  selector: 'app-mapa-page',
  imports: [DecimalPipe, RouterLink],
  templateUrl: './mapa-page.html',
  styleUrl: './mapa-page.css'
})
export class MapaPage implements AfterViewInit, OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly service = inject(MapaService);
  private readonly notificacion = inject(NotificacionService);
  protected readonly temaService = inject(TemaService);
  protected readonly auth = inject(AuthService);
  private readonly pasajero = inject(PasajeroService);
  protected readonly nombreTema = NOMBRE_TEMA;

  readonly cercanas = signal<RutaCercana[]>([]);
  readonly seleccionada = signal<number | null>(null);
  readonly sentido = signal<VerSentido>('AMBAS');
  readonly paraderos = signal<ParadaDeRuta[]>([]);
  readonly buscando = signal(false);
  /** Para la ruta elegida: la parada mas cercana al pasajero y cuanto falta para cada micro, por sentido. */
  readonly etas = signal<{ sentido: Sentido; parada: string; metros: number; eta: Eta }[]>([]);
  readonly sinSenal = signal(false);
  readonly conSenal = signal(false);
  readonly busqueda = signal('');
  readonly panelAbierto = signal(true);
  readonly menu = signal(false);
  /** Micros en vivo de las rutas cercanas (de la ultima consulta). */
  readonly vivos = signal<MicroEnVivo[]>([]);
  readonly ubicacion = signal<{ tipo: 'ok' | 'warn' | 'err'; texto: string }>({ tipo: 'warn', texto: 'Toca el mapa para fijar dónde estás' });
  readonly aviso = signal('');

  /** Rutas que coinciden con lo escrito en el buscador (codigo, nombre o un paradero no se busca: solo codigo y nombre). */
  readonly lista = computed(() => {
    const q = sinTildes(this.busqueda().trim());
    return this.cercanas().filter(c => !q || sinTildes(`${c.ruta.codigo} ${c.ruta.nombre}`).includes(q));
  });
  readonly enRuta = computed(() => this.vivos().length);
  readonly porRuta = computed(() => {
    const m = new Map<number, number>();
    this.vivos().forEach(v => m.set(v.rutaId, (m.get(v.rutaId) ?? 0) + 1));
    return m;
  });
  /** La micro (de las rutas cercanas) que esta mas cerca del punto del pasajero. */
  readonly masCercano = computed(() => {
    const v = [...this.vivos()].sort((a, b) => (a.distanciaM ?? 1e9) - (b.distanciaM ?? 1e9))[0];
    if (!v) return null;
    const ruta = this.cercanas().find(c => c.ruta.id === v.rutaId)?.ruta;
    const vel = Math.max(v.velocidadKmh || 0, 12);
    return { micro: v, ruta, min: Math.max(1, Math.round(((v.distanciaM ?? 0) / 1000 / vel) * 60)) };
  });
  readonly rutaElegida = computed(() => this.cercanas().find(c => c.ruta.id === this.seleccionada()) ?? null);

  private mapa!: L.Map;
  private readonly capaRutas = L.layerGroup();
  private readonly capaParadas = L.layerGroup();
  private readonly capaOrigen = L.layerGroup();
  private readonly capaMicros = L.layerGroup();
  private capasCalles: { clave: 'menor' | 'barrio' | 'brillo' | 'principal'; minZoom: number; capa: L.GeoJSON }[] = [];
  private readonly microsEnMapa = new Map<string, L.Marker>();
  private readonly enMovimiento = new Map<string, { desde: L.LatLngTuple; hasta: L.LatLngTuple; t0: number }>();
  private apariencias: Record<string, Apariencia> = {};
  private vuelta = 0;
  private animando = 0;
  private temporizador?: ReturnType<typeof setInterval>;
  private paradasPorSentido: Partial<Record<Sentido, ParadaDeRuta[]>> = {};
  private origen: L.LatLngTuple = CENTRO_JULIACA;
  private circuloPrecision?: L.Circle;

  constructor() {
    effect(() => {
      this.temaService.tema();
      if (this.mapa) this.aplicarTema();
    });
  }

  ngAfterViewInit(): void {
    this.mapa = L.map('mapa', {
      preferCanvas: true, minZoom: ZOOM_MIN, maxZoom: ZOOM_MAX, maxBounds: LIMITES, maxBoundsViscosity: 1, zoomControl: false, zoomSnap: 0.5
    }).setView(CENTRO_JULIACA, 14);
    L.control.zoom({ position: 'topright' }).addTo(this.mapa);
    this.mapa.attributionControl.setPrefix(false).addAttribution('Calles © colaboradores de OpenStreetMap (ODbL)');
    this.cargarCalles();
    [this.capaRutas, this.capaParadas, this.capaOrigen, this.capaMicros].forEach(c => c.addTo(this.mapa));
    this.mapa.on('click', (e: L.LeafletMouseEvent) => this.fijarOrigen([e.latlng.lat, e.latlng.lng]));
    this.mapa.on('zoomend', () => { this.estiloCalles(); this.reiniciarMicros(); });
    this.fijarOrigen(CENTRO_JULIACA, false, false);
    this.service.apariencias().subscribe({ next: a => (this.apariencias = a), error: () => undefined });
    this.temporizador = setInterval(() => {
      if (document.hidden) return;                     // pestana oculta: no gastar red ni bateria
      if (++this.vuelta % 10 === 0) this.service.apariencias().subscribe({ next: a => (this.apariencias = a), error: () => undefined });
      this.actualizarVivo();
    }, 3000);
  }

  ngOnDestroy(): void {
    clearInterval(this.temporizador);
    cancelAnimationFrame(this.animando);
    this.mapa?.remove();
  }

  // ---------------------------------------------------------------- calles

  /** Calles de Juliaca desde un archivo propio (una sola descarga, sin servidor de mosaicos de terceros). */
  private cargarCalles(): void {
    this.http.get<GeoJSON.FeatureCollection>('mapas/juliaca-calles.geojson', { context: silencioso() }).subscribe({
      next: datos => {
        const por = (f: (h: string) => boolean) => ({
          type: 'FeatureCollection',
          features: datos.features.filter(x => f((x.properties as { h: string }).h))
        }) as GeoJSON.FeatureCollection;
        const crear = (fc: GeoJSON.FeatureCollection) =>
          L.geoJSON(fc, { interactive: false, smoothFactor: 1.5, lineCap: 'round', lineJoin: 'round', style: { weight: 1 } } as L.GeoJSONOptions);
        const principales = por(h => PRINCIPALES.has(h));
        this.capasCalles = [
          { clave: 'menor', minZoom: 15, capa: crear(por(h => !PRINCIPALES.has(h) && !BARRIO.has(h))) },
          { clave: 'barrio', minZoom: 12, capa: crear(por(h => BARRIO.has(h))) },
          { clave: 'brillo', minZoom: 0, capa: crear(principales) },       // resplandor bajo las avenidas
          { clave: 'principal', minZoom: 0, capa: crear(principales) }
        ];
        this.estiloCalles();
      },
      error: () => this.notificacion.error('No se pudo cargar el mapa de calles')
    });
  }

  /** Colores y grosores segun el tema y el zoom; las calles menores solo se dibujan al acercarse (liviano en celulares). */
  private estiloCalles(): void {
    if (!this.mapa || !this.capasCalles.length) return;
    const z = this.mapa.getZoom();
    const k = z <= 13 ? 0.8 : z <= 14 ? 1 : z <= 15 ? 1.2 : z <= 16 ? 1.5 : 2;
    const pal = this.temaService.mapaOscuro() ? CALLES.oscuro : CALLES.claro;
    for (const { clave, minZoom, capa } of this.capasCalles) {
      const visible = z >= minZoom;
      if (visible && !this.mapa.hasLayer(capa)) capa.addTo(this.mapa);
      if (!visible && this.mapa.hasLayer(capa)) capa.remove();
      capa.setStyle(f => {
        const h = (f?.properties as { h: string } | undefined)?.h ?? '';
        const nombre = h.replace(/_link$/, '') as 'trunk' | 'primary' | 'secondary' | 'tertiary' | 'residential';
        if (clave === 'brillo') return { color: pal.brillo, weight: 11 * k, opacity: pal.brilloOp };
        if (clave === 'principal') return { color: (pal.principal as Record<string, string>)[nombre] ?? '#f59e0b', weight: 4 * k, opacity: 1 };
        if (clave === 'barrio') return { color: (pal.barrio as Record<string, string>)[nombre] ?? '#8693a8', weight: 2 * k, opacity: 0.9 };
        return { color: pal.menor, weight: 1 * k, opacity: pal.menorOp };
      });
    }
    this.alFrente();
  }

  /** Las rutas, paraderos y tu punto siempre por encima de las calles. */
  private alFrente(): void {
    [this.capaRutas, this.capaParadas, this.capaOrigen].forEach(g => g.eachLayer(l => (l as L.Path).bringToFront?.()));
  }

  private aplicarTema(): void {
    this.estiloCalles();
    this.dibujar(false);
    this.reiniciarMicros();
  }

  // ---------------------------------------------------------------- ubicacion y busqueda de rutas

  miUbicacion(): void {
    if (!navigator.geolocation) {
      this.ubicacion.set({ tipo: 'err', texto: 'Tu navegador no permite obtener la ubicación' });
      return;
    }
    this.ubicacion.set({ tipo: 'warn', texto: 'Buscando tu ubicación…' });
    navigator.geolocation.getCurrentPosition(
      p => this.fijarOrigen([p.coords.latitude, p.coords.longitude], true, true, p.coords.accuracy),
      () => this.ubicacion.set({ tipo: 'err', texto: 'No se pudo obtener tu ubicación; toca el mapa para elegir un punto' }),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  fijarOrigen(punto: L.LatLngTuple, centrar = false, fijado = true, precision?: number): void {
    this.origen = punto;
    this.seleccionada.set(null);
    this.sentido.set('AMBAS');
    this.paraderos.set([]);
    this.etas.set([]);
    this.paradasPorSentido = {};
    this.capaParadas.clearLayers();
    this.capaOrigen.clearLayers();
    this.circuloPrecision = undefined;
    L.marker(punto, {
      interactive: false, keyboard: false,
      icon: L.divIcon({ className: '', html: '<div class="yo-pt"></div>', iconSize: [16, 16], iconAnchor: [8, 8] })
    }).addTo(this.capaOrigen);
    if (precision) {
      this.circuloPrecision = L.circle(punto, { radius: precision, interactive: false, weight: 1, color: '#2563eb', fillOpacity: 0.08 }).addTo(this.capaOrigen);
    }
    if (fijado) {
      this.ubicacion.set(precision
        ? { tipo: 'ok', texto: `Ubicación activa · precisión ±${Math.round(precision)} m` }
        : { tipo: 'ok', texto: 'Punto fijado en el mapa · toca otro lugar para cambiarlo' });
    }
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

  // ---------------------------------------------------------------- seleccion de ruta

  elegir(rutaId: number | null): void {
    this.seleccionada.set(rutaId === this.seleccionada() ? null : rutaId);
    this.sentido.set('AMBAS');
    this.capaMicros.clearLayers();
    this.microsEnMapa.clear();
    this.enMovimiento.clear();
    this.refrescar();
  }

  cambiarSentido(s: VerSentido): void {
    this.sentido.set(s);
    this.refrescar();
  }

  irAMicro(m: MicroEnVivo): void {
    this.mapa.setView([m.lat, m.lon], Math.max(this.mapa.getZoom(), 16));
  }

  irAlCercano(): void {
    const c = this.masCercano();
    if (!c) return;
    if (this.seleccionada() !== c.micro.rutaId) this.elegir(c.micro.rutaId);
    this.irAMicro(c.micro);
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
        const cerca = this.masCercana(IDA);
        if (cerca) this.pasajero.registrarConsulta(id, cerca.paradero.id);
        const mostrada = this.sentido() === 'VUELTA' ? VUELTA : IDA;
        this.paraderos.set(mostrada);
        const color = colorSeguro(this.rutaElegida()?.ruta.color);
        mostrada.forEach(p =>
          L.marker([p.paradero.lat, p.paradero.lon], {
            keyboard: false,
            icon: L.divIcon({
              className: '',
              html: `<div class="parada" style="--c:${color}">${p.orden}</div>`,
              iconSize: [22, 22], iconAnchor: [11, 11]
            })
          }).bindTooltip(esc(p.paradero.nombre)).addTo(this.capaParadas)
        );
        this.alFrente();
        this.actualizarVivo();
      }
    });
  }

  // ---------------------------------------------------------------- micros en vivo

  /** Cada 3 s: micros en vivo de las rutas visibles y, si hay una ruta elegida, el tiempo de llegada a su parada mas cercana. */
  private actualizarVivo(): void {
    if (!this.mapa) return;
    const elegida = this.seleccionada();
    const colores = new Map(this.cercanas().map(c => [c.ruta.id!, colorSeguro(c.ruta.color)]));
    this.service.microsCerca(this.origen[0], this.origen[1], 3500).subscribe({
      next: micros => {
        this.sinSenal.set(false);
        this.conSenal.set(true);
        const deRutas = micros.filter(m => colores.has(m.rutaId));
        this.vivos.set(deRutas);
        const visibles = deRutas
          .filter(m => elegida === null || m.rutaId === elegida)
          .filter(m => this.sentido() === 'AMBAS' || m.sentido === this.sentido());
        const vigentes = new Set(visibles.map(m => m.placa));
        for (const [placa, marcador] of this.microsEnMapa) {
          if (!vigentes.has(placa)) { this.capaMicros.removeLayer(marcador); this.microsEnMapa.delete(placa); }
        }
        visibles.forEach(m => {
          const ap = this.apariencias[m.placa] ?? APARIENCIA_BASE;
          const rumbo = this.rumbo(m);
          const codigo = this.cercanas().find(c => c.ruta.id === m.rutaId)?.ruta.codigo ?? '';
          const linea = (ap.numeroLinea || codigo).slice(0, 6);
          const texto = `${m.placa} · línea ${linea}${ap.cartel ? ' · ' + ap.cartel : ''} · ${m.sentido === 'IDA' ? 'ida' : 'vuelta'} · ${Math.round(m.velocidadKmh)} km/h`;
          const html = this.htmlDeMicro(ap, colores.get(m.rutaId)!, rumbo, `${linea} · ${Math.round(m.velocidadKmh)} km/h`);
          const existente = this.microsEnMapa.get(m.placa);
          if (existente) {
            existente.setTooltipContent(esc(texto));
            existente.getElement()?.replaceChildren(...this.nodosDe(html));
            this.enMovimiento.set(m.placa, { desde: [existente.getLatLng().lat, existente.getLatLng().lng], hasta: [m.lat, m.lon], t0: performance.now() });
            return;
          }
          const marcador = L.marker([m.lat, m.lon], {
            keyboard: false,
            icon: L.divIcon({ className: 'micro-vivo', html, iconSize: [40, 40], iconAnchor: [20, 20] })
          }).bindTooltip(esc(texto)).addTo(this.capaMicros);
          this.microsEnMapa.set(m.placa, marcador);
        });
        this.moverSuave();
      },
      error: () => { this.sinSenal.set(true); this.conSenal.set(false); }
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

  /** El carrito cambia de tamano con el zoom; la etiqueta (linea y velocidad) solo de cerca o con una ruta elegida. */
  private htmlDeMicro(ap: Apariencia, color: string, rumbo: number, etiqueta: string): string {
    const z = this.mapa.getZoom();
    const escala = z <= 13 ? 0.85 : z <= 14 ? 1 : z <= 15 ? 1.15 : z <= 16 ? 1.35 : 1.6;
    const conEtiqueta = z >= 15 || this.seleccionada() !== null;
    return htmlMicro(ap, color, { rumbo, escala, etiqueta: conEtiqueta ? etiqueta : '' });
  }

  private nodosDe(html: string): Node[] {
    const t = document.createElement('template');
    t.innerHTML = html;
    return Array.from(t.content.childNodes);
  }

  /** Rumbo (grados desde el norte) segun el tramo de la ruta donde esta la micro: estable y correcto desde el primer cuadro. */
  private rumbo(m: { rutaId: number; sentido: Sentido; lat: number; lon: number }): number {
    const puntos = this.cercanas().find(c => c.ruta.id === m.rutaId)?.trazados.find(t => t.sentido === m.sentido)?.puntos;
    if (!puntos || puntos.length < 2) return 90;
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
          L.marker([p.lat, p.lon], {
            keyboard: false,
            icon: L.divIcon({ className: '', html: '<div class="parada chica"></div>', iconSize: [14, 14], iconAnchor: [7, 7] })
          }).bindTooltip(esc(`${p.nombre} · ${Math.round(p.distanciaM ?? 0)} m`)).addTo(this.capaParadas)
        )
    });
  }

  // ---------------------------------------------------------------- dibujo de rutas

  private dibujar(ajustar: boolean): void {
    this.capaRutas.clearLayers();
    const elegida = this.seleccionada();
    const visibles = this.cercanas().filter(c => elegida === null || c.ruta.id === elegida);
    const bounds = L.latLngBounds([]);
    const grosor = elegida === null ? 5 : 6;
    const ambos = this.sentido() === 'AMBAS';
    const trazos = visibles.flatMap(c =>
      c.trazados.filter(t => ambos || t.sentido === this.sentido()).map(t => ({ c, t, color: colorSeguro(c.ruta.color) })));
    // 1) todos los bordes blancos primero, para que la vuelta no tape la ida cuando comparten calle
    for (const { t } of trazos) {
      L.polyline(t.puntos, { color: '#ffffff', weight: grosor + 4, opacity: 0.95, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(this.capaRutas);
    }
    // 2) la ida va continua; la vuelta, punteada (si se ven juntas, como trazo fino encima de la ida)
    const orden = [...trazos].sort((x, y) => (x.t.sentido === 'IDA' ? -1 : 1) - (y.t.sentido === 'IDA' ? -1 : 1));
    for (const { c, t, color } of orden) {
      const encima = ambos && t.sentido === 'VUELTA';
      const linea = L.polyline(t.puntos, {
        color: encima ? '#ffffff' : color,
        weight: encima ? Math.max(2, grosor - 3) : grosor,
        opacity: encima ? 0.85 : 1,
        lineCap: encima ? 'butt' : 'round',
        lineJoin: 'round',
        dashArray: t.sentido === 'VUELTA' ? '8 10' : undefined
      }).bindTooltip(esc(`${c.ruta.codigo} · ${t.sentido === 'IDA' ? 'ida' : 'vuelta'}`)).addTo(this.capaRutas);
      bounds.extend(linea.getBounds());
      if (!encima) this.flechas(t.puntos, color);
    }
    if (ajustar && bounds.isValid()) this.mapa.fitBounds(bounds.pad(0.12), { maxZoom: 16, paddingTopLeft: [this.panelAbierto() && window.innerWidth > 760 ? 400 : 0, 0] });
    this.alFrente();
  }

  /** Flecha de sentido cada ~450 m, como en TrafiTrack. */
  private flechas(puntos: [number, number][], color: string): void {
    let acum = 0, proxima = 250;
    for (let i = 1; i < puntos.length; i++) {
      acum += L.latLng(puntos[i - 1]).distanceTo(puntos[i]);
      if (acum < proxima) continue;
      proxima = acum + 450;
      const [a, b] = [puntos[i - 1], puntos[i]];
      const dLon = (b[1] - a[1]) * Math.cos((a[0] * Math.PI) / 180);
      const rumbo = Math.round((Math.atan2(dLon, b[0] - a[0]) * 180) / Math.PI);
      L.marker(b, {
        interactive: false, keyboard: false,
        icon: L.divIcon({ className: 'flecha', iconSize: [12, 12], iconAnchor: [6, 6], html: `<div style="--c:${colorSeguro(color)};transform:rotate(${rumbo}deg)">▲</div>` })
      }).addTo(this.capaRutas);
    }
  }

  // ---------------------------------------------------------------- utilidades de la plantilla

  minutos(seg: number): number { return Math.max(1, Math.round(seg / 60)); }
  numero(codigo?: string): string { return (codigo ?? '').replace(/^L/i, ''); }
  color(hex?: string): string { return colorSeguro(hex); }
  microsDe(rutaId: number): MicroEnVivo[] {
    return this.vivos().filter(v => v.rutaId === rutaId && (this.sentido() === 'AMBAS' || v.sentido === this.sentido()));
  }
}

const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

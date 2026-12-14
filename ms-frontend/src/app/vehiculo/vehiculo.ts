/**
 * Apariencia de una micro y su dibujo en el mapa: el cuadrito de color con borde y el 🚌 "echado" (de lado), como en la
 * primera version, pero personalizable: tipo (tamano e icono), color de la carroceria, pintura (completo, franja o dos tonos),
 * color del borde/franja, cartel y numero de linea.
 */
export type TipoVehiculo = 'BUS' | 'CUSTER' | 'COMBI';
export type Pintura = 'COMPLETO' | 'FRANJA' | 'DOS_TONOS';

export interface Apariencia {
  tipo: TipoVehiculo;
  pintura: Pintura;
  colorCarroceria?: string | null;
  colorFranja?: string | null;
  cartel?: string | null;
  numeroLinea?: string | null;
}

export const TIPOS: { valor: TipoVehiculo; etiqueta: string; detalle: string }[] = [
  { valor: 'BUS', etiqueta: 'Bus', detalle: 'Grande, 40+ pasajeros' },
  { valor: 'CUSTER', etiqueta: 'Custer', detalle: 'Mediano, ~28 pasajeros' },
  { valor: 'COMBI', etiqueta: 'Combi', detalle: 'Pequeño, ~15 pasajeros' }
];

export const PINTURAS: { valor: Pintura; etiqueta: string }[] = [
  { valor: 'COMPLETO', etiqueta: 'Color completo' },
  { valor: 'FRANJA', etiqueta: 'Con franja' },
  { valor: 'DOS_TONOS', etiqueta: 'Dos tonos' }
];

/** Colores sugeridos (los de las lineas de TrafiTrack mas algunos de pintura real de micros). */
export const PALETA = ['#e11d48', '#059669', '#2563eb', '#d97706', '#7c3aed', '#0891b2', '#f5f5f5', '#facc15', '#111827'];

export const APARIENCIA_BASE: Apariencia = { tipo: 'BUS', pintura: 'COMPLETO' };

const HEX = /^#[0-9a-f]{6}$/i;
export const esHex = (c?: string | null): c is string => !!c && HEX.test(c);

/** Solo acepta #rrggbb (o hsl); cualquier otra cosa cae al valor por defecto: evita inyectar HTML por el color. */
export function colorSeguro(c: string | null | undefined, porDefecto = '#64748b'): string {
  return c && /^(#[0-9a-f]{6}|hsl\(\d{1,3}, \d{1,3}%, \d{1,3}%\))$/i.test(c) ? c : porDefecto;
}

export function esc(t: string): string {
  return t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Negro o blanco, el que mejor se lea sobre el color dado. */
export function contraste(hex: string): string {
  const n = parseInt(colorSeguro(hex, '#808080').slice(1), 16);
  const luz = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return luz > 0.62 ? '#0f172a' : '#ffffff';
}

/** Tamano del circulo segun el tipo (el bus es el mas grande, la combi la mas chica). */
const LADO: Record<TipoVehiculo, number> = { BUS: 36, CUSTER: 32, COMBI: 28 };

/** Bus de frente, igual al de TrafiTrack: carroceria blanca y ventanas del color de la micro. Si la micro es clara, el bus se dibuja oscuro para que se vea. */
const busSvg = (px: number, color: string): string => {
  const claro = contraste(color) === '#0f172a';
  const casco = claro ? '#0f172a' : '#fff', hueco = claro ? '#ffffff' : color;
  return `<svg viewBox="0 0 32 32" width="${px}" height="${px}" aria-hidden="true"><rect x="5" y="4" width="22" height="19" rx="5" fill="${casco}"/><rect x="8" y="8" width="16" height="7" rx="1.5" fill="${hueco}"/><circle cx="10.5" cy="19" r="1.8" fill="${hueco}"/><circle cx="21.5" cy="19" r="1.8" fill="${hueco}"/><rect x="8" y="24" width="4" height="4" rx="1" fill="${casco}"/><rect x="20" y="24" width="4" height="4" rx="1" fill="${casco}"/></svg>`;
};

/** Colores efectivos del cuadrito: carroceria (o el color de la linea), segundo tono y borde. */
function pintar(ap: Apariencia, colorLinea: string): { fondo: string; borde: string } {
  const cuerpo = esHex(ap.colorCarroceria) ? ap.colorCarroceria : colorSeguro(colorLinea);
  const franja = esHex(ap.colorFranja) ? ap.colorFranja : '#ffffff';
  if (ap.pintura === 'FRANJA') return { fondo: `linear-gradient(to bottom, ${cuerpo} 0 66%, ${franja} 66% 100%)`, borde: franja === '#ffffff' ? '#fff' : franja };
  if (ap.pintura === 'DOS_TONOS') return { fondo: `linear-gradient(to bottom, ${cuerpo} 0 50%, ${franja} 50% 100%)`, borde: '#ffffff' };
  return { fondo: cuerpo, borde: '#ffffff' };
}

export interface OpcionesMicro {
  /** Se conserva por compatibilidad; el bus se dibuja siempre de frente, como en TrafiTrack. */
  rumbo?: number;
  /** Multiplicador de tamano (zoom). */
  escala?: number;
  /** Texto de la etiqueta blanca bajo el carrito (p. ej. "L3 · 18 km/h"); vacio = sin etiqueta. */
  etiqueta?: string;
  resaltada?: boolean;
}

/** HTML del carrito para el mapa y las vistas previas. Todo el texto viene escapado y los colores validados. */
export function htmlMicro(ap: Apariencia, colorLinea: string, o: OpcionesMicro = {}): string {
  const lado = LADO[ap.tipo];
  const { fondo, borde } = pintar(ap, colorLinea);
  const t = Math.round(lado * (o.escala ?? 1));
  const cuerpo = esHex(ap.colorCarroceria) ? ap.colorCarroceria : colorSeguro(colorLinea);
  const etiqueta = o.etiqueta ? `<span class="pill">${esc(o.etiqueta)}</span>` : '';
  return `<div class="micro-tile${o.resaltada ? ' sel' : ''}" style="--t:${t}px">
    <div class="cuerpo" style="background:${fondo};border-color:${borde}">${busSvg(Math.round(t * 0.62), cuerpo)}</div>${etiqueta}</div>`;
}

/** Apariencia de una micro y su dibujo en SVG (vista superior para el mapa; lateral y frontal para el personalizador). */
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

/** Colores de carroceria sugeridos en el personalizador. */
export const PALETA = ['#f5f5f5', '#e63946', '#f1c40f', '#2a9d8f', '#1d3557', '#8338ec', '#fb8500', '#2d6a4f', '#111827'];

export const APARIENCIA_BASE: Apariencia = { tipo: 'BUS', pintura: 'COMPLETO' };

const HEX = /^#[0-9a-f]{6}$/i;
export const esHex = (c?: string | null): c is string => !!c && HEX.test(c);

/** Solo acepta #rrggbb o hsl(h, s%, l%); cualquier otra cosa cae al valor por defecto (evita inyectar HTML por el color). */
export function colorSeguro(c: string | null | undefined, porDefecto = '#888888'): string {
  return c && /^(#[0-9a-f]{6}|hsl\(\d{1,3}, \d{1,3}%, \d{1,3}%\))$/i.test(c) ? c : porDefecto;
}

/** Negro o blanco, el que mejor se lea sobre el color dado. */
export function contraste(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const luz = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return luz > 0.6 ? '#10111a' : '#ffffff';
}

/** Colores efectivos: lo que no se configuro cae al color de la ruta (y la franja a un tono neutro). */
function colores(ap: Apariencia, colorRuta: string): { cuerpo: string; franja: string } {
  const cuerpo = esHex(ap.colorCarroceria) ? ap.colorCarroceria : colorSeguro(colorRuta);
  const franja = esHex(ap.colorFranja) ? ap.colorFranja : contraste(esHex(cuerpo) ? cuerpo : '#808080') === '#ffffff' ? '#f5f5f5' : '#1f2937';
  return { cuerpo, franja };
}

/**
 * Medidas del icono del mapa. Misma forma que en TrafiTrack (rectangulo redondeado gordo, ~1.8:1 con una ventana
 * oscura), un poco mas grande para que se note la personalizacion.
 */
const MEDIDAS: Record<TipoVehiculo, { largo: number; ancho: number }> = {
  BUS: { largo: 26, ancho: 14 },
  CUSTER: { largo: 22, ancho: 12.5 },
  COMBI: { largo: 18, ancho: 11 }
};

/**
 * Vista desde arriba para el mapa: el frente mira a la derecha y se gira con CSS segun el rumbo
 * (rumbo en grados desde el norte, como una brujula).
 */
export function svgSuperior(ap: Apariencia, colorRuta: string, rumbo = 90, escala = 1, contorno = '#10111a'): string {
  const { largo: l, ancho: w } = MEDIDAS[ap.tipo];
  const { cuerpo, franja } = colores(ap, colorRuta);
  const id = `c${Math.random().toString(36).slice(2, 8)}`;
  const pintura =
    ap.pintura === 'FRANJA'
      ? `<rect x="0" y="${w * 0.36}" width="${l}" height="${w * 0.28}" fill="${franja}"/>`
      : ap.pintura === 'DOS_TONOS'
        ? `<rect x="0" y="${w / 2}" width="${l}" height="${w / 2}" fill="${franja}"/>`
        : '';
  const vidrio = '#17202a';
  return `<svg class="giro" xmlns="http://www.w3.org/2000/svg" width="${l * escala}" height="${w * escala}" viewBox="0 0 ${l} ${w}" style="transform:rotate(${rumbo - 90}deg)">
    <defs><clipPath id="${id}"><rect width="${l}" height="${w}" rx="4"/></clipPath></defs>
    <g clip-path="url(#${id})"><rect width="${l}" height="${w}" fill="${cuerpo}"/>${pintura}
      <rect x="${l * 0.72}" y="1.4" width="${l * 0.2}" height="${w - 2.8}" rx="1.6" fill="${vidrio}"/>
      <rect x="${l * 0.1}" y="1.8" width="${l * 0.08}" height="${w - 3.6}" rx="1" fill="${vidrio}" opacity=".8"/>
      <rect x="${l * 0.24}" y="1.4" width="${l * 0.4}" height="${w * 0.22}" rx="1" fill="${vidrio}" opacity=".9"/></g>
    <rect x=".5" y=".5" width="${l - 1}" height="${w - 1}" rx="3.6" fill="none" stroke="${contorno}" stroke-width="1"/></svg>`;
}

/** Vista lateral (frente a la derecha). */
export function svgLateral(ap: Apariencia, colorRuta: string): string {
  const { cuerpo, franja } = colores(ap, colorRuta);
  const largo = ap.tipo === 'BUS' ? 190 : ap.tipo === 'CUSTER' ? 160 : 120;
  const alto = ap.tipo === 'BUS' ? 52 : ap.tipo === 'CUSTER' ? 46 : 42;
  const x0 = (200 - largo) / 2, xr = x0 + largo, y0 = 62 - alto;
  const id = `l${Math.random().toString(36).slice(2, 8)}`;
  const pintura =
    ap.pintura === 'FRANJA'
      ? `<rect x="${x0}" y="${y0 + alto * 0.62}" width="${largo}" height="${alto * 0.16}" fill="${franja}"/>`
      : ap.pintura === 'DOS_TONOS'
        ? `<rect x="${x0}" y="${y0 + alto * 0.55}" width="${largo}" height="${alto}" fill="${franja}"/>`
        : '';
  const n = ap.tipo === 'BUS' ? 6 : ap.tipo === 'CUSTER' ? 5 : 3;
  const paso = (largo - 58) / n;
  const ventanas = Array.from({ length: n }, (_, i) =>
    `<rect x="${x0 + 10 + i * paso}" y="${y0 + 7}" width="${paso - 5}" height="${alto * 0.34}" rx="2.5" fill="#bcd6ea" stroke="#10111a" stroke-width="1"/>`).join('');
  const rueda = (cx: number) => `<circle cx="${cx}" cy="64" r="8.5" fill="#1b1d27"/><circle cx="${cx}" cy="64" r="3.6" fill="#9aa0b4"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 76" role="img" aria-label="Vista lateral">
    <defs><clipPath id="${id}"><rect x="${x0}" y="${y0}" width="${largo}" height="${alto}" rx="9"/></clipPath></defs>
    <ellipse cx="100" cy="72" rx="92" ry="3" fill="#000" opacity=".18"/>
    <g clip-path="url(#${id})"><rect x="${x0}" y="${y0}" width="${largo}" height="${alto}" fill="${cuerpo}"/>${pintura}</g>
    <rect x="${x0}" y="${y0}" width="${largo}" height="${alto}" rx="9" fill="none" stroke="#10111a" stroke-width="1.6"/>
    ${ventanas}
    <path d="M${xr - 42} ${y0 + 7} h30 q6 0 6 6 v${alto * 0.34 - 6} h-36z" fill="#bcd6ea" stroke="#10111a" stroke-width="1"/>
    <rect x="${xr - 4}" y="${y0 + alto - 12}" width="4" height="6" rx="1.5" fill="#ffe28a"/>
    ${rueda(x0 + 34)}${rueda(xr - 36)}</svg>`;
}

/** Vista de frente: aqui se lee el cartel y el numero de linea. */
export function svgFrontal(ap: Apariencia, colorRuta: string, linea: string): string {
  const { cuerpo, franja } = colores(ap, colorRuta);
  const w = ap.tipo === 'BUS' ? 96 : ap.tipo === 'CUSTER' ? 88 : 80;
  const h = ap.tipo === 'BUS' ? 82 : ap.tipo === 'CUSTER' ? 74 : 68;
  const x0 = 60 - w / 2, y0 = 86 - h;
  const id = `f${Math.random().toString(36).slice(2, 8)}`;
  const pintura =
    ap.pintura === 'FRANJA'
      ? `<rect x="${x0}" y="${y0 + h * 0.66}" width="${w}" height="${h * 0.12}" fill="${franja}"/>`
      : ap.pintura === 'DOS_TONOS'
        ? `<rect x="${x0}" y="${y0 + h * 0.6}" width="${w}" height="${h}" fill="${franja}"/>`
        : '';
  const cartel = (ap.cartel ?? '').slice(0, 14);
  const nl = (ap.numeroLinea || linea || '').slice(0, 5);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 96" role="img" aria-label="Vista frontal">
    <defs><clipPath id="${id}"><rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="10"/></clipPath></defs>
    <ellipse cx="60" cy="92" rx="48" ry="3" fill="#000" opacity=".18"/>
    <g clip-path="url(#${id})"><rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${cuerpo}"/>${pintura}</g>
    <rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="10" fill="none" stroke="#10111a" stroke-width="1.6"/>
    <rect x="${x0 + 6}" y="${y0 + 14}" width="${w - 12}" height="${h * 0.38}" rx="5" fill="#bcd6ea" stroke="#10111a" stroke-width="1"/>
    <rect x="${x0 + 10}" y="${y0 + 4}" width="${w - 20}" height="12" rx="3" fill="#10111a"/>
    <text x="${x0 + 14}" y="${y0 + 13}" font-family="system-ui,sans-serif" font-size="8" font-weight="800" fill="#ffd166">${esc(nl)}</text>
    <text x="${60 + (nl ? 6 : 0)}" y="${y0 + 13}" font-family="system-ui,sans-serif" font-size="7.5" font-weight="700" fill="#ffd166" text-anchor="middle">${esc(cartel)}</text>
    <rect x="${x0 + 8}" y="${y0 + h - 17}" width="9" height="6" rx="2" fill="#ffe28a"/><rect x="${x0 + w - 17}" y="${y0 + h - 17}" width="9" height="6" rx="2" fill="#ffe28a"/>
    <rect x="${60 - 14}" y="${y0 + h - 16}" width="28" height="7" rx="2" fill="#10111a" opacity=".55"/>
    <rect x="${x0 - 4}" y="${y0 + h - 8}" width="12" height="9" rx="2" fill="#1b1d27"/><rect x="${x0 + w - 8}" y="${y0 + h - 8}" width="12" height="9" rx="2" fill="#1b1d27"/></svg>`;
}

export function esc(t: string): string {
  return t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

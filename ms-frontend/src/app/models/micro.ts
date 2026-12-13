import { Apariencia } from '../vehiculo/vehiculo';
import { Ruta } from './ruta';

export type EstadoMicro = 'OPERATIVO' | 'MANTENIMIENTO' | 'BAJA';

export interface Micro {
  id?: number;
  placa: string;
  empresaId: number;
  empresa?: string;          // nombre, lo devuelve ms-flota-service
  capacidad: number;
  estado: EstadoMicro;
  rutaId?: number | null;
  ruta?: Ruta;               // llega desde ms-rutas-service por Feign
  apariencia?: Apariencia;   // como se dibuja en el mapa
  tipo?: Apariencia['tipo'];
  pintura?: Apariencia['pintura'];
  colorCarroceria?: string | null;
  colorFranja?: string | null;
  cartel?: string | null;
  numeroLinea?: string | null;
}

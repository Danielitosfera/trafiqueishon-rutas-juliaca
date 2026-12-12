import { Ruta } from './ruta';

export interface Micro {
  id?: number;
  placa: string;
  empresa: string;
  capacidad: number;
  rutaId: number;
  ruta?: Ruta; // llega desde ms-catalogo-service por Feign
}

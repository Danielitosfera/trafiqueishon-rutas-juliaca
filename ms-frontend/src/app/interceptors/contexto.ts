import { HttpContext, HttpContextToken } from '@angular/common/http';

/** Consultas de segundo plano (mapa en vivo): sin banner "Cargando…", sin toast de error y sin log por cada una. */
export const SILENCIOSO = new HttpContextToken<boolean>(() => false);
export const silencioso = () => new HttpContext().set(SILENCIOSO, true);

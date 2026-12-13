import { Injectable, effect, signal } from '@angular/core';

/**
 * - trafiqueishon: como la web de TrafiTrack (mapa azul marino con panel blanco). Es el de por defecto.
 * - oscuro: todo oscuro. - claro: todo claro (mapa incluido).
 */
export type Tema = 'trafiqueishon' | 'oscuro' | 'claro';
const ORDEN: Tema[] = ['trafiqueishon', 'oscuro', 'claro'];
export const NOMBRE_TEMA: Record<Tema, string> = { trafiqueishon: 'Clásico', oscuro: 'Oscuro', claro: 'Claro' };

@Injectable({ providedIn: 'root' })
export class TemaService {
  readonly tema = signal<Tema>(this.inicial());

  constructor() {
    effect(() => {
      document.documentElement.dataset['tema'] = this.tema();
      try { localStorage.setItem('tema', this.tema()); } catch { /* modo privado */ }
    });
  }

  /** El mapa se pinta oscuro en "clasico" y "oscuro"; claro solo en "claro". */
  mapaOscuro(): boolean { return this.tema() !== 'claro'; }

  siguiente(): Tema { return ORDEN[(ORDEN.indexOf(this.tema()) + 1) % ORDEN.length]; }

  alternar(): void { this.tema.set(this.siguiente()); }

  private inicial(): Tema {
    try {
      const g = localStorage.getItem('tema') as Tema | null;
      if (g && ORDEN.includes(g)) return g;
    } catch { /* sin almacenamiento */ }
    return 'trafiqueishon';
  }
}

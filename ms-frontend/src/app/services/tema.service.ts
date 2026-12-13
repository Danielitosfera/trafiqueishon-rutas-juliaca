import { Injectable, effect, signal } from '@angular/core';

export type Tema = 'oscuro' | 'claro';

/** Tema de la aplicacion (como en TrafiTrack: modo oscuro y modo claro). Se recuerda en el navegador. */
@Injectable({ providedIn: 'root' })
export class TemaService {
  readonly tema = signal<Tema>(this.inicial());

  constructor() {
    effect(() => {
      document.documentElement.dataset['tema'] = this.tema();
      try { localStorage.setItem('tema', this.tema()); } catch { /* modo privado */ }
    });
  }

  alternar(): void {
    this.tema.update(t => (t === 'oscuro' ? 'claro' : 'oscuro'));
  }

  private inicial(): Tema {
    try {
      const guardado = localStorage.getItem('tema');
      if (guardado === 'claro' || guardado === 'oscuro') return guardado;
    } catch { /* sin almacenamiento */ }
    return 'oscuro';
  }
}

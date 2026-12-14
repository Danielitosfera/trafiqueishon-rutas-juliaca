import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { LoadingService } from './services/loading.service';
import { NOMBRE_TEMA, TemaService } from './services/tema.service';
import { AuthService } from './services/auth.service';
import { NotificacionService } from './services/notificacion.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly temaService = inject(TemaService);
  protected readonly nombreTema = NOMBRE_TEMA;
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), map(e => (e as NavigationEnd).urlAfterRedirects)),
    { initialValue: this.router.url });
  /** En el mapa no hay barra superior: el menu va dentro del panel flotante, como en TrafiTrack. */
  protected readonly enMapa = computed(() => this.url().startsWith('/mapa') || this.url() === '/' || this.url().startsWith('/ingresar') || /^\/chofer(\?|$)/.test(this.url()));
  protected readonly auth = inject(AuthService);
  protected readonly loading = inject(LoadingService);
  protected readonly notificacion = inject(NotificacionService);
}

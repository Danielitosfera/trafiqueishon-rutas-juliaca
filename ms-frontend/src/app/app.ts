import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { LoadingService } from './services/loading.service';
import { TemaService } from './services/tema.service';
import { NotificacionService } from './services/notificacion.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly temaService = inject(TemaService);
  protected readonly loading = inject(LoadingService);
  protected readonly notificacion = inject(NotificacionService);
}

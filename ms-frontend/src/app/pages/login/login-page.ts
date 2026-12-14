import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { PasajeroService } from '../../services/pasajero.service';

type Modo = 'pasajero' | 'chofer' | 'admin';

@Component({
  selector: 'app-login-page',
  imports: [FormsModule, RouterLink],
  templateUrl: './login-page.html',
  styleUrl: './login-page.css'
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly pasajero = inject(PasajeroService);
  readonly modo = signal<Modo>('pasajero');
  readonly enviando = signal(false);
  readonly error = signal('');
  usuario = '';
  clave = '';
  codigo = '';

  elegir(m: Modo): void { this.modo.set(m); this.error.set(''); }

  entrarAdmin(): void {
    this.enviar(this.auth.loginAdmin(this.usuario.trim(), this.clave), '/admin');
  }

  entrarChofer(): void {
    this.enviar(this.auth.loginChofer(this.codigo.trim()), '/chofer');
  }

  private enviar(obs: ReturnType<AuthService['loginAdmin']>, destino: string): void {
    this.enviando.set(true);
    this.error.set('');
    obs.subscribe({
      next: () => { this.enviando.set(false); this.clave = ''; this.router.navigateByUrl(destino); },
      error: e => {
        this.enviando.set(false);
        this.error.set(e.status === 401 ? 'Usuario, clave o código incorrectos.'
          : e.status === 429 ? (e.error?.error ?? 'Demasiados intentos. Espere unos minutos.')
          : e.status === 0 ? 'No hay conexión con el servidor.' : 'No se pudo iniciar sesión.');
      }
    });
  }
}

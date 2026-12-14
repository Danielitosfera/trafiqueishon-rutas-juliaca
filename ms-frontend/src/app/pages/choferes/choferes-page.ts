import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../environments/environment';
import { NotificacionService } from '../../services/notificacion.service';

interface Codigo { codigo: string; nombre: string; emitido: string; }

/** El administrador emite y revoca los codigos de acceso de los choferes. */
@Component({ selector: 'app-choferes-page', imports: [FormsModule], templateUrl: './choferes-page.html' })
export class ChoferesPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly aviso = inject(NotificacionService);
  private readonly url = `${environment.apiUrl}/auth/codigos`;
  readonly codigos = signal<Codigo[]>([]);
  nombre = '';

  ngOnInit(): void { this.cargar(); }

  cargar(): void { this.http.get<Codigo[]>(this.url).subscribe(c => this.codigos.set(c)); }

  emitir(): void {
    this.http.post<Codigo>(this.url, { nombre: this.nombre }).subscribe(c => {
      this.nombre = '';
      this.aviso.exito(`Código para ${c.nombre}: ${c.codigo}`);
      this.cargar();
    });
  }

  revocar(c: Codigo): void {
    if (!confirm(`¿Quitar el acceso de ${c.nombre}? Su sesión se cierra de inmediato.`)) return;
    this.http.delete(`${this.url}/${c.codigo}`).subscribe(() => { this.aviso.exito('Acceso revocado'); this.cargar(); });
  }
}

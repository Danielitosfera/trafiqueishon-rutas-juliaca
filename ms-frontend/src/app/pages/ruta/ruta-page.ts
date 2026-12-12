import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Ruta } from '../../models/ruta';
import { RutaService } from '../../services/ruta.service';
import { NotificacionService } from '../../services/notificacion.service';

@Component({
  selector: 'app-ruta-page',
  imports: [ReactiveFormsModule],
  templateUrl: './ruta-page.html'
})
export class RutaPage implements OnInit {
  private readonly service = inject(RutaService);
  private readonly notificacion = inject(NotificacionService);
  private readonly fb = inject(FormBuilder);

  readonly rutas = signal<Ruta[]>([]);
  readonly editandoId = signal<number | null>(null);

  readonly form = this.fb.nonNullable.group({
    codigo: ['', [Validators.required, Validators.maxLength(20)]],
    nombre: ['', [Validators.required, Validators.maxLength(150)]],
    color: ['#2563eb', [Validators.pattern(/^#[0-9a-fA-F]{6}$/)]]
  });

  ngOnInit(): void {
    this.listar();
  }

  listar(): void {
    this.service.listar().subscribe({
      next: data => this.rutas.set(data),
      error: () => this.rutas.set([]) // el aviso lo muestra errorInterceptor
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const ruta: Ruta = this.form.getRawValue();
    const id = this.editandoId();
    const peticion = id ? this.service.actualizar(id, ruta) : this.service.guardar(ruta);

    peticion.subscribe({
      next: () => {
        this.notificacion.exito(id ? 'Ruta actualizada' : 'Ruta registrada');
        this.cancelar();
        this.listar();
      },
      error: () => {}
    });
  }

  editar(ruta: Ruta): void {
    this.editandoId.set(ruta.id ?? null);
    this.form.setValue({ codigo: ruta.codigo, nombre: ruta.nombre, color: ruta.color ?? '#2563eb' });
  }

  eliminar(ruta: Ruta): void {
    if (!ruta.id || !confirm(`¿Eliminar la ruta "${ruta.codigo}"? Se borran también su trazado y sus paraderos asignados.`)) {
      return;
    }
    this.service.eliminar(ruta.id).subscribe({
      next: () => {
        this.notificacion.exito('Ruta eliminada');
        this.listar();
      },
      error: () => {}
    });
  }

  cancelar(): void {
    this.editandoId.set(null);
    this.form.reset({ codigo: '', nombre: '', color: '#2563eb' });
  }
}

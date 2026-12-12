import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Ruta } from '../../models/ruta';
import { Micro } from '../../models/micro';
import { RutaService } from '../../services/ruta.service';
import { MicroService } from '../../services/micro.service';
import { NotificacionService } from '../../services/notificacion.service';

@Component({
  selector: 'app-micro-page',
  imports: [ReactiveFormsModule],
  templateUrl: './micro-page.html'
})
export class MicroPage implements OnInit {
  private readonly service = inject(MicroService);
  private readonly rutaService = inject(RutaService);
  private readonly notificacion = inject(NotificacionService);
  private readonly fb = inject(FormBuilder);

  readonly micros = signal<Micro[]>([]);
  readonly rutas = signal<Ruta[]>([]);
  readonly editandoId = signal<number | null>(null);

  readonly form = this.fb.nonNullable.group({
    placa: ['', [Validators.required, Validators.maxLength(10)]],
    empresa: ['', [Validators.required, Validators.maxLength(100)]],
    capacidad: [20, [Validators.required, Validators.min(1)]],
    rutaId: [0, [Validators.required, Validators.min(1)]]
  });

  ngOnInit(): void {
    this.listar();
    this.rutaService.listar().subscribe({
      next: data => this.rutas.set(data),
      error: () => this.rutas.set([])
    });
  }

  listar(): void {
    this.service.listar().subscribe({
      next: data => this.micros.set(data),
      error: () => this.micros.set([])
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const micro: Micro = this.form.getRawValue();
    const id = this.editandoId();
    const peticion = id ? this.service.actualizar(id, micro) : this.service.guardar(micro);

    peticion.subscribe({
      next: () => {
        this.notificacion.exito(id ? 'Micro actualizado' : 'Micro registrado');
        this.cancelar();
        this.listar();
      },
      error: () => {}
    });
  }

  editar(micro: Micro): void {
    this.editandoId.set(micro.id ?? null);
    this.form.setValue({
      placa: micro.placa,
      empresa: micro.empresa,
      capacidad: micro.capacidad,
      rutaId: micro.rutaId
    });
  }

  eliminar(micro: Micro): void {
    if (!micro.id || !confirm(`¿Eliminar el micro "${micro.placa}"?`)) {
      return;
    }
    this.service.eliminar(micro.id).subscribe({
      next: () => {
        this.notificacion.exito('Micro eliminado');
        this.listar();
      },
      error: () => {}
    });
  }

  cancelar(): void {
    this.editandoId.set(null);
    this.form.reset();
  }
}

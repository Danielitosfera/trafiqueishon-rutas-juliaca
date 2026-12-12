import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Empresa } from '../../models/empresa';
import { EstadoMicro, Micro } from '../../models/micro';
import { Ruta } from '../../models/ruta';
import { EmpresaService } from '../../services/empresa.service';
import { MicroService } from '../../services/micro.service';
import { RutaService } from '../../services/ruta.service';
import { NotificacionService } from '../../services/notificacion.service';

@Component({
  selector: 'app-micro-page',
  imports: [ReactiveFormsModule],
  templateUrl: './micro-page.html'
})
export class MicroPage implements OnInit {
  private readonly service = inject(MicroService);
  private readonly empresaService = inject(EmpresaService);
  private readonly rutaService = inject(RutaService);
  private readonly notificacion = inject(NotificacionService);
  private readonly fb = inject(FormBuilder);

  readonly micros = signal<Micro[]>([]);
  readonly empresas = signal<Empresa[]>([]);
  readonly rutas = signal<Ruta[]>([]);
  readonly estados: EstadoMicro[] = ['OPERATIVO', 'MANTENIMIENTO', 'BAJA'];
  readonly editandoId = signal<number | null>(null);

  readonly form = this.fb.nonNullable.group({
    placa: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9-]{6,10}$/)]],
    empresaId: [0, [Validators.required, Validators.min(1)]],
    capacidad: [30, [Validators.required, Validators.min(1), Validators.max(120)]],
    estado: ['OPERATIVO' as EstadoMicro, [Validators.required]],
    rutaId: [0]   // 0 = sin ruta asignada
  });

  ngOnInit(): void {
    this.listar();
    this.empresaService.listar().subscribe({ next: d => this.empresas.set(d), error: () => this.empresas.set([]) });
    this.rutaService.listar().subscribe({ next: d => this.rutas.set(d), error: () => this.rutas.set([]) });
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
    const v = this.form.getRawValue();
    const micro: Micro = { ...v, rutaId: v.rutaId || null };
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

  editar(m: Micro): void {
    this.editandoId.set(m.id ?? null);
    this.form.setValue({
      placa: m.placa,
      empresaId: m.empresaId,
      capacidad: m.capacidad,
      estado: m.estado,
      rutaId: m.rutaId ?? 0
    });
  }

  eliminar(m: Micro): void {
    if (!m.id || !confirm(`¿Eliminar el micro "${m.placa}"?`)) {
      return;
    }
    this.service.eliminar(m.id).subscribe({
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

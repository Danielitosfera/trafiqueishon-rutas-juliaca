import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Empresa } from '../../models/empresa';
import { EmpresaService } from '../../services/empresa.service';
import { NotificacionService } from '../../services/notificacion.service';

@Component({
  selector: 'app-empresa-page',
  imports: [ReactiveFormsModule],
  templateUrl: './empresa-page.html'
})
export class EmpresaPage implements OnInit {
  private readonly service = inject(EmpresaService);
  private readonly notificacion = inject(NotificacionService);
  private readonly fb = inject(FormBuilder);

  readonly empresas = signal<Empresa[]>([]);
  readonly editandoId = signal<number | null>(null);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(120)]],
    ruc: ['', [Validators.required, Validators.pattern(/^\d{11}$/)]],
    telefono: ['']
  });

  ngOnInit(): void {
    this.listar();
  }

  listar(): void {
    this.service.listar().subscribe({
      next: data => this.empresas.set(data),
      error: () => this.empresas.set([])
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const empresa: Empresa = this.form.getRawValue();
    const id = this.editandoId();
    const peticion = id ? this.service.actualizar(id, empresa) : this.service.guardar(empresa);

    peticion.subscribe({
      next: () => {
        this.notificacion.exito(id ? 'Empresa actualizada' : 'Empresa registrada');
        this.cancelar();
        this.listar();
      },
      error: () => {}
    });
  }

  editar(e: Empresa): void {
    this.editandoId.set(e.id ?? null);
    this.form.setValue({ nombre: e.nombre, ruc: e.ruc, telefono: e.telefono ?? '' });
  }

  eliminar(e: Empresa): void {
    if (!e.id || !confirm(`¿Eliminar la empresa "${e.nombre}"?`)) {
      return;
    }
    this.service.eliminar(e.id).subscribe({
      next: () => {
        this.notificacion.exito('Empresa eliminada');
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

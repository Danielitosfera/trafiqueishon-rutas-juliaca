import { Component, OnInit, inject, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Empresa } from '../../models/empresa';
import { EstadoMicro, Micro } from '../../models/micro';
import { Ruta } from '../../models/ruta';
import { EmpresaService } from '../../services/empresa.service';
import { MicroService } from '../../services/micro.service';
import { RutaService } from '../../services/ruta.service';
import { NotificacionService } from '../../services/notificacion.service';
import { Apariencia, PALETA, PINTURAS, TIPOS, Pintura, TipoVehiculo, colorSeguro, svgFrontal, svgLateral, svgSuperior } from '../../vehiculo/vehiculo';

@Component({
  selector: 'app-micro-page',
  imports: [ReactiveFormsModule],
  templateUrl: './micro-page.html',
  styleUrl: './micro-page.css'
})
export class MicroPage implements OnInit {
  private readonly service = inject(MicroService);
  private readonly empresaService = inject(EmpresaService);
  private readonly rutaService = inject(RutaService);
  private readonly notificacion = inject(NotificacionService);
  private readonly fb = inject(FormBuilder);
  private readonly sanitizer = inject(DomSanitizer);

  readonly tipos = TIPOS;
  readonly pinturas = PINTURAS;
  readonly paleta = PALETA;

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
    rutaId: [0],   // 0 = sin ruta asignada
    // apariencia en el mapa
    tipo: ['BUS' as TipoVehiculo],
    pintura: ['COMPLETO' as Pintura],
    colorCarroceria: ['#f5f5f5', [Validators.pattern(/^#[0-9a-fA-F]{6}$/)]],
    colorDeRuta: [false],        // true = usar el color de la ruta como carroceria
    colorFranja: ['#e63946', [Validators.pattern(/^#[0-9a-fA-F]{6}$/)]],
    cartel: ['', [Validators.maxLength(24)]],
    numeroLinea: ['', [Validators.maxLength(6)]]
  });

  /** Apariencia que se esta editando (alimenta la vista previa en vivo). */
  apariencia(): Apariencia {
    const v = this.form.getRawValue();
    return {
      tipo: v.tipo, pintura: v.pintura,
      colorCarroceria: v.colorDeRuta ? null : v.colorCarroceria,
      colorFranja: v.pintura === 'COMPLETO' ? null : v.colorFranja,
      cartel: v.cartel, numeroLinea: v.numeroLinea
    };
  }

  /** Color de la ruta elegida en el formulario (la carroceria lo usa si no hay color propio). */
  colorRuta(rutaId?: number | null, ruta?: { color?: string }): string {
    return colorSeguro(ruta?.color ?? this.rutas().find(r => r.id === (rutaId ?? this.form.getRawValue().rutaId))?.color, '#4363d8');
  }

  codigoRuta(): string {
    return this.rutas().find(r => r.id === this.form.getRawValue().rutaId)?.codigo ?? '';
  }

  /** SVG propio, generado aqui con colores validados y texto escapado: seguro de insertar. */
  html(svg: string): SafeHtml { return this.sanitizer.bypassSecurityTrustHtml(svg); }
  lateral = (a: Apariencia, c: string) => this.html(svgLateral(a, c));
  frontal = (a: Apariencia, c: string, l: string) => this.html(svgFrontal(a, c, l));
  superior = (a: Apariencia, c: string) => this.html(svgSuperior(a, c, 90, 3.2, '#e8ecff'));
  superiorChico = (a: Apariencia, c: string) => this.html(svgSuperior(a, c, 90, 1, '#e8ecff'));

  poner<K extends keyof ReturnType<typeof this.form.getRawValue>>(campo: K, valor: ReturnType<typeof this.form.getRawValue>[K]): void {
    this.form.patchValue({ [campo]: valor } as never);
  }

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
    const ap = this.apariencia();
    const { colorDeRuta, ...resto } = v;
    const micro: Micro = {
      ...resto, rutaId: v.rutaId || null,
      colorCarroceria: ap.colorCarroceria ?? null, colorFranja: ap.colorFranja ?? null,
      cartel: v.cartel.trim() || null, numeroLinea: v.numeroLinea.trim() || null
    };
    void colorDeRuta;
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
      rutaId: m.rutaId ?? 0,
      tipo: m.apariencia?.tipo ?? 'BUS',
      pintura: m.apariencia?.pintura ?? 'COMPLETO',
      colorCarroceria: m.apariencia?.colorCarroceria ?? '#f5f5f5',
      colorDeRuta: !m.apariencia?.colorCarroceria,
      colorFranja: m.apariencia?.colorFranja ?? '#e63946',
      cartel: m.apariencia?.cartel ?? '',
      numeroLinea: m.apariencia?.numeroLinea ?? ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    this.form.patchValue({ capacidad: 30, estado: 'OPERATIVO', tipo: 'BUS', pintura: 'COMPLETO', colorCarroceria: '#f5f5f5', colorFranja: '#e63946' });
  }
}

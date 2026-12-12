import { Routes } from '@angular/router';
import { RutaPage } from './pages/ruta/ruta-page';
import { EmpresaPage } from './pages/empresa/empresa-page';
import { MicroPage } from './pages/micro/micro-page';

export const routes: Routes = [
  { path: 'rutas', component: RutaPage },
  { path: 'empresas', component: EmpresaPage },
  { path: 'micros', component: MicroPage },
  { path: '', redirectTo: 'rutas', pathMatch: 'full' },
  { path: '**', redirectTo: 'rutas' }
];

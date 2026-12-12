import { Routes } from '@angular/router';
import { RutaPage } from './pages/ruta/ruta-page';
import { MicroPage } from './pages/micro/micro-page';

export const routes: Routes = [
  { path: 'rutas', component: RutaPage },
  { path: 'micros', component: MicroPage },
  { path: '', redirectTo: 'rutas', pathMatch: 'full' },
  { path: '**', redirectTo: 'rutas' }
];

import { Routes } from '@angular/router';
import { MapaPage } from './pages/mapa/mapa-page';
import { RutaPage } from './pages/ruta/ruta-page';
import { EmpresaPage } from './pages/empresa/empresa-page';
import { MicroPage } from './pages/micro/micro-page';

export const routes: Routes = [
  { path: 'mapa', component: MapaPage },
  { path: 'rutas', component: RutaPage },
  { path: 'empresas', component: EmpresaPage },
  { path: 'micros', component: MicroPage },
  { path: '', redirectTo: 'mapa', pathMatch: 'full' },
  { path: '**', redirectTo: 'mapa' }
];

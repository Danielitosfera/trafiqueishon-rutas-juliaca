import { Routes } from '@angular/router';
import { MapaPage } from './pages/mapa/mapa-page';
import { RutaPage } from './pages/ruta/ruta-page';
import { EmpresaPage } from './pages/empresa/empresa-page';
import { MicroPage } from './pages/micro/micro-page';
import { LoginPage } from './pages/login/login-page';
import { ChoferPage } from './pages/chofer/chofer-page';
import { ChoferesPage } from './pages/choferes/choferes-page';
import { exigirRol } from './guards/rol.guard';

export const routes: Routes = [
  { path: 'mapa', component: MapaPage },
  { path: 'ingresar', component: LoginPage },
  { path: 'chofer', component: ChoferPage, canActivate: [exigirRol('CHOFER', 'ADMIN')] },
  { path: 'admin', redirectTo: 'rutas', pathMatch: 'full' },
  { path: 'rutas', component: RutaPage, canActivate: [exigirRol('ADMIN')] },
  { path: 'empresas', component: EmpresaPage, canActivate: [exigirRol('ADMIN')] },
  { path: 'micros', component: MicroPage, canActivate: [exigirRol('ADMIN')] },
  { path: 'choferes', component: ChoferesPage, canActivate: [exigirRol('ADMIN')] },
  { path: '', redirectTo: 'mapa', pathMatch: 'full' },
  { path: '**', redirectTo: 'mapa' }
];

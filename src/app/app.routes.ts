import { Routes } from '@angular/router';

import { AuthGuard } from '../core/guards/auth.guard';

import { AuthLayoutComponent } from '../core/layouts/auth-layout.component';
import { MainLayoutComponent } from '../core/layouts/main-layout.component';

import { LoginComponent } from './modules/auth/pages/login/login.component';
import { HomeComponent } from './modules/home/pages/home/home';

import { Dashboard as AdminDashboardComponent }
  from './modules/administration/dashboard/dashboard';

import { Menus }
  from './modules/administration/menus/menus';

import { Permissions }
  from './modules/administration/permissions/permissions';

import { Roles }
  from './modules/administration/roles/roles';

import { Users }
  from './modules/administration/users/users';


export const routes: Routes = [

  // =====================================================
  // LOGIN
  // =====================================================

  {
    path: 'auth',

    component: AuthLayoutComponent,

    children: [

      {
        path: 'login',
        component: LoginComponent
      },

      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full'
      }

    ]
  },


  // =====================================================
  // APLICACIÓN PROTEGIDA
  // =====================================================

  {
    path: '',

    component: MainLayoutComponent,

    canActivate: [AuthGuard],

    children: [

      // -------------------------------------------------
      // REDIRECCIÓN PRINCIPAL
      // -------------------------------------------------

      {
        path: '',
        redirectTo: 'administracion',
        pathMatch: 'full'
      },


      // -------------------------------------------------
      // HOME
      // -------------------------------------------------

      {
        path: 'home',
        component: HomeComponent
      },


      // =================================================
      // ADMINISTRACIÓN
      // =================================================

      {
        path: 'administracion',

        children: [

          // /administracion

          {
            path: '',
            component: AdminDashboardComponent
          },


          // /administracion/usuarios

          {
            path: 'usuarios',
            component: Users
          },


          // /administracion/roles

          {
            path: 'roles',
            component: Roles
          },


          // /administracion/permisos

          {
            path: 'permisos',
            component: Permissions
          },


          // /administracion/menus

          {
            path: 'menus',
            component: Menus
          }

        ]
      }

    ]
  },


  // =====================================================
  // RUTA DESCONOCIDA
  // =====================================================

  {
    path: '**',
    redirectTo: 'auth/login'
  }

];
import { Routes } from '@angular/router';
import { AuthGuard } from '../core/guards/auth.guard';
import { AuthLayoutComponent } from '../core/layouts/auth-layout.component';
import { MainLayoutComponent } from '../core/layouts/main-layout.component';
import { LoginComponent } from './modules/auth/pages/login/login.component';
import { HomeComponent } from './modules/home/pages/home/home';
import { Dashboard as AdminDashboardComponent } from './modules/administration/dashboard/dashboard';
import { Menus } from './modules/administration/menus/menus';
import { Permissions } from './modules/administration/permissions/permissions';
import { Roles } from './modules/administration/roles/roles';
import { Users } from './modules/administration/users/users';
import { Maestros } from './modules/maestros/pages/maestros/maestros';
import { MateriaPrima } from './modules/maestros/pages/materia-prima/materia-prima';
import { Proveedores } from './modules/maestros/pages/proveedores/proveedores';
import { Productos } from './modules/maestros/pages/productos/productos';
import { LugarAreaComponent } from './modules/maestros/pages/lugar-area/lugar-area';
import { VehiculosComponent } from './modules/maestros/pages/vehiculos/vehiculos';
import { Recepciones } from './modules/recepcion/pages/recepciones/recepciones';
import { RecepcionDetalle } from './modules/recepcion/pages/recepcion-detalle/recepcion-detalle';
import { PermissionGuard } from './core/guards/permission.guard';
import { Bodega } from './modules/maestros/pages/bodegas/bodegas';
import { CategoriaProductos } from './modules/maestros/pages/categoria-productos/categoria-productos';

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
          },


        ]
      },

      {
        path: 'maestros',
        children: [

          {
            path: '',
            component: Maestros
          },

          {
            path: 'materia-prima',
            component: MateriaPrima
          },

          {
            path: 'proveedores',
            component: Proveedores
          },

          {
            path: 'productos',
            component: Productos
          },

          {
            path: 'categoria-productos',
            component: CategoriaProductos
          },

          {
            path: 'lugar-area',
            component: LugarAreaComponent
          },

          {
            path: 'vehiculos',
            component: VehiculosComponent
          },

          {
            path: 'bodegas',
            component: Bodega
          },

        ]
      },

      {
        path: 'recepcion',
        canActivate: [PermissionGuard],
        data: { permission: 'Recepcion.Ver' },
        children: [
          { path: '', component: Recepciones },
          { path: ':id', component: RecepcionDetalle }
        ]
      },

      {
        path: 'calidad',
        canActivate: [PermissionGuard],
        data: { permission: 'calidad.ver' },
        children: [
          { path: '', redirectTo: 'configuracion', pathMatch: 'full' },
          {
            path: 'configuracion',
            loadComponent: () => import('./modules/calidad/pages/configuracion-calidad/configuracion-calidad.component')
              .then(m => m.ConfiguracionCalidadComponent)
          },
          { path: 'maestros', redirectTo: 'configuracion', pathMatch: 'full' },
          {
            path: 'formatos',
            loadComponent: () => import('./modules/calidad/pages/formatos-calidad/formatos-calidad.component')
              .then(m => m.FormatosCalidadComponent)
          },
          {
            path: 'formatos/:id',
            loadComponent: () => import('./modules/calidad/pages/formato-detalle/formato-detalle.component')
              .then(m => m.FormatoDetalleComponent)
          },
          {
            path: 'formatos/:formatoId/versiones/:versionId',
            loadComponent: () => import('./modules/calidad/pages/version-editor/version-editor.component')
              .then(m => m.VersionEditorComponent)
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

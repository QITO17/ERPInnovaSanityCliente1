import { Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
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
        component: LoginComponent,
      },

      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full',
      },
    ],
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
        redirectTo: 'home',
        pathMatch: 'full',
      },

      // -------------------------------------------------
      // HOME
      // -------------------------------------------------

      {
        path: 'home',
        component: HomeComponent,
      },

      {
        path: 'manuales',
        loadComponent: () => import('./modules/manuales/manuales').then((m) => m.Manuales),
        title: 'Manuales y ayuda | El Príncipe',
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
            canActivate: [PermissionGuard],
            data: {
              anyPermissions: [
                'Cargos.Ver',
                'Terceros.Ver',
                'Proveedores.Ver',
                'MateriasPrimas.Ver',
                'Productos.Ver',
                'CategoriaProducto.Ver',
                'Vehiculos.Ver',
                'Bodegas.Ver',
              ],
            },
            loadComponent: () =>
              import('./modules/administration/dashboard/dashboard').then((m) => m.Dashboard),
          },

          // /administracion/usuarios

          {
            path: 'usuarios',
            canActivate: [PermissionGuard],
            data: { permission: 'Usuarios.Ver' },
            loadComponent: () =>
              import('./modules/administration/users/users').then((m) => m.Users),
          },

          // /administracion/roles

          {
            path: 'roles',
            canActivate: [PermissionGuard],
            data: { permission: 'Roles.Ver' },
            loadComponent: () =>
              import('./modules/administration/roles/roles').then((m) => m.Roles),
          },

          // /administracion/permisos

          {
            path: 'permisos',
            canActivate: [PermissionGuard],
            data: { permission: 'Permisos.Ver' },
            loadComponent: () =>
              import('./modules/administration/permissions/permissions').then((m) => m.Permissions),
          },

          // /administracion/menus

          {
            path: 'menus',
            canActivate: [PermissionGuard],
            data: { permission: 'Menus.Ver' },
            loadComponent: () =>
              import('./modules/administration/menus/menus').then((m) => m.Menus),
          },
        ],
      },

      {
        path: 'maestros',
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./modules/maestros/pages/maestros/maestros').then((m) => m.Maestros),
          },

          {
            path: 'materia-prima',
            canActivate: [PermissionGuard],
            data: { permission: 'MateriasPrimas.Ver' },
            loadComponent: () =>
              import('./modules/maestros/pages/materia-prima/materia-prima').then(
                (m) => m.MateriaPrima,
              ),
          },

          {
            path: 'terceros',
            canActivate: [PermissionGuard],
            data: { anyPermissions: ['Terceros.Ver', 'Proveedores.Ver'] },
            loadComponent: () =>
              import('./modules/maestros/pages/proveedores/proveedores').then((m) => m.Proveedores),
          },

          {
            path: 'proveedores',
            canActivate: [PermissionGuard],
            data: { permission: 'Proveedores.Ver' },
            loadComponent: () =>
              import('./modules/maestros/pages/proveedores/proveedores').then((m) => m.Proveedores),
          },

          {
            path: 'clientes',
            redirectTo: 'terceros',
            pathMatch: 'full',
          },

          {
            path: 'productos',
            canActivate: [PermissionGuard],
            data: { permission: 'Productos.Ver' },
            loadComponent: () =>
              import('./modules/maestros/pages/productos/productos').then((m) => m.Productos),
          },

          {
            path: 'categoria-productos',
            canActivate: [PermissionGuard],
            data: { permission: 'CategoriaProducto.Ver' },
            component: CategoriaProductos,
          },

          { path: 'lugar-area', redirectTo: '/maestros', pathMatch: 'full' },

          {
            path: 'vehiculos',
            canActivate: [PermissionGuard],
            data: { permission: 'Vehiculos.Ver' },
            loadComponent: () =>
              import('./modules/maestros/pages/vehiculos/vehiculos').then(
                (m) => m.VehiculosComponent,
              ),
          },

          {
            path: 'bodegas',
            canActivate: [PermissionGuard],
            data: { permission: 'Bodegas.Ver' },
            component: Bodega,
          },
        ],
      },

      {
        path: 'recepcion',
        canActivate: [PermissionGuard],
        data: { permission: 'Recepcion.Ver' },
        children: [
          { path: '', pathMatch: 'full', component: Recepciones },
          { path: ':id', component: RecepcionDetalle },
        ],
      },

      {
        path: 'cargos',
        canActivate: [PermissionGuard],
        loadComponent: () => import('./modules/maestros/pages/cargos/cargos').then((m) => m.Cargos),
        data: { permission: 'Cargos.Ver' },
      },

      {
        path: 'inventario',
        canActivate: [PermissionGuard],
        loadComponent: () => import('./modules/inventario/inventario').then((m) => m.Inventario),
        data: { permission: 'Inventario.Ver' },
      },

      {
        path: 'calidad',
        canActivate: [PermissionGuard],
        data: {
          anyPermissions: [
            'calidad.configuracion.ver',
            'calidad.formatos.ver',
            'inspecciones.ver',
            'acciones_correctivas.ver',
          ],
        },
        children: [
          { path: '', redirectTo: 'configuracion', pathMatch: 'full' },
          {
            path: 'configuracion',
            canActivate: [PermissionGuard],
            data: { permission: 'calidad.configuracion.ver' },
            loadComponent: () =>
              import('./modules/calidad/pages/configuracion-calidad/configuracion-calidad.component').then(
                (m) => m.ConfiguracionCalidadComponent,
              ),
          },
          { path: 'maestros', redirectTo: 'configuracion', pathMatch: 'full' },
          {
            path: 'formatos',
            canActivate: [PermissionGuard],
            data: { permission: 'calidad.formatos.ver' },
            loadComponent: () =>
              import('./modules/calidad/pages/formatos-calidad/formatos-calidad.component').then(
                (m) => m.FormatosCalidadComponent,
              ),
          },
          {
            path: 'formatos/:id',
            canActivate: [PermissionGuard],
            data: { permission: 'calidad.formatos.ver' },
            loadComponent: () =>
              import('./modules/calidad/pages/formato-detalle/formato-detalle.component').then(
                (m) => m.FormatoDetalleComponent,
              ),
          },
          {
            path: 'formatos/:formatoId/versiones/:versionId',
            canActivate: [PermissionGuard],
            data: { permission: 'calidad.formatos.ver' },
            loadComponent: () =>
              import('./modules/calidad/pages/version-editor/version-editor.component').then(
                (m) => m.VersionEditorComponent,
              ),
          },
          {
            path: 'inspecciones',
            canActivate: [PermissionGuard],
            data: { permission: 'inspecciones.ver' },
            loadComponent: () =>
              import('./modules/calidad/pages/inspecciones-calidad/inspecciones-calidad.component').then(
                (m) => m.InspeccionesCalidadComponent,
              ),
          },
          {
            path: 'inspecciones/:id',
            canActivate: [PermissionGuard],
            data: { permission: 'inspecciones.ver' },
            loadComponent: () =>
              import('./modules/calidad/pages/inspeccion-ejecucion/inspeccion-ejecucion.component').then(
                (m) => m.InspeccionEjecucionComponent,
              ),
          },
          {
            path: 'acciones-correctivas',
            canActivate: [PermissionGuard],
            data: { permission: 'acciones_correctivas.ver' },
            loadComponent: () =>
              import('./modules/calidad/pages/acciones-correctivas/acciones-correctivas.component').then(
                (m) => m.AccionesCorrectivasComponent,
              ),
          },
        ],
      },

      {
        path: 'produccion',
        children: [
          { path: '', redirectTo: 'formulas', pathMatch: 'full' },
          {
            path: 'formulas',
            canActivate: [PermissionGuard],
            data: { permission: 'produccion.formulas.ver' },
            loadComponent: () =>
              import('./modules/produccion/pages/formulas/formulas.component').then(
                (m) => m.FormulasProduccionComponent,
              ),
          },
          {
            path: 'ordenes',
            canActivate: [PermissionGuard],
            data: { permission: 'produccion.ver' },
            loadComponent: () =>
              import('./modules/produccion/pages/ordenes-produccion/ordenes-produccion.component').then(
                (m) => m.OrdenesProduccionComponent,
              ),
          },
          {
            path: 'control',
            canActivate: [PermissionGuard],
            data: { permission: 'produccion.control.ver' },
            loadComponent: () =>
              import('./modules/produccion/pages/control-produccion/control-produccion.component').then(
                (m) => m.ControlProduccionComponent,
              ),
          },
        ],
      },

      {
        path: 'ventas',
        children: [
          { path: '', redirectTo: 'pedidos', pathMatch: 'full' },
          {
            path: 'pedidos',
            canActivate: [PermissionGuard],
            data: { permission: 'ventas.pedidos.ver' },
            loadComponent: () =>
              import('./modules/ventas/pedidos/pedidos.component').then(
                (m) => m.PedidosVentaComponent,
              ),
          },
        ],
      },
      {
        path: 'reportes',
        children: [
          { path: '', redirectTo: 'trazabilidad-producto', pathMatch: 'full' },
          {
            path: 'trazabilidad-producto',
            canActivate: [PermissionGuard],
            data: { permission: 'reportes.trazabilidad.ver' },
            loadComponent: () =>
              import('./modules/reportes/trazabilidad/trazabilidad.component').then(
                (m) => m.TrazabilidadComponent,
              ),
          },
          {
            path: 'trazabilidad-calidad',
            canActivate: [PermissionGuard],
            data: { permission: 'reportes.trazabilidad_calidad.ver' },
            loadComponent: () =>
              import('./modules/reportes/trazabilidad-calidad/trazabilidad-calidad.component').then(
                (m) => m.TrazabilidadCalidadComponent,
              ),
          },
        ],
      },
    ],
  },

  // =====================================================
  // RUTA DESCONOCIDA
  // =====================================================

  {
    path: '**',
    redirectTo: 'auth/login',
  },
];

import { AdminModule } from '../../administration/dashboard/models/adminModule';
import { ModuleCard } from '../interfaces/moduleCard.interface'; // Importa la interfaz

export const modulesCards: ModuleCard[] = [
    {
        title: 'Administración',
        description: 'Gestión de usuarios y permisos',
        icon: '⚙️',
        route: '/administracion',
        color: '#34495E'
    },
    {

        title: 'Recepción',

        description: 'Ingreso de mercancía',

        icon: '📦',

        route: '/recepcion',

        color: '#FCEF51'

    },

    {

        title: 'Alistar',

        description: 'Preparación de pedidos',

        icon: '🐔',

        route: '/alistar',

        color: '#C53633'

    },

    {

        title: 'Mermas',

        description: 'Control de desperdicios',

        icon: '🗑️',

        route: '/mermas',

        color: '#E67E22'

    },

    {

        title: 'Inventario',

        description: 'Control de existencias',

        icon: '📊',

        route: '/inventario',

        color: '#2980B9'

    },

    {

        title: 'Producción',

        description: 'Procesos productivos',

        icon: '🏭',

        route: '/produccion',

        color: '#27AE60'

    },

    {

        title: 'Reportes',

        description: 'Indicadores del sistema',

        icon: '📈',

        route: '/reportes',

        color: '#8E44AD'

    }

];


 export const modulesCards2: AdminModule[] = [
    {
      title: 'Usuarios',
      description: 'Administrar usuarios del sistema',
      icon: '👤',
      color: '#4CAF50',
      route: '/administracion/usuarios'
    },
    {
      title: 'Roles',
      description: 'Gestionar roles',
      icon: '🛡️',
      color: '#3F51B5',
      route: '/administracion/roles'
    },
    {
      title: 'Permisos',
      description: 'Asignar permisos',
      icon: '🔐',
      color: '#FF9800',
      route: '/administracion/permisos'
    },
    // {
    //   title: 'Menús',
    //   description: 'Configurar menús',
    //   icon: '📋',
    //   color: '#9C27B0',
    //   route: '/administracion/menus'
    // },
    
  ];
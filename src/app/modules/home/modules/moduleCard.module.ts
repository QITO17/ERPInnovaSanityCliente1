import { AdminModule } from '../../administration/dashboard/models/adminModule';
import { ModuleCard } from '../interfaces/moduleCard.interface';

export const modulesCards: ModuleCard[] = [
  {
    title: 'Manuales y ayuda',
    description: 'Guías rápidas y preguntas frecuentes',
    icon: '?',
    route: '/manuales',
    color: '#9d302c',
  },
  {
    title: 'Panel de administración',
    description: 'Usuarios y permisos',
    icon: '⚙',
    route: '/administracion',
    color: '#34495e',
    permission: ['Usuarios.Ver', 'Roles.Ver', 'Permisos.Ver', 'Menus.Ver'],
  },
  {
    title: 'Calidad',
    description: 'Formatos e inspecciones',
    icon: '✓',
    route: '/calidad/configuracion',
    color: '#c53633',
    permission: [
      'calidad.configuracion.ver',
      'calidad.formatos.ver',
      'inspecciones.ver',
      'acciones_correctivas.ver',
    ],
  },
  {
    title: 'Recepción',
    description: 'Ingreso de mercancía',
    icon: '▣',
    route: '/recepcion',
    color: '#b58b00',
    permission: 'Recepcion.Ver',
  },
  {
    title: 'Inventario',
    description: 'Control de existencias',
    icon: '≡',
    route: '/inventario',
    permission: 'Inventario.Ver',
    color: '#2980b9',
  },
  {
    title: 'Producción',
    description: 'Procesos productivos',
    icon: '⚒',
    route: '/produccion',
    color: '#27854a',
    permission: ['produccion.formulas.ver', 'produccion.ver', 'produccion.control.ver'],
  },
  {
    title: 'Salida PT',
    description: 'Pedidos de clientes y disponibilidad PT',
    icon: '🛒',
    route: '/ventas/pedidos',
    color: '#8b4c2a',
    permission: 'ventas.pedidos.ver',
  },
  {
    title: 'Reportes',
    description: 'Trazabilidad de producto',
    icon: '↗',
    route: '/reportes/trazabilidad-producto',
    color: '#7d4b9e',
    permission: 'reportes.trazabilidad.ver',
  },
  {
    title: 'Trazabilidad de calidad',
    description: 'Reportes de inspecciones y acciones correctivas',
    icon: '✓',
    route: '/reportes/trazabilidad-calidad',
    color: '#7d4b9e',
    permission: 'reportes.trazabilidad_calidad.ver',
  },
];

export const modulesCards2: AdminModule[] = [
  {
    title: 'Usuarios',
    description: 'Administrar usuarios del sistema',
    icon: '👤',
    color: '#4caf50',
    route: '/administracion/usuarios',
  },
  {
    title: 'Roles',
    description: 'Gestionar roles',
    icon: '🛡️',
    color: '#3f51b5',
    route: '/administracion/roles',
  },
  {
    title: 'Permisos',
    description: 'Asignar permisos',
    icon: '🔐',
    color: '#ff9800',
    route: '/administracion/permisos',
  },
];

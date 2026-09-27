export interface User {
  id: string;
  nombre: string;
  usuario: string;
  cargoId: string | null;
  cargo: { id: string; nombre: string; estado: boolean; descripcion?: string | null } | null;
  correo: string;
  estado: boolean;
}

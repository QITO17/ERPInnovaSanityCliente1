export interface DocumentoProveedor {
  id?: string;
  nombreOriginal: string;
  url: string;
  mimeType?: string;
  tamano?: number;
}

export interface Proveedor {
  id: string;
  tipoDocumento: string;
  numeroDocumento: string;
  razonSocial?: string | null;
  nombreComercial?: string;
  telefono?: string;
  nombreContactoTelefono?: string;
  email?: string;
  emailFacturacionElectronica?: string | null;
  direccion?: string;
  ciudad?: string;
  estado: boolean;
  esCliente: boolean;
  esProveedor: boolean;
  camaraComercio?: DocumentoProveedor | null;
  rut?: DocumentoProveedor | null;
  documentos?: DocumentoProveedor[];
}

export interface CreateProveedor {
  tipoDocumento: string;
  numeroDocumento: string;
  razonSocial?: string | null;
  nombreComercial?: string;
  telefono?: string;
  nombreContactoTelefono?: string;
  email?: string;
  direccion?: string;
  ciudad?: string;
  estado: boolean;
}

export interface UpdateProveedor {
  tipoDocumento?: string;
  numeroDocumento?: string;
  razonSocial?: string | null;
  nombreComercial?: string;
  telefono?: string;
  nombreContactoTelefono?: string;
  email?: string;
  direccion?: string;
  ciudad?: string;
  estado?: boolean;
}

export interface DocumentoCliente {
  id?: string;
  nombreOriginal: string;
  url: string;
  mimeType?: string;
  tamano?: number;
}

export interface Cliente {
  id: string;
  tipoDocumento: string;
  numeroDocumento: string;
  razonSocial?: string | null;
  nombreComercial?: string;
  telefono?: string;
  nombreContactoTelefono?: string;
  email?: string;
  emailFacturacionElectronica: string;
  direccion?: string;
  ciudad?: string;
  estado: boolean;
  camaraComercio?: DocumentoCliente | null;
  rut?: DocumentoCliente | null;
  documentos?: DocumentoCliente[];
}

export type CreateCliente = Omit<Cliente, 'id' | 'camaraComercio' | 'rut'>;
export type UpdateCliente = Partial<CreateCliente>;

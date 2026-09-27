import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Cliente } from '../../models/cliente.model';
import { ClientesService } from '../../services/clientes';
import {
  DocumentoTercero,
  TerceroCamposComponent,
  descargarArchivo,
} from '../../../terceros/tercero-campos.component';

@Component({
  selector: 'app-cliente-form-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    TerceroCamposComponent,
  ],
  templateUrl: './cliente-form-dialog.html',
  styleUrl: './cliente-form-dialog.scss',
})
export class ClienteFormDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ClientesService);
  readonly ref = inject(MatDialogRef<ClienteFormDialogComponent>);
  readonly cliente = inject<Cliente | null>(MAT_DIALOG_DATA);
  loading = false;
  error = '';
  camaraComercio: File | null = null;
  rut: File | null = null;
  readonly form = this.fb.group({
    tipoDocumento: ['', Validators.required],
    numeroDocumento: ['', Validators.required],
    razonSocial: [''],
    nombreComercial: [''],
    telefono: [''],
    nombreContactoTelefono: [''],
    email: ['', Validators.email],
    emailFacturacionElectronica: ['', [Validators.required, Validators.email]],
    direccion: [''],
    ciudad: [''],
    estado: [true],
  });
  constructor() {
    if (this.cliente) this.form.patchValue(this.cliente);
  }
  asignarArchivo(e: { tipo: 'camaraComercio' | 'rut'; archivo: File | null }) {
    this[e.tipo] = e.archivo;
  }
  descargar(doc: DocumentoTercero) {
    this.service
      .descargarDocumento(doc.url)
      .subscribe({
        next: (blob) => descargarArchivo(blob, doc.nombreOriginal),
        error: (e) => (this.error = e?.error?.message ?? 'No fue posible descargar el documento.'),
      });
  }
  guardar() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.loading) return;
    this.loading = true;
    this.error = '';
    const value = this.form.getRawValue();
    let body: Record<string, unknown> | FormData = {
      ...value,
      razonSocial: value.razonSocial?.trim() || null,
    };
    if (this.camaraComercio || this.rut) {
      const data = new FormData();
      Object.entries(body).forEach(([k, v]) => data.append(k, v === null ? '' : String(v).trim()));
      if (this.camaraComercio) data.append('camaraComercio', this.camaraComercio);
      if (this.rut) data.append('rut', this.rut);
      body = data;
    }
    const request = this.cliente
      ? this.service.update(this.cliente.id, body)
      : this.service.create(body);
    request.subscribe({
      next: () => this.ref.close(true),
      error: (e) => {
        this.loading = false;
        this.error = e?.error?.message ?? 'No fue posible guardar el cliente.';
      },
    });
  }
}

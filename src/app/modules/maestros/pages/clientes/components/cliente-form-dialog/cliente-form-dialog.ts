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
  documentos: File[] = [];
  get documentosActuales(): DocumentoTercero[] {
    if (this.cliente?.documentos?.length) return this.cliente.documentos;
    return [this.cliente?.camaraComercio, this.cliente?.rut].filter(
      (documento): documento is DocumentoTercero => !!documento,
    );
  }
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
  asignarDocumentos(documentos: File[]) {
    this.documentos = documentos;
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
      email: value.email?.trim() || null,
      emailFacturacionElectronica: value.emailFacturacionElectronica?.trim() || null,
    };
    if (this.documentos.length) {
      const data = new FormData();
      Object.entries(body).forEach(([k, v]) => data.append(k, v === null ? '' : String(v).trim()));
      this.documentos.slice(0, 2).forEach((documento, indice) =>
        data.append(indice === 0 ? 'camaraComercio' : 'rut', documento),
      );
      body = data;
    }
    const request = this.cliente
      ? this.service.update(this.cliente.id, body)
      : this.service.create(body);
    request.subscribe({
      next: () => this.ref.close(true),
      error: (e) => {
        const detalles = Array.isArray(e?.error?.errors)
          ? e.error.errors.map((detalle: { msg?: string }) => detalle.msg).filter(Boolean)
          : [];
        this.error =
          detalles.join('. ') || e?.error?.message || 'No fue posible guardar el cliente.';
        queueMicrotask(() => (this.loading = false));
      },
    });
  }
}

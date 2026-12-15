import { CommonModule } from '@angular/common';
import { Component, Inject, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ProveedoresService } from '../../services/proveedores';
import { Proveedor } from '../../models/proveedor.model';
import {
  DocumentoTercero,
  TerceroCamposComponent,
  descargarArchivo,
} from '../../../terceros/tercero-campos.component';

@Component({
  selector: 'app-proveedor-form-dialog',
  standalone: true,
  templateUrl: './proveedor-form-dialog.html',
  styleUrl: './proveedor-form-dialog.scss',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
    MatCheckboxModule,
    TerceroCamposComponent,
  ],
})
export class ProveedorFormDialogComponent {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(ProveedoresService);
  private readonly snackBar = inject(MatSnackBar);
  private guardando = false;
  error = '';
  documentos: File[] = [];
  get documentosActuales(): DocumentoTercero[] {
    if (this.proveedor?.documentos?.length) return this.proveedor.documentos;
    return [this.proveedor?.camaraComercio, this.proveedor?.rut].filter(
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
    emailFacturacionElectronica: ['', Validators.email],
    direccion: [''],
    ciudad: [''],
    estado: [true],
    esCliente: [false],
    esProveedor: [true],
  });
  constructor(
    private dialogRef: MatDialogRef<ProveedorFormDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public proveedor: Proveedor | null,
  ) {
    if (proveedor) this.form.patchValue(proveedor);
    this.actualizarValidacionFacturacion(this.form.controls.esCliente.value);
    this.form.controls.esCliente.valueChanges.subscribe((esCliente) => {
      this.actualizarValidacionFacturacion(esCliente);
    });
  }
  private actualizarValidacionFacturacion(esCliente: boolean | null): void {
    const correoFacturacion = this.form.controls.emailFacturacionElectronica;
    correoFacturacion.setValidators(
      esCliente ? [Validators.required, Validators.email] : [Validators.email],
    );
    correoFacturacion.updateValueAndValidity();
  }
  asignarDocumentos(documentos: File[]) {
    this.documentos = documentos;
  }
  descargar(doc: DocumentoTercero) {
    this.service.descargarDocumento(doc.url).subscribe({
      next: (blob) => descargarArchivo(blob, doc.nombreOriginal),
      error: (e) => this.error.set(e?.error?.message ?? 'No fue posible descargar el documento.'),
    });
  }

  private mostrarErrorGuardado(mensaje: string): void {
    this.guardando = false;
    this.snackBar.open(mensaje, 'Cerrar', {
      duration: 8000,
      horizontalPosition: 'center',
      verticalPosition: 'top',
      panelClass: ['proveedor-error-snackbar'],
    });
  }

  guardar() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.guardando) return;
    if (!this.form.value.esCliente && !this.form.value.esProveedor) {
      this.error.set('Seleccione al menos un rol.');
      return;
    }
    this.guardando = true;
    this.error = '';
    const value = this.form.getRawValue();
    let body: Record<string, unknown> | FormData = {
      ...value,
      razonSocial: value.razonSocial?.trim() || null,
      email: value.email?.trim() || null,
      emailFacturacionElectronica: value.esCliente
        ? value.emailFacturacionElectronica?.trim() || null
        : null,
    };
    if (this.documentos.length) {
      const data = new FormData();
      Object.entries(body).forEach(([k, v]) => data.append(k, v === null ? '' : String(v).trim()));
      this.documentos.slice(0, 2).forEach((documento, indice) =>
        data.append(indice === 0 ? 'camaraComercio' : 'rut', documento),
      );
      body = data;
    }
    const request = this.proveedor
      ? this.service.update(this.proveedor.id, body)
      : this.service.create(body);
    request.subscribe({
      next: () => this.dialogRef.close(true),
      error: (e) => {
        if (e?.status === 409) {
          const tipoDocumento = this.form.controls.tipoDocumento.value || 'documento';
          const numeroDocumento = this.form.controls.numeroDocumento.value?.trim();
          this.mostrarErrorGuardado(
            `El ${tipoDocumento}${numeroDocumento ? ` ${numeroDocumento}` : ''} ya está registrado.`,
          );
          return;
        }

        const detalles = Array.isArray(e?.error?.errors)
          ? e.error.errors.map((detalle: { msg?: string }) => detalle.msg).filter(Boolean)
          : [];
        this.mostrarErrorGuardado(
          detalles.join('. ') || e?.error?.message || 'No fue posible guardar el tercero.',
        );
      },
    });
  }
  cancelar() {
    this.dialogRef.close();
  }
}

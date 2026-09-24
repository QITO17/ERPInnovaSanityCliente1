import { Component, Inject, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';

import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { ProveedoresService } from '../../services/proveedores';
import { Proveedor } from '../../models/proveedor.model';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-proveedor-form-dialog',
  standalone: true,
  templateUrl: './proveedor-form-dialog.html',
  styleUrl: './proveedor-form-dialog.scss',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSlideToggleModule,
    MatSelectModule,
    MatIconModule,
    MatProgressSpinner
  ]
})
export class ProveedorFormDialogComponent {

  private fb = inject(FormBuilder);
  private service = inject(ProveedoresService);

  loading = false;
  camaraComercio: File | null = null;
  rut: File | null = null;
  archivoError = '';

  form = this.fb.group({
    tipoDocumento: ['', Validators.required],
    numeroDocumento: ['', Validators.required],
    razonSocial: [''],
    nombreComercial: [''],
    telefono: [''],
    nombreContactoTelefono: [''],
    email: ['', Validators.email],
    direccion: [''],
    ciudad: [''],
    estado: [true]
  });

  constructor(
    private dialogRef: MatDialogRef<ProveedorFormDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public proveedor: Proveedor | null
  ) {
    if (proveedor) {
      this.form.patchValue(proveedor);
    }
  }

  cancelar(){
    this.dialogRef.close()
  }

  seleccionarArchivo(event: Event, tipo: 'camaraComercio' | 'rut'): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;
    this.archivoError = '';
    if (!archivo) {
      this[tipo] = null;
      return;
    }
    const permitidos = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!permitidos.includes(archivo.type) || archivo.size > 10 * 1024 * 1024) {
      this.archivoError = 'Los documentos deben ser PDF, JPG o PNG y pesar máximo 10 MB.';
      input.value = '';
      this[tipo] = null;
      return;
    }
    this[tipo] = archivo;
  }

  private crearFormData(): FormData {
    const data = new FormData();
    const value = this.form.getRawValue();
    Object.entries(value).forEach(([key, item]) => data.append(key, String(item ?? '').trim()));
    if (this.camaraComercio) data.append('camaraComercio', this.camaraComercio);
    if (this.rut) data.append('rut', this.rut);
    return data;
  }

  guardar(): void {

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;

    const body = this.crearFormData();

    if (this.proveedor) {

      this.service.update(this.proveedor.id, body)
        .subscribe({
          next: () => this.dialogRef.close(true),
          error: () => this.loading = false
        });

    } else {

      this.service.create(body)
        .subscribe({
          next: () => this.dialogRef.close(true),
          error: () => this.loading = false
        });

    }

  }

  cerrar(): void {
    this.dialogRef.close(false);
  }

}

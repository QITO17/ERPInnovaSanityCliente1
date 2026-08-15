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
import { CreateProveedor, Proveedor } from '../../models/proveedor.model';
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

  form = this.fb.group({
    tipoDocumento: ['', Validators.required],
    numeroDocumento: ['', Validators.required],
    razonSocial: ['', Validators.required],
    nombreComercial: [''],
    telefono: [''],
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

  guardar(): void {

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;

    const body: CreateProveedor = {
      tipoDocumento: this.form.value.tipoDocumento!,
      numeroDocumento: this.form.value.numeroDocumento!,
      razonSocial: this.form.value.razonSocial!,
      nombreComercial: this.form.value.nombreComercial ?? '',
      telefono: this.form.value.telefono ?? '',
      email: this.form.value.email ?? '',
      direccion: this.form.value.direccion ?? '',
      ciudad: this.form.value.ciudad ?? '',
      estado: this.form.value.estado ?? true
    };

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
import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatIconModule } from '@angular/material/icon';

export interface DocumentoTercero {
  id?: string;
  nombreOriginal: string;
  url: string;
  mimeType?: string;
  tamano?: number;
}

@Component({
  selector: 'app-tercero-campos',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatIconModule,
  ],
  template: `
    <div class="fields" [formGroup]="form">
      <mat-form-field appearance="outline"
        ><mat-label>Tipo de documento</mat-label
        ><mat-select formControlName="tipoDocumento"
          ><mat-option value="NIT">NIT</mat-option><mat-option value="CC">Cédula</mat-option
          ><mat-option value="CE">Cédula de extranjería</mat-option></mat-select
        ><mat-error>Campo obligatorio.</mat-error></mat-form-field
      >
      <mat-form-field appearance="outline"
        ><mat-label>Número de documento</mat-label
        ><input matInput formControlName="numeroDocumento" /><mat-error
          >Campo obligatorio.</mat-error
        ></mat-form-field
      >
      <mat-form-field appearance="outline"
        ><mat-label>Razón social (opcional)</mat-label
        ><input matInput formControlName="razonSocial"
      /></mat-form-field>
      <mat-form-field appearance="outline"
        ><mat-label>Nombre comercial</mat-label><input matInput formControlName="nombreComercial"
      /></mat-form-field>
      <mat-form-field appearance="outline"
        ><mat-label>Teléfono</mat-label><input matInput formControlName="telefono"
      /></mat-form-field>
      <mat-form-field appearance="outline"
        ><mat-label>Persona o cargo asociado</mat-label
        ><input
          matInput
          formControlName="nombreContactoTelefono"
          placeholder="Ej. Ana Gómez - Compras"
        /><mat-hint>Indica a quién pertenece el teléfono.</mat-hint></mat-form-field
      >
      <mat-form-field appearance="outline"
        ><mat-label>Correo de contacto</mat-label
        ><input matInput type="email" formControlName="email" /><mat-error
          >Ingrese un correo válido.</mat-error
        ></mat-form-field
      >
      @if (mostrarFacturacion) {
        <mat-form-field appearance="outline" class="full billing"
          ><mat-label>Correo de facturación electrónica</mat-label
          ><input matInput type="email" formControlName="emailFacturacionElectronica" /><mat-icon
            matPrefix
            >receipt_long</mat-icon
          ><mat-hint>No se completa automáticamente con el correo general.</mat-hint
          ><mat-error>Ingrese un correo de facturación válido.</mat-error></mat-form-field
        >
      }
      <mat-form-field appearance="outline"
        ><mat-label>Dirección</mat-label><input matInput formControlName="direccion"
      /></mat-form-field>
      <mat-form-field appearance="outline"
        ><mat-label>Ciudad</mat-label><input matInput formControlName="ciudad"
      /></mat-form-field>
      <section class="documents full">
        <strong>Documentos opcionales</strong><small>PDF, JPG o PNG; máximo 10 MB.</small>
        <div class="document-grid">
          <label
            ><span>Cámara de comercio</span
            ><input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              (change)="seleccionar($event, 'camaraComercio')"
            /><small>{{ nombres.camaraComercio || 'Seleccionar archivo' }}</small>
            @if (camaraComercio) {
              <button type="button" (click)="descargar.emit(camaraComercio)">
                Descargar actual: {{ camaraComercio.nombreOriginal }}
              </button>
            }
          </label>
          <label
            ><span>RUT</span
            ><input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              (change)="seleccionar($event, 'rut')"
            /><small>{{ nombres.rut || 'Seleccionar archivo' }}</small>
            @if (rut) {
              <button type="button" (click)="descargar.emit(rut)">
                Descargar actual: {{ rut.nombreOriginal }}
              </button>
            }
          </label>
        </div>
        @if (archivoError) {
          <p class="error" role="alert">{{ archivoError }}</p>
        }
      </section>
      <div class="status full">
        <span
          ><strong>Estado</strong><small>Define si está disponible para operaciones.</small></span
        ><mat-slide-toggle formControlName="estado">{{
          form.get('estado')?.value ? 'Activo' : 'Inactivo'
        }}</mat-slide-toggle>
      </div>
      @if (error) {
        <p class="error full" role="alert">{{ error }}</p>
      }
    </div>
  `,
  styles: [
    `
      .fields {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
        padding-top: 12px;
      }
      .full {
        grid-column: 1/-1;
      }
      .documents,
      .status {
        padding: 16px;
        border: 1px solid #ddd;
        border-radius: 12px;
        background: #fafafa;
      }
      .documents > small,
      .status small {
        display: block;
        color: #777;
        margin: 4px 0 12px;
      }
      .document-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      .document-grid label {
        display: flex;
        flex-direction: column;
        gap: 7px;
        padding: 12px;
        border: 1px dashed #bbb;
        border-radius: 9px;
        background: #fff;
      }
      .document-grid label span {
        font-weight: 600;
      }
      .document-grid button {
        border: 0;
        background: none;
        color: #a62a28;
        text-align: left;
        padding: 0;
        cursor: pointer;
      }
      .status {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .error {
        color: #a92323;
        background: #fff1f1;
        padding: 10px;
        border-radius: 6px;
      }
      @media (max-width: 700px) {
        .fields,
        .document-grid {
          grid-template-columns: 1fr;
        }
        .full {
          grid-column: auto;
        }
      }
    `,
  ],
})
export class TerceroCamposComponent {
  @Input({ required: true }) form!: FormGroup;
  @Input() mostrarFacturacion = false;
  @Input() camaraComercio: DocumentoTercero | null = null;
  @Input() rut: DocumentoTercero | null = null;
  @Input() error = '';
  @Output() archivoSeleccionado = new EventEmitter<{
    tipo: 'camaraComercio' | 'rut';
    archivo: File | null;
  }>();
  @Output() descargar = new EventEmitter<DocumentoTercero>();
  archivoError = '';
  nombres = { camaraComercio: '', rut: '' };

  seleccionar(event: Event, tipo: 'camaraComercio' | 'rut') {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;
    this.archivoError = '';
    if (
      archivo &&
      (!['application/pdf', 'image/jpeg', 'image/png'].includes(archivo.type) ||
        archivo.size > 10 * 1024 * 1024)
    ) {
      this.archivoError = 'Los documentos deben ser PDF, JPG o PNG y pesar máximo 10 MB.';
      input.value = '';
      this.nombres[tipo] = '';
      this.archivoSeleccionado.emit({ tipo, archivo: null });
      return;
    }
    this.nombres[tipo] = archivo?.name ?? '';
    this.archivoSeleccionado.emit({ tipo, archivo });
  }
}

export function descargarArchivo(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

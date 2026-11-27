import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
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
      <p class="full required-help">Los campos marcados con * son obligatorios.</p>
      <mat-form-field appearance="outline"
        ><mat-label>Tipo de documento</mat-label
        ><mat-select formControlName="tipoDocumento" [required]="esObligatorio('tipoDocumento')"
          ><mat-option value="NIT">NIT</mat-option><mat-option value="CC">Cédula</mat-option
          ><mat-option value="CE">Cédula de extranjería</mat-option></mat-select
        ><mat-error>Campo obligatorio.</mat-error></mat-form-field
      >
      <mat-form-field appearance="outline"
        ><mat-label>Número de documento</mat-label
        ><input
          matInput
          formControlName="numeroDocumento"
          [required]="esObligatorio('numeroDocumento')"
        /><mat-error>Campo obligatorio.</mat-error></mat-form-field
      >
      <mat-form-field appearance="outline"
        ><mat-label>Razón social</mat-label><input matInput formControlName="razonSocial"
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
          ><input
            matInput
            type="email"
            formControlName="emailFacturacionElectronica"
            [required]="esObligatorio('emailFacturacionElectronica')"
          /><mat-icon matPrefix>receipt_long</mat-icon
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
        <strong>Documentos opcionales</strong
        ><small
          >Máximo dos archivos y 10 MB por archivo. El primero corresponde a Cámara de Comercio y
          el segundo al RUT.</small
        >
        <label class="file-picker">
          <span>Escoger archivos</span>
          <input
            type="file"
            multiple
            accept="application/pdf,image/jpeg,image/png"
            (change)="seleccionar($event)"
          />
          <small>Formatos permitidos: PDF, JPEG y PNG.</small>
        </label>
        @if (archivosSeleccionados.length) {
          <div class="document-list" aria-label="Archivos seleccionados">
            @for (archivo of archivosSeleccionados; track archivo; let i = $index) {
              <div>
                <span>{{ archivo.name }}</span>
                <button type="button" (click)="quitar(i)" aria-label="Quitar archivo">
                  Quitar
                </button>
              </div>
            }
          </div>
        }
        @if (documentos.length) {
          <div class="current-documents">
            <strong>Documentos guardados</strong>
            @for (documento of documentos; track documento.id || documento.url) {
              <button type="button" (click)="descargar.emit(documento)">
                Descargar: {{ documento.nombreOriginal }}
              </button>
            }
          </div>
        }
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
      .required-help {
        margin: 0;
        color: #555;
        font-size: 13px;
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
      .file-picker {
        display: flex;
        flex-direction: column;
        gap: 7px;
        padding: 12px;
        border: 1px dashed #bbb;
        border-radius: 9px;
        background: #fff;
      }
      .file-picker span,
      .current-documents > strong {
        font-weight: 600;
      }
      .document-list,
      .current-documents {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 12px;
      }
      .document-list > div {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        align-items: center;
      }
      .document-list button,
      .current-documents button {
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
        .fields {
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
  @Input() documentos: DocumentoTercero[] = [];
  @Input() error = '';
  @Output() documentosSeleccionados = new EventEmitter<File[]>();
  @Output() descargar = new EventEmitter<DocumentoTercero>();
  archivoError = '';
  archivosSeleccionados: File[] = [];

  esObligatorio(campo: string): boolean {
    return this.form.get(campo)?.hasValidator(Validators.required) ?? false;
  }

  seleccionar(event: Event) {
    const input = event.target as HTMLInputElement;
    const archivos = Array.from(input.files ?? []);
    this.archivoError = '';
    const demasiadoGrandes = archivos.filter((archivo) => archivo.size > 10 * 1024 * 1024);
    if (demasiadoGrandes.length) {
      this.archivoError = `Estos archivos superan 10 MB: ${demasiadoGrandes
        .map((archivo) => archivo.name)
        .join(', ')}.`;
    }
    const validos = archivos.filter((archivo) => archivo.size <= 10 * 1024 * 1024);
    this.archivosSeleccionados = [...this.archivosSeleccionados, ...validos].slice(0, 2);
    input.value = '';
    this.documentosSeleccionados.emit([...this.archivosSeleccionados]);
  }

  quitar(indice: number) {
    this.archivosSeleccionados = this.archivosSeleccionados.filter((_, i) => i !== indice);
    this.documentosSeleccionados.emit([...this.archivosSeleccionados]);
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

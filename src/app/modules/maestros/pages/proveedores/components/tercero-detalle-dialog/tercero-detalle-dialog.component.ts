import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { finalize } from 'rxjs';
import { SessionService } from '../../../../../../core/auth/session.service';
import { descargarArchivo } from '../../../terceros/tercero-campos.component';
import { DocumentoProveedor, Proveedor } from '../../models/proveedor.model';
import { TercerosService } from '../../services/terceros';

@Component({
  selector: 'app-tercero-detalle-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './tercero-detalle-dialog.component.html',
  styleUrl: './tercero-detalle-dialog.component.scss',
})
export class TerceroDetalleDialogComponent implements OnInit {
  private readonly datos = inject<Proveedor>(MAT_DIALOG_DATA);
  private readonly api = inject(TercerosService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject(MatDialogRef<TerceroDetalleDialogComponent, 'editar'>);
  readonly session = inject(SessionService);
  readonly tercero = signal<Proveedor | null>(null);
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly errorDescarga = signal('');
  readonly descargando = signal<string | null>(null);
  readonly documentos = computed(() => {
    const tercero = this.tercero();
    const documentos = [
      { titulo: 'Cámara de Comercio', documento: tercero?.camaraComercio ?? null },
      { titulo: 'RUT', documento: tercero?.rut ?? null },
    ];
    if (!documentos.some((d) => d.documento) && tercero?.documentos?.length) {
      return tercero.documentos.map((documento, i) => ({
        titulo: `Documento adjunto ${i + 1}`,
        documento,
      }));
    }
    return documentos;
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    if (this.cargando()) return;
    this.cargando.set(true);
    this.error.set('');
    this.api
      .getById(this.datos.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false)),
      )
      .subscribe({
        next: (response) => this.tercero.set(response.data),
        error: (error) =>
          this.error.set(
            error?.error?.message ?? 'No fue posible consultar el tercero. Intenta de nuevo.',
          ),
      });
  }

  mostrar(valor: string | null | undefined): string {
    return valor?.trim() || 'No registrado';
  }

  editar(): void {
    if (this.tercero() && this.session.hasPermission('Proveedores.Editar')) {
      this.dialogRef.close('editar');
    }
  }

  descargar(documento: DocumentoProveedor): void {
    if (this.descargando()) return;
    this.descargando.set(documento.url);
    this.errorDescarga.set('');
    this.api
      .descargarDocumento(documento.url)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.descargando.set(null)),
      )
      .subscribe({
        next: (blob) => descargarArchivo(blob, documento.nombreOriginal),
        error: (error) =>
          this.errorDescarga.set(
            error?.error?.message ?? 'No fue posible descargar el documento. Intenta de nuevo.',
          ),
      });
  }
}

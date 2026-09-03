import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { SessionService } from '../../../../core/auth/session.service';
import { EstadoChipComponent } from '../../components/estado-chip/estado-chip.component';
import { VersionDialogComponent } from '../../components/version-dialog/version-dialog.component';
import { FormatoCalidad, VersionFormato } from '../../models/calidad.models';
import { CalidadApiService } from '../../services/calidad-api.service';
@Component({
  selector: 'app-formato-detalle',
  standalone: true,
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    AppHeader,
    AppFooter,
    EstadoChipComponent,
  ],
  templateUrl: './formato-detalle.component.html',
  styleUrl: './formato-detalle.component.scss',
})
export class FormatoDetalleComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(CalidadApiService);
  private readonly dialog = inject(MatDialog);
  private readonly snack = inject(MatSnackBar);
  readonly session = inject(SessionService);
  readonly formato = signal<FormatoCalidad | null>(null);
  readonly versiones = signal<VersionFormato[]>([]);
  readonly loading = signal(true);
  readonly id = this.route.snapshot.paramMap.get('id')!;
  ngOnInit(): void {
    this.cargar();
  }
  puede(a: string): boolean {
    return this.session.hasPermission(`calidad.${a}`);
  }
  cargar(): void {
    this.loading.set(true);
    this.api.obtener<FormatoCalidad>('formatos', this.id).subscribe({
      next: (r) => {
        this.formato.set(r.data);
        this.versiones.set(r.data.versiones ?? []);
      },
      error: () => this.router.navigate(['/calidad/formatos']),
      complete: () => this.loading.set(false),
    });
  }
  volver(): void {
    this.router.navigate(['/calidad/formatos']);
  }
  abrir(v: VersionFormato): void {
    this.router.navigate(['/calidad/formatos', this.id, 'versiones', v.id]);
  }
  nueva(): void {
    const siguiente = Math.max(0, ...this.versiones().map((v) => v.numeroVersion)) + 1;
    const tienePublicada = this.versiones().some((v) => v.estadoVersion === 'PUBLICADO');
    this.dialog
      .open(VersionDialogComponent, {
        width: '650px',
        maxWidth: '95vw',
        disableClose: true,
        data: { siguiente, tienePublicada },
      })
      .afterClosed()
      .subscribe((b?: Partial<VersionFormato> & { modo?: 'VACIA' | 'COPIAR_PUBLICADA' }) => {
        if (!b) return;
        this.api.crearVersion(this.id, b).subscribe({
          next: (r) => {
            this.snack.open(r.message || 'Versión creada.', 'Cerrar', { duration: 2500 });
            this.abrir(r.data);
          },
          error: (e) =>
            this.snack.open(e.error?.message ?? 'No fue posible crear la versión.', 'Cerrar', {
              duration: 4500,
            }),
        });
      });
  }
}

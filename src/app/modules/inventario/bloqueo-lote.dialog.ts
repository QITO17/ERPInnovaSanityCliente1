import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { finalize } from 'rxjs';
import { SessionService } from '../../core/auth/session.service';
import { BloqueoLote, Existencia, InventarioService, mensajeError } from './inventario.service';

@Component({
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule],
  template: `
    <div class="dialog-title" mat-dialog-title>
      <div><h2>Control de calidad del lote</h2><p>{{ data.codigo }} · {{ data.nombre }}</p></div>
      <button mat-icon-button type="button" aria-label="Cerrar" [disabled]="saving()" (click)="ref.close()"><mat-icon>close</mat-icon></button>
    </div>
    <mat-dialog-content>
      <section class="lot-summary">
        <div><span>Bodega</span><strong>{{ data.bodega }}</strong></div>
        <div><span>Lote</span><strong>{{ data.lote || 'Sin lote' }}</strong></div>
        <div><span>Vencimiento</span><strong>{{ data.fechaVencimiento || 'Sin fecha' }}</strong></div>
        <div><span>Estado</span><strong class="lot-state" [class.frozen]="estaCongelado()">{{ estaCongelado() ? 'Congelado' : 'Disponible' }}</strong></div>
      </section>
      @if (bloqueoActivo(); as bloqueo) {
        <section class="audit-card">
          <h3>Congelación vigente</h3><p>{{ bloqueo.notaCongelacion }}</p>
          <small>Congelado por <strong>{{ usuario(bloqueo.congeladoPor, bloqueo.congeladoPorId) }}</strong> el {{ bloqueo.congeladoEn | date: 'dd/MM/yyyy HH:mm' : '-0500' }}</small>
        </section>
      }
      @if (puedeCambiarEstado()) {
        <form [formGroup]="form" id="bloqueo-lote-form" (ngSubmit)="guardar()">
          <mat-form-field appearance="outline">
            <mat-label>{{ estaCongelado() ? 'Motivo de liberación' : 'Motivo de congelación' }}</mat-label>
            <textarea matInput rows="4" maxlength="2000" formControlName="nota" required></textarea>
            <mat-hint align="end">{{ form.controls.nota.value.length }}/2000</mat-hint><mat-error>La nota es obligatoria.</mat-error>
          </mat-form-field>
          @if (estaCongelado()) { <p class="quality-note"><mat-icon>verified_user</mat-icon> La liberación requiere aprobación de Calidad.</p> }
        </form>
      }
      @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
      <section class="history">
        <h3>Trazabilidad</h3>
        @if (loadingHistory()) { <p role="status">Consultando historial…</p> }
        @for (item of historial(); track item.id) {
          <article class="history-item">
            <mat-icon>{{ item.estado === 'CONGELADO' ? 'ac_unit' : 'lock_open' }}</mat-icon>
            <div><strong>{{ item.estado === 'CONGELADO' ? 'Congelado' : 'Liberado' }}</strong>
              <p>{{ item.estado === 'CONGELADO' ? item.notaCongelacion : (item.notaLiberacion || item.notaCongelacion) }}</p>
              <small>{{ item.estado === 'CONGELADO' ? usuario(item.congeladoPor, item.congeladoPorId) : usuario(item.liberadoPor, item.liberadoPorId) }} · {{ (item.estado === 'CONGELADO' ? item.congeladoEn : item.liberadoEn) | date: 'dd/MM/yyyy HH:mm' : '-0500' }}</small>
            </div>
          </article>
        } @empty { @if (!loadingHistory()) { <p>No hay eventos anteriores para esta existencia.</p> } }
      </section>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [disabled]="saving()" (click)="ref.close()">Cerrar</button>
      @if (puedeCambiarEstado()) { <button mat-flat-button type="submit" form="bloqueo-lote-form" [disabled]="saving()">{{ saving() ? 'Guardando…' : (estaCongelado() ? 'Liberar lote' : 'Congelar lote') }}</button> }
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-title{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}.dialog-title h2{margin:0}.dialog-title p{margin:4px 0 0;color:#64748b;font-size:14px}
    .lot-summary{display:grid;grid-template-columns:repeat(4,minmax(110px,1fr));gap:12px;margin:4px 0 18px}.lot-summary div{display:flex;flex-direction:column;gap:4px;padding:12px;border:1px solid #e2e8f0;border-radius:8px}.lot-summary span,small{color:#64748b}.lot-state{color:#166534}.lot-state.frozen{color:#b42318}
    .audit-card{padding:14px;margin-bottom:16px;border-left:4px solid #b42318;border-radius:8px;background:#fff4f2}.audit-card h3,.audit-card p{margin:0 0 8px}form mat-form-field{width:100%}.quality-note{display:flex;align-items:center;gap:8px;color:#7c2d12}
    .history{margin-top:20px;border-top:1px solid #e2e8f0;padding-top:16px}.history-item{display:flex;gap:12px;padding:12px 0;border-bottom:1px solid #edf0f4}.history-item p{margin:4px 0;white-space:pre-wrap}.error{color:#a92323;background:#fff1f1;padding:10px;border-radius:6px}@media(max-width:650px){.lot-summary{grid-template-columns:1fr 1fr}}
  `],
})
export class BloqueoLoteDialog {
  readonly data = inject<Existencia>(MAT_DIALOG_DATA);
  readonly ref = inject(MatDialogRef<BloqueoLoteDialog>);
  readonly session = inject(SessionService);
  private readonly api = inject(InventarioService);
  private readonly fb = inject(FormBuilder);
  readonly saving = signal(false);
  readonly loadingHistory = signal(true);
  readonly error = signal('');
  readonly historial = signal<BloqueoLote[]>([]);
  readonly bloqueoActivo = signal<BloqueoLote | null>(this.data.bloqueoActivo ?? null);
  readonly form = this.fb.nonNullable.group({ nota: ['', [Validators.required, Validators.maxLength(2000), Validators.pattern(/[\s\S]*\S[\s\S]*/)]], });
  constructor() { this.cargarHistorial(); }
  estaCongelado() { return this.data.estadoLote === 'CONGELADO' || this.bloqueoActivo()?.estado === 'CONGELADO'; }
  puedeCambiarEstado() { return this.session.hasPermission(this.estaCongelado() ? 'Inventario.LiberarLote' : 'Inventario.CongelarLote'); }
  usuario(usuario: { nombre?: string; correo?: string } | null | undefined, id: string | null | undefined) { return usuario?.nombre || usuario?.correo || id || 'Usuario no identificado'; }
  cargarHistorial() {
    this.api.historialBloqueosLote(this.data).pipe(finalize(() => this.loadingHistory.set(false))).subscribe({ next: (r) => this.historial.set(r.data.filas), error: async (e) => this.error.set(await mensajeError(e)) });
  }
  guardar() {
    this.form.markAllAsTouched(); if (this.form.invalid || this.saving()) return;
    this.error.set(''); this.saving.set(true); const nota = this.form.controls.nota.value.trim();
    const estabaCongelado = this.estaCongelado();
    const request = estabaCongelado && this.bloqueoActivo() ? this.api.liberarLote(this.bloqueoActivo()!.id, nota) : this.api.congelarLote({ productoId: this.data.productoId, bodegaId: this.data.bodegaId, unidadMedidaId: this.data.unidadMedidaId, lote: this.data.lote, fechaVencimiento: this.data.fechaVencimiento, nota });
    request.pipe(finalize(() => this.saving.set(false))).subscribe({ next: () => this.ref.close({ actualizado: true, accion: estabaCongelado ? 'liberado' : 'congelado' }), error: async (e) => this.error.set(await mensajeError(e)) });
  }
}

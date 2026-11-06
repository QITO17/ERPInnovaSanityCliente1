import { tonoEstado, textoEstado } from '../../../shared/estado';
import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { SessionService } from '../../../core/auth/session.service';
import { PedidoVenta } from './pedidos.model';

@Component({
  selector: 'app-pedido-detalle-dialog',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule],
  templateUrl: './pedido-detalle-dialog.component.html',
  styleUrl: './pedido-detalle-dialog.component.scss',
})
export class PedidoDetalleDialogComponent {
  readonly tonoEstado = tonoEstado;
  readonly textoEstado = textoEstado;
  readonly pedido = inject<PedidoVenta>(MAT_DIALOG_DATA);
  readonly session = inject(SessionService);
  readonly tieneDespacho = this.pedido.detalles.some((detalle) => detalle.despachos?.length);
}

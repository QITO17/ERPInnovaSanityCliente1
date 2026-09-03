import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-calidad-estado-chip',
  standalone: true,
  template: `<span class="estado" [class.inactivo]="esInactivo">{{ texto }}</span>`,
  styles: [
    `
      .estado {
        display: inline-flex;
        align-items: center;
        padding: 4px 10px;
        border-radius: 999px;
        background: #e7f6ec;
        color: #18743b;
        font-size: 12px;
        font-weight: 700;
      }
      .estado.inactivo {
        background: #f4e8e8;
        color: #9c2f2d;
      }
    `,
  ],
})
export class EstadoChipComponent {
  @Input({ required: true }) valor: boolean | string = true;
  get texto(): string {
    return typeof this.valor === 'boolean' ? (this.valor ? 'Activo' : 'Inactivo') : this.valor;
  }
  get esInactivo(): boolean {
    return this.valor === false || this.valor === 'OBSOLETO';
  }
}

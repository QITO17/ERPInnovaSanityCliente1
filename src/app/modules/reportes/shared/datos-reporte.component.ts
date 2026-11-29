import { Component, computed, input } from '@angular/core';

export type RegistroReporte = Record<string, unknown>;

const ETIQUETAS: Record<string, string> = {
  ot: 'Orden OP/OS',
  es_calculado: 'Campo calculado',
  valor_calculado: 'Valor calculado',
  fecha_inicio: 'Fecha/hora de inicio real',
  fecha_aprobacion_cierre: 'Fecha aprobación/cierre',
  aprobador: 'Aprobador / cerrado por',
  codigo_producto: 'Código producto',
  resultado_cumple: 'Cumple',
  condiciones: 'Condiciones de la regla',
};

@Component({
  selector: 'app-datos-reporte',
  standalone: true,
  template: `
    <dl>
      @for (dato of entradas(); track dato[0]) {
        <div>
          <dt>{{ etiqueta(dato[0]) }}</dt>
          <dd>{{ valor(dato[1], dato[0]) }}</dd>
        </div>
      } @empty {
        <p>Sin información relacionada</p>
      }
    </dl>
  `,
  styles: `
    :host {
      display: block;
    }
    dl {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 14px 24px;
      margin: 0;
    }
    div {
      min-width: 0;
    }
    dt {
      color: var(--color-text-light);
      font-size: 11px;
      margin-bottom: 4px;
    }
    dd {
      margin: 0;
      font-size: 13px;
      overflow-wrap: anywhere;
      white-space: pre-wrap;
    }
    p {
      color: var(--color-text-light);
      font-size: 13px;
    }
  `,
})
export class DatosReporteComponent {
  readonly datos = input.required<RegistroReporte>();
  readonly ocultarVacios = input(false);
  readonly entradas = computed(() =>
    Object.entries(this.datos()).filter(
      ([clave, valor]) =>
        clave !== 'id' &&
        !clave.endsWith('_id') &&
        (!this.ocultarVacios() || (valor !== null && valor !== undefined && valor !== '')),
    ),
  );

  etiqueta(clave: string): string {
    return (
      ETIQUETAS[clave] ||
      clave
        .replaceAll('_', ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/^./, (letra) => letra.toUpperCase())
    );
  }

  valor(valor: unknown, clave = ''): string {
    if (valor === null || valor === undefined || valor === '') return 'Sin información relacionada';
    if (typeof valor === 'boolean') return valor ? 'Sí' : 'No';
    if (Array.isArray(valor))
      return valor.length
        ? valor.map((item) => this.valor(item)).join('; ')
        : 'Sin información relacionada';
    if (typeof valor === 'object')
      return Object.entries(valor as RegistroReporte)
        .filter(([campo]) => campo !== 'id' && !campo.endsWith('_id'))
        .map(([campo, dato]) => `${this.etiqueta(campo)}: ${this.valor(dato, campo)}`)
        .join('; ');
    if (
      typeof valor === 'string' &&
      /fecha|vencimiento/.test(clave) &&
      /^\d{4}-\d{2}-\d{2}(T|$)/.test(valor)
    ) {
      if (valor.length === 10) return valor.split('-').reverse().join('/');
      const fecha = new Date(valor);
      if (!Number.isNaN(fecha.getTime()))
        return fecha.toLocaleString('es-CO', {
          dateStyle: 'medium',
          timeStyle: 'short',
          timeZone: 'America/Bogota',
        });
    }
    return String(valor);
  }
}

import { CommonModule } from '@angular/common';
import { MaestroEncabezado } from '../../../maestros/shared/maestro-encabezado';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import Swal from 'sweetalert2';

import { SessionService } from '../../../../core/auth/session.service';
import { AppFooter } from '../../../../layouts/components/app-footer/app-footer';
import { AppHeader } from '../../../../layouts/components/app-header/app-header';
import {
  CatalogosFormula,
  ComponenteDisponible,
  ComponenteReceta,
  FormulaComponente,
  GrupoComponentes,
  GuardarFormulaPayload,
  ProductoTerminadoFormula,
} from '../../models/formula.model';
import { FormulasService } from '../../services/formulas.service';

@Component({
  selector: 'app-formulas-produccion',
  standalone: true,
  imports: [
    MaestroEncabezado,
    CommonModule,
    ReactiveFormsModule,
    AppHeader,
    AppFooter,
    MatAutocompleteModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatTooltipModule,
  ],
  templateUrl: './formulas.component.html',
  styleUrl: './formulas.component.scss',
})
export class FormulasProduccionComponent implements OnInit {
  private readonly api = inject(FormulasService);
  private readonly session = inject(SessionService);

  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly catalogos = signal<CatalogosFormula>({ productosTerminados: [], grupos: [] });
  readonly receta = signal<ComponenteReceta[]>([]);
  readonly busqueda = signal('');
  readonly productosTerminadosFiltrados = signal<ProductoTerminadoFormula[]>([]);
  readonly productoTerminadoId = new FormControl<string>('', { nonNullable: true });
  readonly busquedaProductoTerminado = new FormControl<ProductoTerminadoFormula | string>('', {
    nonNullable: true,
  });

  readonly gruposFiltrados = computed<GrupoComponentes[]>(() => {
    const termino = this.busqueda().trim().toLocaleLowerCase();
    if (!termino) return this.catalogos().grupos;
    return this.catalogos()
      .grupos.map((grupo) => ({
        ...grupo,
        componentes: grupo.componentes.filter((componente) =>
          `${componente.codigo ?? ''} ${componente.nombre}`.toLocaleLowerCase().includes(termino),
        ),
      }))
      .filter((grupo) => grupo.componentes.length > 0);
  });

  get puedeGuardar(): boolean {
    return this.session.hasPermission('produccion.formulas.editar');
  }

  ngOnInit(): void {
    this.cargarCatalogos();
    this.busquedaProductoTerminado.valueChanges.subscribe((valor) => {
      if (typeof valor !== 'string') return;

      const termino = valor.trim().toLocaleLowerCase();
      this.productosTerminadosFiltrados.set(
        this.catalogos().productosTerminados.filter((producto) =>
          `${producto.codigo} ${producto.nombre}`.toLocaleLowerCase().includes(termino),
        ),
      );

      if (this.productoTerminadoId.value) {
        this.productoTerminadoId.setValue('');
      }
    });
    this.productoTerminadoId.valueChanges.subscribe((id) => {
      if (id) this.cargarFormula(id);
      else this.receta.set([]);
    });
  }

  private cargarCatalogos(): void {
    this.cargando.set(true);
    this.api.catalogos().subscribe({
      next: (response) => {
        this.catalogos.set(response.data);
        this.productosTerminadosFiltrados.set(response.data.productosTerminados);
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        void Swal.fire({
          title: 'No fue posible cargar las fórmulas',
          text: error?.error?.message ?? 'Inténtalo nuevamente.',
          icon: 'error',
        });
      },
    });
  }

  mostrarProductoTerminado(valor: ProductoTerminadoFormula | string): string {
    return typeof valor === 'string' ? valor : `${valor.codigo} - ${valor.nombre}`;
  }

  seleccionarProductoTerminado(producto: ProductoTerminadoFormula): void {
    this.productoTerminadoId.setValue(producto.id);
  }

  private cargarFormula(productoTerminadoId: string): void {
    this.cargando.set(true);
    this.api.obtener(productoTerminadoId).subscribe({
      next: (response) => {
        this.receta.set((response.data?.componentes ?? []).map((item) => this.desdeFormula(item)));
        this.cargando.set(false);
      },
      error: (error) => {
        this.cargando.set(false);
        this.receta.set([]);
        void Swal.fire({
          title: 'No fue posible cargar la receta',
          text: error?.error?.message ?? 'Inténtalo nuevamente.',
          icon: 'error',
        });
      },
    });
  }

  private desdeFormula(item: FormulaComponente): ComponenteReceta {
    const esFamilia = Boolean(item.familiaMpCarnicaId);
    const tipo = esFamilia ? 'FAMILIA_CARNICA' : 'PRODUCTO';
    const id = esFamilia ? item.familiaMpCarnicaId! : item.productoId!;
    const disponible = this.catalogos()
      .grupos.flatMap((grupo) => grupo.componentes)
      .find((componente) => componente.tipo === tipo && componente.id === id);
    const unidadBase = disponible?.unidadBase ?? disponible?.unidadMedida ?? item.unidadMedida;
    const unidadesCompatibles = [...(disponible?.unidadesCompatibles ?? [])];
    if (!unidadesCompatibles.some((unidad) => unidad.id === item.unidadMedida.id)) {
      unidadesCompatibles.push(item.unidadMedida);
    }

    return {
      tipo,
      id,
      codigo: item.producto?.codigo,
      nombre: esFamilia
        ? (item.familiaMpCarnica?.nombre ?? 'Familia cárnica')
        : (item.producto?.nombre ?? 'Producto'),
      unidadMedida: unidadBase,
      unidadBase,
      unidadesCompatibles,
      disponible: true,
      cantidad: Number(item.cantidad),
      unidadSeleccionada: item.unidadMedida,
    };
  }

  estaAgregado(componente: ComponenteDisponible): boolean {
    return this.receta().some((item) => item.tipo === componente.tipo && item.id === componente.id);
  }

  async agregar(componente: ComponenteDisponible): Promise<void> {
    if (
      !componente.disponible ||
      !componente.unidadBase ||
      !componente.unidadesCompatibles.length ||
      this.estaAgregado(componente)
    ) {
      return;
    }
    const opcionesUnidad = componente.unidadesCompatibles
      .map(
        (unidad) =>
          `<option value="${this.escaparHtml(unidad.id)}">${this.escaparHtml(
            unidad.simbolo || unidad.nombre,
          )}</option>`,
      )
      .join('');
    const resultado = await Swal.fire({
      title: `Agregar ${componente.nombre}`,
      html: `
        <div class="formula-quantity-fields">
          <p>Indique la cantidad requerida para fabricar 1 unidad de este producto terminado.</p>
          <label for="formula-component-quantity">Cantidad</label>
          <input
            id="formula-component-quantity"
            class="swal2-input"
            type="number"
            value="1"
            min="0.000001"
            step="any"
          />
          <label for="formula-component-unit">Unidad</label>
          <select id="formula-component-unit" class="swal2-select">
            ${opcionesUnidad}
          </select>
          <small>
            Unidad base:
            <strong>${this.escaparHtml(
              componente.unidadBase.simbolo || componente.unidadBase.nombre,
            )}</strong>
          </small>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Agregar a la receta',
      cancelButtonText: 'Cancelar',
      focusConfirm: false,
      didOpen: (popup) => {
        const titulo = popup.querySelector<HTMLElement>('.swal2-title');
        if (!titulo) return;
        titulo.style.maxWidth = '100%';
        titulo.style.paddingInline = '24px';
        titulo.style.overflowWrap = 'anywhere';
        titulo.style.wordBreak = 'break-word';
        titulo.style.lineHeight = '1.25';
      },
      preConfirm: () => {
        const cantidad = Number(
          (document.getElementById('formula-component-quantity') as HTMLInputElement)?.value,
        );
        const unidadMedidaId = (
          document.getElementById('formula-component-unit') as HTMLSelectElement
        )?.value;
        if (!(cantidad > 0)) {
          Swal.showValidationMessage('La cantidad debe ser mayor que cero.');
          return false;
        }
        const unidadSeleccionada = componente.unidadesCompatibles.find(
          (unidad) => unidad.id === unidadMedidaId,
        );
        if (!unidadSeleccionada) {
          Swal.showValidationMessage('Seleccione una unidad compatible.');
          return false;
        }
        return { cantidad, unidadSeleccionada };
      },
    });
    if (!resultado.isConfirmed) return;
    this.receta.update((items) => [
      ...items,
      {
        ...componente,
        cantidad: resultado.value.cantidad,
        unidadSeleccionada: resultado.value.unidadSeleccionada,
      },
    ]);
  }

  private escaparHtml(valor: string): string {
    return valor.replace(
      /[&<>'"]/g,
      (caracter) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          "'": '&#039;',
          '"': '&quot;',
        })[caracter]!,
    );
  }

  actualizarCantidad(indice: number, valor: string): void {
    const cantidad = Number(valor);
    this.receta.update((items) =>
      items.map((item, posicion) => (posicion === indice ? { ...item, cantidad } : item)),
    );
  }

  actualizarUnidad(indice: number, unidadMedidaId: string): void {
    this.receta.update((items) =>
      items.map((item, posicion) => {
        if (posicion !== indice) return item;
        const unidadSeleccionada = item.unidadesCompatibles.find(
          (unidad) => unidad.id === unidadMedidaId,
        );
        return unidadSeleccionada ? { ...item, unidadSeleccionada } : item;
      }),
    );
  }

  quitar(indice: number): void {
    this.receta.update((items) => items.filter((_, posicion) => posicion !== indice));
  }

  guardar(): void {
    const productoTerminadoId = this.productoTerminadoId.value;
    if (!productoTerminadoId || !this.puedeGuardar || this.guardando()) return;
    if (
      !this.receta().length ||
      this.receta().some((item) => !(item.cantidad > 0) || !item.unidadSeleccionada)
    ) {
      void Swal.fire({
        title: 'Receta incompleta',
        text: 'Agrega al menos un componente y verifica que todas las cantidades sean mayores que cero.',
        icon: 'warning',
      });
      return;
    }

    const body: GuardarFormulaPayload = {
      componentes: this.receta().map((item) => ({
        productoId: item.tipo === 'PRODUCTO' ? item.id : null,
        familiaMpCarnicaId: item.tipo === 'FAMILIA_CARNICA' ? item.id : null,
        cantidad: item.cantidad,
        unidadMedidaId: item.unidadSeleccionada!.id,
      })),
    };
    this.guardando.set(true);
    this.api.guardar(productoTerminadoId, body).subscribe({
      next: (response) => {
        this.receta.set(response.data.componentes.map((item) => this.desdeFormula(item)));
        this.catalogos.update((catalogos) => ({
          ...catalogos,
          productosTerminados: catalogos.productosTerminados.map((producto) =>
            producto.id === productoTerminadoId ? { ...producto, tieneFormula: true } : producto,
          ),
        }));
        this.productosTerminadosFiltrados.update((productos) =>
          productos.map((producto) =>
            producto.id === productoTerminadoId ? { ...producto, tieneFormula: true } : producto,
          ),
        );
        this.guardando.set(false);
        void Swal.fire({
          title: 'Fórmula guardada',
          text: response.message,
          icon: 'success',
          timer: 1800,
          showConfirmButton: false,
        });
      },
      error: (error) => {
        this.guardando.set(false);
        void Swal.fire({
          title: 'No fue posible guardar la fórmula',
          text: error?.error?.message ?? 'Revisa los componentes e inténtalo nuevamente.',
          icon: 'error',
        });
      },
    });
  }
}

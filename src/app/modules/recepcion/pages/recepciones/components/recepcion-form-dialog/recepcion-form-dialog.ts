import {
  Component,
  inject,
  signal
} from '@angular/core';

import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';

import {
  FormArray,
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  MatFormFieldModule
} from '@angular/material/form-field';

import {
  MatInputModule
} from '@angular/material/input';

import {
  MatButtonModule
} from '@angular/material/button';

import {
  MatIconModule
} from '@angular/material/icon';

import {
  MatProgressSpinnerModule
} from '@angular/material/progress-spinner';

import {
  MatSlideToggleModule
} from '@angular/material/slide-toggle';

import {
  MatSelectModule
} from '@angular/material/select';

import {
  MatCheckboxModule
} from '@angular/material/checkbox';

import {
  MatDividerModule
} from '@angular/material/divider';

import Swal from 'sweetalert2';

import {
  RecepcionService as RecepcionesService
} from '../../../../services/recepcion';

import {
  Recepcion,
  CreateRecepcion,
  UpdateRecepcion,
  CreateDetalleRecepcion,
  CreateTemperaturaRecepcion
} from '../../../../models/recepcion.model';

@Component({
  selector: 'app-recepcion-form-dialog',
  standalone: true,

  templateUrl: './recepcion-form-dialog.html',

  styleUrl: './recepcion-form-dialog.scss',

  imports: [
    ReactiveFormsModule,

    MatDialogModule,

    MatFormFieldModule,

    MatInputModule,

    MatButtonModule,

    MatIconModule,

    MatProgressSpinnerModule,

    MatSlideToggleModule,

    MatSelectModule,

    MatCheckboxModule,

    MatDividerModule
  ]
})
export class RecepcionFormDialog {

  private readonly fb =
    inject(FormBuilder);

  private readonly dialogRef =
    inject(
      MatDialogRef<RecepcionFormDialog>
    );

  private readonly service =
    inject(RecepcionesService);

  readonly recepcion =
    inject<Recepcion | null>(
      MAT_DIALOG_DATA
    );

  readonly loading =
    signal(false);


  /*
  |--------------------------------------------------------------------------
  | CATÁLOGOS
  |--------------------------------------------------------------------------
  |
  | Estos valores posteriormente los cargaremos desde los servicios
  | correspondientes:
  |
  | - Proveedores
  | - Vehículos
  | - Lugares / Áreas
  | - Productos
  | - Materias primas
  |
  | Por ahora dejamos las propiedades preparadas para conectarlas.
  |
  */

  proveedores: any[] = [];

  vehiculos: any[] = [];

  lugaresAreas: any[] = [];

  productos: any[] = [];

  materiasPrimas: any[] = [];


  /*
  |--------------------------------------------------------------------------
  | FORMULARIO PRINCIPAL
  |--------------------------------------------------------------------------
  */

  readonly form =
    this.fb.nonNullable.group({

      /*
      |--------------------------------------------------------------------------
      | INFORMACIÓN GENERAL
      |--------------------------------------------------------------------------
      */

      numeroRecepcion: [
        '',
        [
          Validators.required,
          Validators.minLength(2),
          Validators.maxLength(50)
        ]
      ],

      fecha: [
        '',
        Validators.required
      ],

      horaRecepcion: [
        '',
        Validators.required
      ],

      lote: [
        '',
        [
          Validators.required,
          Validators.maxLength(100)
        ]
      ],

      proveedorId: [
        '',
        Validators.required
      ],

      vehiculoId: [
        '',
        Validators.required
      ],

      lugarAreaId: [
        '',
        Validators.required
      ],


      /*
      |--------------------------------------------------------------------------
      | VERIFICACIÓN DE RECEPCIÓN
      |--------------------------------------------------------------------------
      */

      verificacionRecepcion: this.fb.nonNullable.group({

        documentosCorrectos: [
          false
        ],

        empaqueIntegro: [
          false
        ],

        rotuladoCorrecto: [
          false
        ],

        fechaVencimientoVerificada: [
          false
        ],

        loteVerificado: [
          false
        ],

        cantidadVerificada: [
          false
        ],

        condicionesTransporteAdecuadas: [
          false
        ],

        observaciones: [
          '',
          Validators.maxLength(1000)
        ]

      }),


      /*
      |--------------------------------------------------------------------------
      | CONTROL DE CALIDAD
      |--------------------------------------------------------------------------
      */

      controlCalidad: this.fb.nonNullable.group({

        cumpleEspecificaciones: [
          false
        ],

        aparienciaAceptable: [
          false
        ],

        olorAceptable: [
          false
        ],

        colorAceptable: [
          false
        ],

        texturaAceptable: [
          false
        ],

        observaciones: [
          '',
          Validators.maxLength(1000)
        ]

      }),


      /*
      |--------------------------------------------------------------------------
      | TEMPERATURAS
      |--------------------------------------------------------------------------
      */

      temperaturaRecepcion: [
        null as number | null
      ],

      temperaturaVehiculo: [
        null as number | null
      ],

      temperaturaProducto: [
        null as number | null
      ],

      unidadTemperatura: [
        '°C',
        Validators.required
      ],


      /*
      |--------------------------------------------------------------------------
      | DESINFECCIÓN
      |--------------------------------------------------------------------------
      */

      desinfeccion: this.fb.nonNullable.group({

        realizada: [
          false
        ],

        productoUtilizado: [
          '',
          Validators.maxLength(150)
        ],

        concentracion: [
          '',
          Validators.maxLength(100)
        ],

        tiempoContacto: [
          '',
          Validators.maxLength(50)
        ],

        observaciones: [
          '',
          Validators.maxLength(1000)
        ]

      }),


      /*
      |--------------------------------------------------------------------------
      | OBSERVACIONES GENERALES
      |--------------------------------------------------------------------------
      */

      observaciones: [
        '',
        Validators.maxLength(2000)
      ],


      /*
      |--------------------------------------------------------------------------
      | ESTADO
      |--------------------------------------------------------------------------
      */

      estado: [
        true
      ],


      /*
      |--------------------------------------------------------------------------
      | DETALLE
      |--------------------------------------------------------------------------
      |
      | Una recepción puede contener múltiples productos y/o materias
      | primas.
      |
      */

      detalles: this.fb.array([])

    });


  /*
  |--------------------------------------------------------------------------
  | GETTERS
  |--------------------------------------------------------------------------
  */

  get editando(): boolean {

    return !!this.recepcion;

  }


  get detalles(): FormArray {

    return this.form.get(
      'detalles'
    ) as FormArray;

  }


  /*
  |--------------------------------------------------------------------------
  | INICIALIZACIÓN
  |--------------------------------------------------------------------------
  */

  ngOnInit(): void {

    this.cargarCatalogos();

    if (!this.recepcion) {

      this.agregarDetalle();

      return;

    }

    this.cargarRecepcion();

  }


  /*
  |--------------------------------------------------------------------------
  | CARGAR CATÁLOGOS
  |--------------------------------------------------------------------------
  |
  | Aquí posteriormente conectaremos:
  |
  | ProveedorService
  | VehiculosService
  | LugarAreaService
  | ProductosService
  | MateriasPrimasService
  |
  */

  cargarCatalogos(): void {

    /*
     * Pendiente conectar servicios.
     *
     * No colocamos datos quemados porque estos valores
     * provienen de maestros.
     */

  }


  /*
  |--------------------------------------------------------------------------
  | CARGAR RECEPCIÓN PARA EDICIÓN
  |--------------------------------------------------------------------------
  */

  cargarRecepcion(): void {

    if (!this.recepcion) {

      return;

    }



    this.form.patchValue({

      numeroRecepcion:
        this.recepcion.numeroRecepcion,

      fecha:
        this.recepcion.fecha,

      horaRecepcion:
        this.recepcion.horaRecepcion,

      lote:
        this.recepcion.lote,

      proveedorId:
        this.recepcion.proveedorId,

      vehiculoId:
        this.recepcion.vehiculoId,

      lugarAreaId:
        this.recepcion.lugarAreaId,

      temperaturaRecepcion:
        this.recepcion.temperaturaRecepcion,

      temperaturaVehiculo:
        this.recepcion.temperaturaVehiculo,

      temperaturaProducto:
        this.recepcion.temperaturaProducto,

      unidadTemperatura:
        this.recepcion.unidadTemperatura,

      observaciones:
        this.recepcion.observaciones,

      estado:
        this.recepcion.estado

    });


    /*
     * VERIFICACIÓN
     */

    if (this.recepcion.verificacionRecepcion) {

      this.form.controls
        .verificacionRecepcion
        .patchValue(
          this.recepcion.verificacionRecepcion
        );

    }


    /*
     * CONTROL DE CALIDAD
     */

    if (this.recepcion.controlCalidad) {

      this.form.controls
        .controlCalidad
        .patchValue(
          this.recepcion.controlCalidad
        );

    }


    /*
     * DESINFECCIÓN
     */

    if (this.recepcion.desinfeccion) {

      this.form.controls
        .desinfeccion
        .patchValue(
          this.recepcion.desinfeccion
        );

    }


    /*
     * DETALLES
     */

    this.detalles.clear();

    if (
      this.recepcion.detalles &&
      this.recepcion.detalles.length > 0
    ) {

      this.recepcion.detalles.forEach(detalle => {

        this.agregarDetalle(detalle);

      }
      );

    } else {

      this.agregarDetalle();

    }

  }


  /*
  |--------------------------------------------------------------------------
  | CREAR DETALLE
  |--------------------------------------------------------------------------
  */

  agregarDetalle(
    detalle?: any
  ): void {

    const grupo =
      this.fb.nonNullable.group({

        tipo: [
          detalle?.tipo ?? 'PRODUCTO',
          Validators.required
        ],

        productoId: [
          detalle?.productoId ?? ''
        ],

        materiaPrimaId: [
          detalle?.materiaPrimaId ?? ''
        ],

        cantidad: [
          detalle?.cantidad ?? null,
          [
            Validators.required,
            Validators.min(0.01)
          ]
        ],

        unidadMedida: [
          detalle?.unidadMedida ?? '',
          Validators.required
        ],

        lote: [
          detalle?.lote ?? '',
          Validators.maxLength(100)
        ],

        fechaVencimiento: [
          detalle?.fechaVencimiento ?? ''
        ],

        temperatura: [
          detalle?.temperatura ?? null
        ],

        observaciones: [
          detalle?.observaciones ?? '',
          Validators.maxLength(500)
        ]

      });

    this.detalles.push(grupo);

  }


  /*
  |--------------------------------------------------------------------------
  | ELIMINAR DETALLE
  |--------------------------------------------------------------------------
  */

  eliminarDetalle(
    index: number
  ): void {

    if (
      this.detalles.length === 1
    ) {

      Swal.fire({

        title: 'Detalle requerido',

        text:
          'La recepción debe tener al menos un producto o materia prima.',

        icon: 'warning'

      });

      return;

    }

    this.detalles.removeAt(index);

  }


  /*
  |--------------------------------------------------------------------------
  | CAMBIO DE TIPO DE DETALLE
  |--------------------------------------------------------------------------
  */

  cambiarTipoDetalle(
    index: number
  ): void {

    const detalle =
      this.detalles.at(index);

    const tipo =
      detalle.get('tipo')?.value;


    if (tipo === 'PRODUCTO') {

      detalle.patchValue({

        materiaPrimaId: ''

      });

    }


    if (tipo === 'MATERIA_PRIMA') {

      detalle.patchValue({

        productoId: ''

      });

    }

  }


  /*
  |--------------------------------------------------------------------------
  | GUARDAR
  |--------------------------------------------------------------------------
  */

  // guardar(): void {

  //   this.form.markAllAsTouched();


  //   if (this.form.invalid) {

  //     Swal.fire({

  //       title: 'Formulario incompleto',

  //       text:
  //         'Verifica los campos obligatorios antes de continuar.',

  //       icon: 'warning'

  //     });

  //     return;

  //   }


  //   if (this.loading()) {

  //     return;

  //   }


  //   if (this.detalles.length === 0) {

  //     Swal.fire({

  //       title: 'Detalle requerido',

  //       text:
  //         'Debes agregar al menos un producto o materia prima.',

  //       icon: 'warning'

  //     });

  //     return;

  //   }


  //   this.loading.set(true);


  //   const value =
  //     this.form.getRawValue();


  //   const body: CreateRecepcion = {

  //     numeroRecepcion:
  //       value.numeroRecepcion.trim(),

  //     fecha:
  //       value.fecha,

  //     horaRecepcion:
  //       value.horaRecepcion,

  //     lote:
  //       value.lote.trim(),

  //     proveedorId:
  //       value.proveedorId,

  //     vehiculoId:
  //       value.vehiculoId,

  //     lugarAreaId:
  //       value.lugarAreaId,

  //     verificacionRecepcion:
  //       value.verificacionRecepcion,

  //     controlCalidad:
  //       value.controlCalidad,

  //     temperaturaRecepcion:
  //       value.temperaturaRecepcion,

  //     temperaturaVehiculo:
  //       value.temperaturaVehiculo,

  //     temperaturaProducto:
  //       value.temperaturaProducto,

  //     unidadTemperatura:
  //       value.unidadTemperatura,

  //     desinfeccion:
  //       value.desinfeccion,

  //     observaciones:
  //       value.observaciones.trim(),

  //     estado:
  //       value.estado,

  //     detalles:
  //       value.detalles

  //   };


  //   const request = this.editando

  //     ? this.service.update(
  //       this.recepcion!.id,
  //       body as UpdateRecepcion
  //     )

  //     : this.service.create(
  //       body
  //     );


  //   request.subscribe({

  //     next: response => {

  //       this.loading.set(false);


  //       Swal.fire({

  //         title: this.editando
  //           ? 'Recepción actualizada'
  //           : 'Recepción creada',

  //         text:
  //           response.message,

  //         icon: 'success',

  //         timer: 1800,

  //         showConfirmButton: false

  //       });


  //       this.dialogRef.close(true);

  //     },


  //     error: error => {

  //       this.loading.set(false);


  //       Swal.fire({

  //         title: 'Error',

  //         text:
  //           error?.error?.message ??
  //           'No fue posible guardar la recepción.',

  //         icon: 'error'

  //       });

  //     }

  //   });

  // }
  guardar(): void {
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      Swal.fire({
        title: 'Formulario incompleto',
        text: 'Verifica los campos obligatorios antes de continuar.',
        icon: 'warning'
      });
      return;
    }

    if (this.loading()) return;

    if (this.detalles.length === 0) {
      Swal.fire({
        title: 'Detalle requerido',
        text: 'Debes agregar al menos un producto o materia prima.',
        icon: 'warning'
      });
      return;
    }

    this.loading.set(true);

    const value = this.form.getRawValue();

    // 1. Mapeo estructurado para resolver el tipo 'unknown[]' y la clave 'tipoItem'
    const detallesMapeados: CreateDetalleRecepcion[] = value.detalles.map((d: any) => ({
      tipoItem: d.tipo as 'PRODUCTO' | 'MATERIA_PRIMA',
      productoId: d.productoId || undefined,
      materiaPrimaId: d.materiaPrimaId || undefined,
      cantidad: Number(d.cantidad) || 0,
      unidadMedida: d.unidadMedida,
      lote: d.lote ? d.lote.trim() : undefined,
      observaciones: d.observaciones ? d.observaciones.trim() : undefined
    }));

    // 2. Construcción del arreglo de temperaturas filtrando o con fallback numérico (evita 'null')
    const temperaturasMapeadas: CreateTemperaturaRecepcion[] = [];

    if (value.temperaturaRecepcion !== null && value.temperaturaRecepcion !== undefined) {
      temperaturasMapeadas.push({
        tipoProducto: 'Recepcion',
        temperatura: Number(value.temperaturaRecepcion),
        unidadTemperatura: value.unidadTemperatura
      });
    }

    if (value.temperaturaVehiculo !== null && value.temperaturaVehiculo !== undefined) {
      temperaturasMapeadas.push({
        tipoProducto: 'Vehiculo',
        temperatura: Number(value.temperaturaVehiculo),
        unidadTemperatura: value.unidadTemperatura
      });
    }

    if (value.temperaturaProducto !== null && value.temperaturaProducto !== undefined) {
      temperaturasMapeadas.push({
        tipoProducto: 'Producto',
        temperatura: Number(value.temperaturaProducto),
        unidadTemperatura: value.unidadTemperatura
      });
    }

    // 3. Objeto CreateRecepcion totalmente alineado con los tipos
    const body: CreateRecepcion = {
      numeroRecepcion: value.numeroRecepcion.trim(),
      fecha: value.fecha,
      horaRecepcion: value.horaRecepcion,
      lote: value.lote.trim(),
      proveedorId: value.proveedorId,
      vehiculoId: value.vehiculoId,
      lugarAreaId: value.lugarAreaId,

      verificacion: value.verificacionRecepcion,
      controlCalidad: value.controlCalidad,
      desinfeccion: value.desinfeccion,
      observaciones: value.observaciones.trim(),
      estado: value.estado,

      detalles: detallesMapeados,
      temperaturas: temperaturasMapeadas
    };

    const request = this.editando
      ? this.service.update(this.recepcion!.id, body as UpdateRecepcion)
      : this.service.create(body);

    request.subscribe({
      next: response => {
        this.loading.set(false);
        Swal.fire({
          title: this.editando ? 'Recepción actualizada' : 'Recepción creada',
          text: response.message,
          icon: 'success',
          timer: 1800,
          showConfirmButton: false
        });
        this.dialogRef.close(true);
      },
      error: error => {
        this.loading.set(false);
        Swal.fire({
          title: 'Error',
          text: error?.error?.message ?? 'No fue posible guardar la recepción.',
          icon: 'error'
        });
      }
    });
  }


  /*
  |--------------------------------------------------------------------------
  | CANCELAR
  |--------------------------------------------------------------------------
  */

  cancelar(): void {

    if (this.loading()) {

      return;

    }

    this.dialogRef.close(false);

  }

}
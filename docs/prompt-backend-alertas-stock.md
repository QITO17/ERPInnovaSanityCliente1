# Prompt para implementar alertas de stock en el backend

Implementa en el backend las configuraciones y alertas de stock que consume el frontend Angular del módulo de inventario. Conserva la arquitectura, ORM, convenciones de respuesta, autenticación, auditoría y manejo de errores existentes. No inventes un segundo cálculo de existencias: reutiliza la misma fuente de verdad de `GET /api/inventario/existencias` y sus reglas de movimientos clasificados.

## 1. Persistencia

Crea una entidad/tabla `configuraciones_stock` con:

- `id` UUID, clave primaria.
- `producto_id` UUID, FK obligatoria.
- `bodega_id` UUID, FK obligatoria.
- `stock_minimo` decimal(15,3), obligatorio, mayor o igual a cero.
- `punto_reorden` decimal(15,3), obligatorio, mayor o igual a `stock_minimo`.
- `stock_maximo` decimal(15,3), nullable; cuando exista debe ser mayor o igual a `punto_reorden`.
- `activo` boolean, default `true`.
- Campos de auditoría usados por el proyecto (`createdAt`, `updatedAt` y usuario si aplica).
- Restricción única para `(producto_id, bodega_id)`.

El producto y la bodega deben existir. Define el comportamiento ante productos o bodegas inactivos de acuerdo con el resto del sistema, pero no borres históricamente la configuración.

## 2. Endpoint de escritura (upsert)

Implementa:

```http
PUT /api/inventario/configuraciones-stock/:productoId/:bodegaId
```

Body:

```json
{
  "stockMinimo": "10.000",
  "puntoReorden": "25.000",
  "stockMaximo": "60.000",
  "activo": true
}
```

`stockMaximo` puede ser `null`. Recibe y devuelve cantidades como strings decimales con máximo tres decimales, sin convertirlas a `number` de punto flotante. Realiza un upsert atómico por producto+bodega. Rechaza negativos, `stockMinimo > puntoReorden` y `puntoReorden > stockMaximo` con HTTP 422 y un mensaje claro.

Protege este endpoint con el mismo permiso que actualmente representa ajustes/configuración de inventario (`Inventario.Ajustar`), ya que el frontend usa ese permiso para mostrar el botón. Si se decide crear `Inventario.ConfigurarStock`, informa que el frontend debe cambiar esa comprobación y agrega el permiso a roles/migraciones.

Respuesta esperada siguiendo el wrapper estándar del proyecto:

```json
{
  "success": true,
  "message": "Configuración de stock actualizada.",
  "data": {
    "id": "uuid",
    "productoId": "uuid",
    "bodegaId": "uuid",
    "stockMinimo": "10.000",
    "puntoReorden": "25.000",
    "stockMaximo": "60.000",
    "activo": true
  }
}
```

## 3. Integración con existencias

Amplía `GET /api/inventario/existencias` sin romper sus filtros ni paginación actuales. Acepta el filtro opcional:

```text
estadoStock=AGOTADO|CRITICO|BAJO|NORMAL|SIN_CONFIGURAR|INDETERMINADO
```

Cada fila debe conservar sus campos actuales y agregar:

```json
{
  "stockMinimo": "10.000",
  "puntoReorden": "25.000",
  "stockMaximo": "60.000",
  "estadoStock": "BAJO",
  "cantidadSugerida": "7.000"
}
```

Si no existe una configuración activa, los tres niveles y `cantidadSugerida` son `null`, y `estadoStock` es `SIN_CONFIGURAR`.

El estado debe calcularse sobre el inventario total del producto+bodega en su unidad base, sumando todos sus lotes y fechas de vencimiento. Aunque `/existencias` devuelva varias filas por lotes, todas las filas de una misma combinación producto+bodega deben recibir el mismo estado y niveles. No compares el mínimo contra cada lote individual.

Reglas de prioridad:

1. Si hay movimientos sin sentido/clasificación y por ello el disponible no es confiable: `INDETERMINADO`.
2. Sin configuración activa: `SIN_CONFIGURAR`.
3. Disponible `<= 0`: `AGOTADO`.
4. Disponible `<= stockMinimo`: `CRITICO`.
5. Disponible `<= puntoReorden`: `BAJO`.
6. En otro caso: `NORMAL`.

Calcula `cantidadSugerida = max(puntoReorden - disponibleTotal, 0)`. Mantén `null` cuando el estado sea `SIN_CONFIGURAR` o `INDETERMINADO`.

Aplica `estadoStock` antes de paginar. Evita consultas N+1: agrega/join de configuraciones y saldos en la consulta o servicio correspondiente.

## 4. Metadata del listado

En `data.metadata.resumenAlertas`, devuelve conteos globales después de aplicar los demás filtros (`bodegaId`, `productoId`, categoría, código), pero antes de aplicar `estadoStock` y antes de paginar:

```json
{
  "resumenAlertas": {
    "agotados": 2,
    "criticos": 4,
    "bajos": 7,
    "normales": 31,
    "sinConfigurar": 5,
    "indeterminados": 1
  }
}
```

Cuenta combinaciones únicas producto+bodega, no filas/lotes, para evitar inflar el resumen. `filas`, `total`, `pagina` y `limite` deben mantener el contrato paginado existente; `total` sí debe reflejar el filtro `estadoStock` cuando venga informado.

## 5. Calidad y compatibilidad

- Agrega migración reversible e índices adecuados.
- Agrega validación DTO/esquema y documentación OpenAPI si el proyecto la usa.
- Agrega pruebas unitarias de todos los límites, especialmente igualdad con mínimo/reorden, inventario negativo, configuración inactiva y disponible indeterminado.
- Agrega pruebas de integración del upsert, autorización, filtro, paginación y conteos únicos cuando hay varios lotes.
- No cambies el significado actual de `inventarioDisponible === null`: el frontend lo presenta como pendiente de clasificación y nunca debe tratarse como cero.
- Devuelve errores con el wrapper y formato actuales para que el frontend pueda mostrar `error.error.message`.

Al terminar, entrega un resumen de archivos modificados, migración creada, decisiones relevantes y ejemplos reales de request/response ejecutados en pruebas.

## 6. Consolidación por familia y proveedor

El estado de stock operativo debe calcularse por familia de producto y unidad base, sumando todas las existencias de esa familia aunque provengan de proveedores, lotes o bodegas diferentes. Una fila con saldo cero no debe quedar como `AGOTADO`, `CRITICO` o `BAJO` si el total consolidado de la familia es suficiente.

Usa como clave principal `familia_mp_carnica_id` cuando exista. Para productos sin familia configurada, usa `producto_id` como clave de respaldo; nunca agrupes solamente por nombre. Todos los productos de una familia deben tener una unidad base compatible. Si existen unidades incompatibles y no hay conversión configurada, devuelve `INDETERMINADO` en lugar de sumar cantidades heterogéneas.

Cada fila de `/api/inventario/existencias` debe incluir además:

```json
{
  "familiaMpCarnicaId": "uuid-familia",
  "familiaMpCarnica": { "id": "uuid-familia", "nombre": "Pollo Ala Congelado" },
  "inventarioDisponibleFamilia": "100.000",
  "estadoStockFamilia": "NORMAL",
  "stockMinimoFamilia": "20.000",
  "puntoReordenFamilia": "40.000",
  "cantidadSugeridaFamilia": "0.000"
}
```

El resumen de alertas y el filtro `estadoStock` deben utilizar `estadoStockFamilia` y contar familias únicas, no combinaciones producto+bodega. El detalle por bodega se conserva para conteos, traslados y kardex, pero no genera una alerta independiente.

Ejemplo obligatorio de prueba: la misma familia tiene `0.000 kg` en una bodega y `100.000 kg` en otra. El total familiar debe ser `100.000 kg`; ambas filas deben exponer el mismo `estadoStockFamilia`, y la familia debe contarse una sola vez en `resumenAlertas`.

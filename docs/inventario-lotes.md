# Lotes y vencimientos

En este checkout sólo se encontró el frontend, sin un contrato publicado de búsqueda dedicada de lotes. No se añadieron rutas HTTP supuestas.

El selector usa GET /api/inventario/kardex con productoId, bodegaId, fechaDesde y fechaHasta (seis meses calendario, zona America/Bogota). Recorre todas las páginas y distingue unidad + lote + vencimiento. La búsqueda de texto tiene una espera de 250 ms y cancela peticiones previas. Las opciones sin movimientos en ese período no se ofrecen.

Al seleccionar, GET /api/inventario/existencias se consulta sin fechas y se recorren todas sus páginas. Se utiliza inventarioDisponible de la combinación exacta; no se suma el kardex ni se sustituye null por cero. No encontrar una combinación impide agregarla.

Para un buscador dedicado más eficiente, el backend debe publicar una ruta y su contrato: filtros productoId, bodegaId, fechaDesde, fechaHasta, texto de lote y paginación; resultados únicos con unidadMedidaId, lote nullable y fechaVencimiento nullable. El período limita los movimientos que habilitan opciones, no el saldo acumulado. Se debe soportar cancelación del lado cliente y paginación estable.

## Cambio de vencimiento en traslados

El vencimiento sigue siendo de sólo lectura. El modelo de captura conserva fechaVencimientoOriginal separada de fechaVencimiento. Hasta confirmar un nuevo contrato, se envía únicamente fechaVencimiento original en el body actual.

Antes de habilitar su edición, el backend debe aceptar fechas de origen y destino separadas: validar y descontar stock por la fecha original, registrar la entrada con la fecha destino, conservar ambas en la operación, devolverlas al consultar y considerar ambas en la idempotencia y transacción atómica. Los nombres definitivos de esos campos deben acordarse con el backend.

AJN/AJS/TRN/TRS son etiquetas visuales derivadas de origen y EN/SA; no se envían como tipos reales.

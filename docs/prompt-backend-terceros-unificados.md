# Prompt backend: clientes y proveedores unificados

Implementa un modelo unificado de terceros. Clientes y proveedores se almacenan en una sola entidad/tabla y pueden tener ambos roles simultáneamente, pero deben conservar recursos REST separados: `/api/clientes` y `/api/proveedores`. Este documento reemplaza cualquier instrucción anterior que indicara crear tablas independientes.

## Persistencia

Crea o adapta `terceros` con identificación única normalizada por `tipoDocumento + numeroDocumento`, campos comunes (`razonSocial` nullable, `nombreComercial`, `telefono`, `nombreContactoTelefono`, `email`, `direccion`, `ciudad`, `estado`) y roles internos `esCliente`/`esProveedor`. Los indicadores de rol nunca se reciben del frontend ni se exponen como campos editables.

El correo `emailFacturacionElectronica` es obligatorio cuando el tercero tiene rol cliente, debe ser válido e independiente de `email`. Puede ser nullable para un tercero que sólo sea proveedor. La presentación usa `razonSocial ?? nombreComercial ?? numeroDocumento`.

Conserva documentos opcionales `camaraComercio` y `rut`, máximo uno vigente de cada tipo por tercero. Admite PDF/JPEG/PNG hasta 10 MB con validación de firma, nombres internos seguros y descarga autenticada.

## Recursos REST

Implementa GET lista/detalle, POST, PUT y DELETE para:

```http
/api/clientes
/api/proveedores
```

POST y PUT aceptan JSON cuando no hay archivos y `multipart/form-data` cuando existen `camaraComercio` o `rut`. Convierte `estado="true"|"false"` explícitamente. En PUT, un archivo ausente conserva el actual.

En POST busca primero por identificación normalizada:

- Si no existe, crea el tercero y asigna el rol del recurso utilizado.
- Si existe únicamente con el otro rol, agrega el nuevo rol y actualiza los campos recibidos sin duplicar el tercero.
- Si ya posee el mismo rol, responde HTTP 409.
- Al agregar el rol cliente, exige `emailFacturacionElectronica`.

DELETE no debe borrar el tercero compartido: retira solamente el rol correspondiente. Si después no conserva ningún rol y no tiene relaciones, aplica la política de eliminación del proyecto. Si existen relaciones que impiden retirar el rol, responde 409 con mensaje claro.

GET `/api/clientes` sólo devuelve terceros con rol cliente; GET `/api/proveedores` sólo terceros con rol proveedor. No expongas `esCliente` ni `esProveedor` en las respuestas públicas salvo que exista un endpoint administrativo específico.

## Contrato de campos

Campos comunes: `tipoDocumento`, `numeroDocumento`, `razonSocial`, `nombreComercial`, `telefono`, `nombreContactoTelefono`, `email`, `direccion`, `ciudad`, `estado`, `camaraComercio`, `rut`.

Sólo clientes incluyen y requieren `emailFacturacionElectronica`. Proveedores no lo reciben ni lo muestran.

Cada documento devuelve `id`, `nombreOriginal`, `url`, `mimeType` y `tamano`. La URL debe descargarse con JWT Bearer mediante HttpClient; no debe depender de una pestaña pública ni exponer una ruta física.

Respeta `{ success, message, data }` y devuelve mensajes útiles en 404, 409 y 422.

## Seguridad y permisos

- Clientes: `Clientes.Ver`, `Clientes.Crear`, `Clientes.Editar`, `Clientes.Eliminar`.
- Proveedores: `Proveedores.Ver`, `Proveedores.Crear`, `Proveedores.Editar`, `Proveedores.Eliminar`.
- Todas las rutas requieren JWT Bearer.
- Autoriza también la descarga documental según cualquiera de los roles permitidos del tercero.

## Pruebas

Prueba CRUD por cada recurso, creación nueva, conversión proveedor→cliente y cliente→proveedor sin duplicar, 409 dentro del mismo recurso, retiro de un solo rol, correo de facturación obligatorio sólo para clientes, JSON sin archivos, multipart con uno/dos archivos, conservación y reemplazo documental, `estado=false`, descarga autenticada, validaciones 422 y permisos 403.

Entrega migración reversible, pruebas ejecutadas y ejemplos reales de requests/responses para ambos recursos.

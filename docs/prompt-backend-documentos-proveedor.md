# Prompt para alinear el backend de proveedores

Implementa los siguientes cambios en el backend de proveedores respetando la arquitectura, ORM, autenticación, autorización, auditoría, formato `ApiResponse` y manejo de errores existentes. El frontend Angular ya está preparado para este contrato.

## Requerimientos funcionales

1. `razonSocial` deja de ser obligatoria. Debe aceptar string vacío o ausencia del campo y persistirse como `null` o string vacío de forma consistente. Ajusta entidad, migración, DTO y validaciones. No elimines la obligatoriedad de `tipoDocumento` ni `numeroDocumento`.
2. Agrega el campo opcional `nombreContactoTelefono` para indicar la persona o cargo al que pertenece el teléfono, por ejemplo `Juan Pérez - Gerente`. Usa un límite razonable, recomendado 150 caracteres.
3. Permite cargar dos documentos opcionales del proveedor:
   - `camaraComercio`: certificado de Cámara de Comercio.
   - `rut`: Registro Único Tributario. El requerimiento original decía “TUR”; se normalizó a RUT. Confirma si el dominio realmente utiliza otro documento antes de renombrar este campo.
4. Los documentos no son obligatorios al crear ni al editar un proveedor.

## Contrato HTTP

Modifica sin cambiar las rutas actuales:

```http
POST /api/proveedores
PUT  /api/proveedores/:id
```

Ambas rutas deben aceptar `multipart/form-data`. Campos de texto enviados por el frontend:

```text
tipoDocumento
numeroDocumento
razonSocial
nombreComercial
telefono
nombreContactoTelefono
email
direccion
ciudad
estado
```

Archivos opcionales:

```text
camaraComercio
rut
```

Como compatibilidad, conserva soporte para `application/json` si otros consumidores ya lo usan. Convierte correctamente `estado`, que en multipart llega como string `"true"` o `"false"`; nunca uses conversión booleana basada sólo en que el string exista.

En una actualización:

- Si un archivo no viene en la petición, conserva el documento existente.
- Si llega uno nuevo, reemplaza la referencia de manera atómica y elimina el archivo anterior sólo después de guardar correctamente el nuevo y confirmar la transacción.
- No interpretes un campo ausente como solicitud de eliminación.

## Validaciones y almacenamiento

- Formatos permitidos: PDF, JPEG y PNG.
- Tamaño máximo: 10 MB por archivo.
- Valida el contenido real/firma del archivo además del MIME declarado por el cliente.
- Genera nombres internos aleatorios; nunca uses directamente el nombre suministrado para una ruta física.
- Evita path traversal y ejecución de archivos.
- Almacena los archivos mediante el servicio de almacenamiento ya utilizado por el proyecto. Si no existe, crea una abstracción de almacenamiento para que pueda cambiarse de disco local a objeto/S3 posteriormente.
- Guarda al menos nombre original, clave/ruta interna, MIME, tamaño y fecha de carga.
- Los documentos contienen información sensible: no expongas rutas físicas. Entrega una URL autenticada o un endpoint de descarga autorizado.
- Ante archivo inválido responde HTTP 422; ante proveedor inexistente, HTTP 404; conserva el formato de errores del proyecto con `message`.

Puedes modelar los documentos en columnas específicas o en una tabla relacionada. Prefiere una tabla relacionada si ya existe infraestructura documental. Debe quedar inequívoco cuál documento es `CAMARA_COMERCIO` y cuál es `RUT`, y debe existir como máximo uno vigente de cada tipo por proveedor.

## Respuestas de consulta

Actualiza `GET /api/proveedores` y `GET /api/proveedores/:id` para incluir:

```json
{
  "id": "uuid",
  "tipoDocumento": "NIT",
  "numeroDocumento": "900123456-1",
  "razonSocial": null,
  "nombreComercial": "Proveedor del Norte",
  "telefono": "3001234567",
  "nombreContactoTelefono": "Juan Pérez - Gerente",
  "email": "correo@empresa.com",
  "direccion": "...",
  "ciudad": "Medellín",
  "estado": true,
  "camaraComercio": {
    "id": "uuid",
    "nombreOriginal": "camara-comercio.pdf",
    "url": "/api/proveedores/uuid/documentos/uuid/descarga",
    "mimeType": "application/pdf",
    "tamano": 245678
  },
  "rut": {
    "id": "uuid",
    "nombreOriginal": "rut.pdf",
    "url": "/api/proveedores/uuid/documentos/uuid/descarga",
    "mimeType": "application/pdf",
    "tamano": 198765
  }
}
```

Cuando no exista un documento, devuelve `null`. La propiedad `url` debe poder abrirse desde una pestaña autenticada del frontend. Si la API requiere encabezado Bearer y una URL directa no funciona, implementa una estrategia segura de URL firmada de corta duración o informa que el frontend debe descargar como Blob mediante HttpClient.

## Compatibilidad de presentación

Como `razonSocial` ahora es opcional, cualquier búsqueda, ordenamiento, mensaje o representación del proveedor en backend debe usar este fallback:

```text
razonSocial ?? nombreComercial ?? numeroDocumento
```

No produzcas errores al ordenar o filtrar valores `null`.

## Pruebas requeridas

- Crear proveedor sin razón social y sin documentos.
- Crear con ambos documentos.
- Crear con `nombreContactoTelefono`.
- Rechazar tipo de archivo y tamaño inválidos.
- Editar datos sin enviar archivos y comprobar que se conservan.
- Reemplazar sólo uno de los dos documentos y conservar el otro.
- Comprobar conversión de `estado=false` desde multipart.
- Consultar lista y detalle con documentos presentes y ausentes.
- Verificar autorización de descarga y que no se expongan rutas físicas.
- Verificar rollback y limpieza de archivos huérfanos cuando falle la transacción.

Al terminar, ejecuta migraciones y pruebas, y entrega un resumen de archivos modificados, decisiones de almacenamiento y ejemplos reales de request/response.

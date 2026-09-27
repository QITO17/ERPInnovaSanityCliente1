# Prompt para implementar el maestro de clientes en el backend

Implementa un maestro de clientes alineado con el frontend Angular existente. Usa la arquitectura, ORM, convenciones REST, autenticación, autorización, auditoría, almacenamiento documental y wrapper `ApiResponse` ya usados por el proyecto. El maestro es similar al de proveedores, pero debe ser una entidad y recurso independiente porque tendrá futuras relaciones con facturación y ventas.

## Modelo

Crea entidad/tabla `clientes` con:

- `id`: UUID, PK.
- `tipoDocumento`: obligatorio (`NIT`, `CC`, `CE`; usa el catálogo existente si aplica).
- `numeroDocumento`: obligatorio.
- `razonSocial`: opcional/nullable.
- `nombreComercial`: opcional.
- `telefono`: opcional.
- `nombreContactoTelefono`: opcional, máximo recomendado 150 caracteres. Identifica persona y/o cargo asociado al teléfono.
- `email`: correo general opcional, pero válido cuando se informe.
- `emailFacturacionElectronica`: obligatorio, formato email, máximo recomendado 254 caracteres. Se reservará para la futura integración de facturación electrónica y no debe sustituirse silenciosamente por `email`.
- `direccion`: opcional.
- `ciudad`: opcional.
- `estado`: boolean, default `true`.
- Campos estándar de auditoría del proyecto.

Agrega una restricción única normalizada para tipo+número de documento, acorde con las reglas actuales del sistema. Define índices para búsquedas por documento, razón social, nombre comercial y correo de facturación.

El nombre de presentación debe resolverse como:

```text
razonSocial ?? nombreComercial ?? numeroDocumento
```

## Documentos opcionales

Cada cliente puede tener como máximo un documento vigente de cada tipo:

- `camaraComercio`: Cámara de Comercio.
- `rut`: Registro Único Tributario.

Ambos son opcionales. Acepta PDF, JPEG y PNG, máximo 10 MB por archivo. Valida firma/contenido real, no sólo extensión o MIME declarado. Usa nombres internos aleatorios, evita path traversal y no expongas rutas físicas. Reutiliza el servicio o tabla documental implementado para proveedores si existe, manteniendo la relación con el cliente y el tipo documental.

## Endpoints

Implementa:

```http
GET    /api/clientes
GET    /api/clientes/:id
POST   /api/clientes
PUT    /api/clientes/:id
DELETE /api/clientes/:id
```

`POST` y `PUT` deben aceptar `multipart/form-data` con los campos:

```text
tipoDocumento
numeroDocumento
razonSocial
nombreComercial
telefono
nombreContactoTelefono
email
emailFacturacionElectronica
direccion
ciudad
estado
camaraComercio (archivo opcional)
rut (archivo opcional)
```

Conserva soporte para `application/json` si es una convención o necesidad de otros consumidores. En multipart convierte explícitamente `estado="true"|"false"`; el string `"false"` debe producir el booleano `false`.

En `PUT`, si no llega un archivo, conserva el existente. Si llega uno nuevo, reemplázalo de manera atómica y elimina el anterior sólo después de confirmar el almacenamiento y la transacción. No interpretes ausencia como eliminación. Si se necesita eliminación explícita, crea un endpoint separado y autorizado.

`DELETE` debe seguir la política actual de maestros. Si el cliente ya tiene relaciones comerciales/fiscales, evita borrado físico y usa inactivación o responde con conflicto según las reglas del sistema.

## Respuesta esperada

Lista y detalle deben incluir:

```json
{
  "id": "uuid",
  "tipoDocumento": "NIT",
  "numeroDocumento": "900123456-1",
  "razonSocial": null,
  "nombreComercial": "Cliente del Norte",
  "telefono": "3001234567",
  "nombreContactoTelefono": "Ana Gómez - Compras",
  "email": "contacto@cliente.com",
  "emailFacturacionElectronica": "facturacion@cliente.com",
  "direccion": "Calle 1 # 2-3",
  "ciudad": "Medellín",
  "estado": true,
  "camaraComercio": {
    "id": "uuid",
    "nombreOriginal": "camara.pdf",
    "url": "/api/clientes/uuid/documentos/uuid/descarga",
    "mimeType": "application/pdf",
    "tamano": 123456
  },
  "rut": null
}
```

Las URLs documentales deben funcionar de forma segura para el frontend autenticado. Si se usa Bearer y una pestaña directa no puede enviar el token, utiliza URL firmada de corta duración o documenta un endpoint Blob para ajustar el frontend.

## Validación y errores

- Rechaza correo de facturación ausente o inválido con HTTP 422 y mensaje claro.
- Valida también el correo general cuando no esté vacío.
- Rechaza documentos duplicados con HTTP 409.
- Proveedor y cliente pueden compartir número de documento porque son maestros independientes; la unicidad se aplica dentro de clientes.
- Devuelve 404 para cliente inexistente.
- Mantén el formato de error actual con `message`, consumido por Angular.
- Protege las rutas con permisos equivalentes a `Clientes.Ver`, `Clientes.Crear`, `Clientes.Editar` y `Clientes.Eliminar`, creando permisos/migraciones/roles si el sistema los utiliza.

## Pruebas requeridas

- CRUD completo.
- Crear sin razón social ni documentos.
- Exigir y validar `emailFacturacionElectronica`.
- Permitir un correo general distinto al de facturación.
- Guardar `nombreContactoTelefono`.
- Crear con ambos documentos y consultar sus metadatos.
- Editar sin archivos conservando los existentes.
- Reemplazar sólo un archivo.
- Validar tipos, tamaño y seguridad de archivos.
- Convertir correctamente `estado=false` desde multipart.
- Evitar duplicados por tipo+número de documento.
- Probar autorización y política de eliminación con relaciones.
- Probar rollback y limpieza de archivos huérfanos.

Al finalizar, ejecuta migraciones y pruebas y entrega: archivos modificados, esquema/migración, permisos creados, estrategia de almacenamiento y ejemplos reales de request/response.

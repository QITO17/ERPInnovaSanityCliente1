# Mantener los manuales

La fuente de la ayuda y de los PDF es `public/manuales/contenido.json`. La pantalla `/manuales` carga ese archivo; no hay una segunda redacción para los documentos.

1. Revisa la pantalla real antes de modificar una guía. Conserva los nombres de botones y las condiciones para guardar o confirmar.
2. Edita el JSON. Mantén los identificadores para conservar los enlaces compartidos. Actualiza `version` y `updatedAt` cuando corresponda.
3. Ejecuta `python scripts/generar-manuales.py` con Python y los paquetes `reportlab` y `pypdf` instalados. Puedes usar el Python del runtime de Codex si estás trabajando desde Codex.
4. Revisa visualmente los PDF generados. Los documentos que consume la app quedan en `public/manuales/`; la copia del manual completo para entregar queda en `output/pdf/`.
5. Ejecuta `npm run manuales:verificar`, las pruebas de manuales y la compilación. El verificador comprueba enlaces relacionados, archivos y huellas del contenido para detectar documentos desactualizados.

No incluyas contraseñas, usuarios reales, datos de clientes ni capturas con datos personales. Las guías explican tareas; los permisos de cada operación se validan en sus módulos. La ruta de ayuda requiere sesión, y los PDF son documentación general distribuida como recurso estático.

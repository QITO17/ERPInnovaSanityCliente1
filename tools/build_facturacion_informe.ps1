$ErrorActionPreference = 'Stop'

$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$outDir = Join-Path $root 'entregables'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$docxPath = Join-Path $outDir 'Propuesta_facturacion_electronica_e_infraestructura_El_Principe.docx'
$pdfPath = Join-Path $outDir 'Propuesta_facturacion_electronica_e_infraestructura_El_Principe.pdf'
$logoPath = Join-Path $root 'public\assets\logos\logo_1.png'

$wdAlignLeft = 0
$wdAlignCenter = 1
$wdAlignRight = 2
$wdAlignJustify = 3
$wdPageBreak = 7
$wdCollapseEnd = 0
$wdFormatDocumentDefault = 16
$wdExportFormatPDF = 17
$wdFieldPage = 33
$wdFieldNumPages = 26
$wdLineStyleSingle = 1
$wdBorderBottom = -3
$wdColorAutomatic = -16777216

function RGB([int]$r, [int]$g, [int]$b) { return $r + 256*$g + 65536*$b }
$red = RGB 190 24 40
$darkRed = RGB 120 16 28
$gold = RGB 235 181 28
$ink = RGB 37 43 51
$muted = RGB 95 103 112
$light = RGB 247 244 238
$softRed = RGB 252 235 237
$softGold = RGB 255 248 218
$green = RGB 28 116 78
$white = RGB 255 255 255

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
$doc = $word.Documents.Add()

function Set-CellShade($cell, [int]$color) {
  $cell.Shading.BackgroundPatternColor = $color
}

function Set-CellText($cell, [string]$text, [bool]$bold = $false, [int]$color = $ink, [double]$size = 9.5, [int]$align = $wdAlignLeft) {
  $cell.Range.Text = $text
  $cell.Range.Font.Name = 'Aptos'
  $cell.Range.Font.Size = $size
  $cell.Range.Font.Bold = [int]$bold
  $cell.Range.Font.Color = $color
  $cell.Range.ParagraphFormat.Alignment = $align
  $cell.Range.ParagraphFormat.SpaceAfter = 0
  $cell.VerticalAlignment = 1
}

function Add-Para([string]$text, [double]$size = 10.5, [bool]$bold = $false, [int]$color = $ink, [int]$align = $wdAlignLeft, [double]$after = 6, [double]$before = 0, [double]$line = 13.2) {
  $p = $doc.Paragraphs.Add()
  $p.Range.Text = $text
  $p.Range.Font.Name = 'Aptos'
  $p.Range.Font.Size = $size
  $p.Range.Font.Bold = [int]$bold
  $p.Range.Font.Color = $color
  $p.Format.Alignment = $align
  $p.Format.SpaceBefore = $before
  $p.Format.SpaceAfter = $after
  $p.Format.LineSpacingRule = 4
  $p.Format.LineSpacing = $line
  return $p
}

function Add-Heading([string]$text, [int]$level = 1) {
  $p = $doc.Paragraphs.Add()
  $p.Range.Text = $text
  $p.OutlineLevel = $level
  $p.Range.Font.Name = 'Aptos Display'
  if ($level -eq 1) { $p.Range.Font.Size = 16; $p.Range.Font.Color = $darkRed; $p.Format.SpaceBefore = 14; $p.Format.SpaceAfter = 7 }
  elseif ($level -eq 2) { $p.Range.Font.Size = 12.5; $p.Range.Font.Color = $red; $p.Format.SpaceBefore = 10; $p.Format.SpaceAfter = 5 }
  else { $p.Range.Font.Size = 11.5; $p.Range.Font.Color = $ink; $p.Format.SpaceBefore = 8; $p.Format.SpaceAfter = 4 }
  $p.Range.Font.Bold = 1
  $p.KeepWithNext = $true
  return $p
}

function Add-Bullet([string]$text) {
  $p = Add-Para $text 10.2 $false $ink $wdAlignLeft 4 0 12.7
  $p.Range.ListFormat.ApplyBulletDefault()
  $p.LeftIndent = $word.InchesToPoints(0.32)
  $p.FirstLineIndent = $word.InchesToPoints(-0.18)
}

function Add-Number([string]$text) {
  $p = Add-Para $text 10.2 $false $ink $wdAlignLeft 5 0 12.7
  $p.Range.ListFormat.ApplyNumberDefault()
  $p.LeftIndent = $word.InchesToPoints(0.36)
  $p.FirstLineIndent = $word.InchesToPoints(-0.2)
}

function Add-Callout([string]$label, [string]$text, [int]$fill = $softGold) {
  $range = $doc.Range($doc.Content.End - 1, $doc.Content.End - 1)
  $table = $doc.Tables.Add($range, 1, 1)
  $table.AllowAutoFit = $false
  $table.Columns.Item(1).Width = $word.InchesToPoints(6.35)
  $table.Borders.Enable = 0
  Set-CellShade $table.Cell(1,1) $fill
  Set-CellText $table.Cell(1,1) "$label`r$text" $false $ink 10
  $table.Cell(1,1).Range.Paragraphs.Item(1).Range.Font.Bold = 1
  $table.Cell(1,1).Range.Paragraphs.Item(1).Range.Font.Color = $darkRed
  $table.Cell(1,1).TopPadding = 8; $table.Cell(1,1).BottomPadding = 8; $table.Cell(1,1).LeftPadding = 10; $table.Cell(1,1).RightPadding = 10
  $doc.Paragraphs.Add() | Out-Null
}

function Add-Table([string[]]$headers, [object[][]]$rows, [double[]]$widths) {
  $range = $doc.Range($doc.Content.End - 1, $doc.Content.End - 1)
  $table = $doc.Tables.Add($range, $rows.Count + 1, $headers.Count)
  $table.AllowAutoFit = $false
  $table.Borders.Enable = 1
  $table.Borders.OutsideColor = RGB 210 210 210
  $table.Borders.InsideColor = RGB 224 224 224
  for ($c=1; $c -le $headers.Count; $c++) {
    $table.Columns.Item($c).Width = $word.InchesToPoints($widths[$c-1])
    Set-CellShade $table.Cell(1,$c) $darkRed
    Set-CellText $table.Cell(1,$c) $headers[$c-1] $true $white 9.2 $wdAlignLeft
  }
  for ($r=0; $r -lt $rows.Count; $r++) {
    for ($c=0; $c -lt $headers.Count; $c++) {
      Set-CellText $table.Cell($r+2,$c+1) ([string]$rows[$r][$c]) $false $ink 9.1 $wdAlignLeft
      if (($r % 2) -eq 1) { Set-CellShade $table.Cell($r+2,$c+1) $light }
      $table.Cell($r+2,$c+1).TopPadding = 5; $table.Cell($r+2,$c+1).BottomPadding = 5; $table.Cell($r+2,$c+1).LeftPadding = 6; $table.Cell($r+2,$c+1).RightPadding = 6
    }
  }
  $table.Rows.Item(1).HeadingFormat = $true
  $table.Range.ParagraphFormat.SpaceAfter = 0
  $doc.Paragraphs.Add() | Out-Null
  return $table
}

function Add-Link([string]$label, [string]$url) {
  $p = $doc.Paragraphs.Add()
  $p.Range.Font.Name = 'Aptos'
  $p.Range.Font.Size = 9
  $p.Range.Font.Color = $muted
  $p.Format.SpaceAfter = 4
  $p.Range.Text = "${label}: "
  $anchor = $doc.Range($p.Range.End - 1, $p.Range.End - 1)
  $doc.Hyperlinks.Add($anchor, $url, '', '', $url) | Out-Null
}

function Add-PageBreak { $doc.Range($doc.Content.End - 1, $doc.Content.End - 1).InsertBreak($wdPageBreak) }

# Page geometry and base style
foreach ($section in $doc.Sections) {
  $section.PageSetup.PageWidth = $word.InchesToPoints(8.5)
  $section.PageSetup.PageHeight = $word.InchesToPoints(11)
  $section.PageSetup.TopMargin = $word.InchesToPoints(0.72)
  $section.PageSetup.BottomMargin = $word.InchesToPoints(0.68)
  $section.PageSetup.LeftMargin = $word.InchesToPoints(0.82)
  $section.PageSetup.RightMargin = $word.InchesToPoints(0.82)
  $section.PageSetup.HeaderDistance = $word.InchesToPoints(0.32)
  $section.PageSetup.FooterDistance = $word.InchesToPoints(0.35)
}
$normal = $doc.Styles.Item('Normal')
$normal.Font.Name = 'Aptos'
$normal.Font.Size = 10.5
$normal.Font.Color = $ink
$normal.ParagraphFormat.SpaceAfter = 6

# Cover - executive briefing pattern
$p = $doc.Paragraphs.Add()
$p.Format.Alignment = $wdAlignCenter
$p.Format.SpaceAfter = 8
$p.Range.InlineShapes.AddPicture($logoPath, $false, $true) | Out-Null
$p.Range.InlineShapes.Item(1).LockAspectRatio = $true
$p.Range.InlineShapes.Item(1).Width = $word.InchesToPoints(1.6)

$p = Add-Para 'PROPUESTA EJECUTIVA' 10 $true $red $wdAlignCenter 10 4 12
Add-Para 'Facturación electrónica e infraestructura en la nube' 25 $true $darkRed $wdAlignCenter 9 0 28 | Out-Null
Add-Para 'Productos de Pollo El Príncipe' 16 $true $ink $wdAlignCenter 4 0 19 | Out-Null
Add-Para 'Hoja de ruta para completar el sistema, operar en producción y cumplir con la DIAN' 11.5 $false $muted $wdAlignCenter 20 0 15 | Out-Null

$range = $doc.Range($doc.Content.End - 1, $doc.Content.End - 1)
$meta = $doc.Tables.Add($range, 3, 2)
$meta.AllowAutoFit = $false
$meta.Columns.Item(1).Width = $word.InchesToPoints(1.65)
$meta.Columns.Item(2).Width = $word.InchesToPoints(4.55)
$meta.Borders.Enable = 0
$labels = @('Estado revisado','Arquitectura actual','Fecha de referencia')
$values = @('Proyecto reportado al 70%','Angular en Vercel + API en Render + PostgreSQL en Neon','28 de septiembre de 2026')
for ($i=1; $i -le 3; $i++) {
  Set-CellShade $meta.Cell($i,1) $softRed
  Set-CellText $meta.Cell($i,1) $labels[$i-1] $true $darkRed 9.5
  Set-CellText $meta.Cell($i,2) $values[$i-1] $false $ink 9.5
  $meta.Cell($i,1).TopPadding=7; $meta.Cell($i,1).BottomPadding=7; $meta.Cell($i,2).TopPadding=7; $meta.Cell($i,2).BottomPadding=7
}
$doc.Paragraphs.Add() | Out-Null
Add-Callout 'Decisión solicitada' 'Aprobar la fase final del desarrollo, una infraestructura mínima de producción y la integración con un proveedor tecnológico autorizado por la DIAN.' $softGold
Add-Para 'Documento de planeación. Los costos son estimados en USD y COP, no incluyen impuestos, retenciones, comisiones bancarias ni la tarifa del proveedor tecnológico.' 8.5 $false $muted $wdAlignCenter 0 12 10.5 | Out-Null

Add-PageBreak
Add-Heading '1. Resumen ejecutivo' 1 | Out-Null
Add-Callout 'Recomendación' 'Lanzar con Vercel Pro, Render Pro con un servicio de 1 CPU y 2 GB de RAM, y Neon Launch. Presupuesto base estimado: USD 112,19 al mes; presupuesto aprobado con reserva del 15%: USD 129,02, aproximadamente COP 516.000 al mes.' $softGold
Add-Para 'El proyecto ya tiene una base amplia para administrar la operación: autenticación, roles y permisos, maestros, clientes, proveedores, materias primas, productos, bodegas, vehículos, recepción, inventario, calidad y producción. La revisión del repositorio encontró 537 archivos en src y cerca de 1,37 MB de código fuente. La facturación electrónica aún no figura como módulo funcional, aunque ya existen campos de correo de facturación en clientes.' 10.5 $false $ink $wdAlignJustify 7 0 13.2 | Out-Null
Add-Para 'El 30% restante no debe entenderse solamente como pantallas. Incluye integración tributaria, endurecimiento de seguridad, parametrización de producción, pruebas, observabilidad, respaldos, contingencia y acompañamiento de salida. En facturación electrónica, el mayor riesgo no es generar un PDF: es emitir el XML correcto, firmarlo, enviarlo a validación previa, conservar la trazabilidad y manejar rechazos o indisponibilidad.' 10.5 $false $ink $wdAlignJustify 7 0 13.2 | Out-Null

Add-Heading 'Cifras para aprobar' 2 | Out-Null
$rows = [object[][]]@(
  @('Infraestructura recomendada','USD 112,19/mes','COP 448.760/mes'),
  @('Reserva operativa 15%','USD 16,83/mes','COP 67.320/mes'),
  @('Presupuesto mensual sugerido','USD 129,02/mes','COP 516.080/mes'),
  @('Presupuesto anual sugerido','USD 1.548,24/año','COP 6.192.960/año')
)
Add-Table @('Concepto','USD','Equivalente presupuestal') $rows @(2.65,1.55,2.15) | Out-Null
Add-Para 'Conversión usada para presupuestar: COP 4.000 por USD. Es una tasa redondeada deliberadamente conservadora; el cobro real variará con la tasa de la tarjeta, impuestos y fecha de pago.' 8.8 $false $muted $wdAlignLeft 5 | Out-Null

Add-PageBreak
Add-Heading '2. Estado actual del proyecto' 1 | Out-Null
Add-Para 'La solución revisada es un front-end Angular 21 con protección de rutas, manejo de sesión JWT, interceptores HTTP y control de permisos. Consume una API separada, hoy referenciada en varios servicios como https://back-bombones-elprincipe.onrender.com/api. La arquitectura declarada por el solicitante ubica el front-end en Vercel, la API en Render y PostgreSQL en Neon.' 10.5 $false $ink $wdAlignJustify 7 0 13.2 | Out-Null

$rows = [object[][]]@(
  @('Administración','Usuarios, roles, permisos y menús','Base sólida; requiere auditoría y matriz final de permisos.'),
  @('Maestros','Clientes, proveedores, productos, materias primas, bodegas, áreas, vehículos y cargos','Aprovechable para datos fiscales, productos y terceros.'),
  @('Operación','Recepción e inventario','Debe conectarse con existencias, ventas y documentos soporte.'),
  @('Producción','Fórmulas, órdenes y control','Aporta trazabilidad de costos y producto terminado.'),
  @('Calidad','Configuración, formatos, inspecciones y acciones correctivas','Eleva el volumen de datos, archivos y consultas.'),
  @('Facturación','No se encontró una ruta o módulo completo de emisión electrónica','Pendiente crítico para completar el alcance comercial.')
)
Add-Table @('Área','Evidencia en el proyecto','Lectura para el cierre') $rows @(1.15,2.3,2.9) | Out-Null

Add-Heading 'Brechas antes de producción' 2 | Out-Null
Add-Bullet 'Centralizar la URL de la API por ambiente; todavía hay endpoints localhost codificados directamente.'
Add-Bullet 'Construir ventas/facturas, consecutivos, impuestos, medios de pago, notas crédito y notas débito.'
Add-Bullet 'Definir integración con DIAN mediante proveedor tecnológico o desarrollo propio.'
Add-Bullet 'Agregar colas y reintentos para procesos asíncronos, correo y contingencias.'
Add-Bullet 'Implementar monitoreo, alertas, bitácora de auditoría, copias de seguridad y prueba de restauración.'
Add-Bullet 'Completar pruebas de integración, seguridad, carga y aceptación de usuarios.'

Add-PageBreak
Add-Heading '3. Cómo funcionaría la facturación electrónica' 1 | Out-Null
Add-Para 'Para este proyecto se recomienda que El Príncipe sea el facturador electrónico y que el sistema se conecte por API con un proveedor tecnológico autorizado. Así, la aplicación conserva la experiencia operativa y los datos del negocio, mientras el proveedor resuelve la firma, transmisión y cambios técnicos del ecosistema DIAN.' 10.5 $false $ink $wdAlignJustify 7 0 13.2 | Out-Null

$steps = @(
  'Registrar la venta. El usuario selecciona cliente, productos, cantidades, descuentos, impuestos, forma y medio de pago.',
  'Validar datos. El sistema comprueba NIT o documento, responsabilidades fiscales, correo, resolución, prefijo, existencias y totales.',
  'Reservar el consecutivo. El backend asigna la numeración autorizada sin permitir duplicados, incluso con usuarios concurrentes.',
  'Generar el documento electrónico. Se arma la representación tributaria estructurada, incluyendo impuestos, referencias y el identificador correspondiente.',
  'Firmar y transmitir. El proveedor tecnológico o la capa especializada firma digitalmente y envía el documento al servicio de validación previa.',
  'Procesar la respuesta. Si es aceptado, se guarda la respuesta y se cambia el estado a validado. Si es rechazado, se conserva el error y se permite corregir.',
  'Entregar al cliente. Se genera la representación gráfica y se envía junto con el documento validado al correo de facturación.',
  'Conservar y auditar. Se guardan XML, PDF, respuesta, eventos, usuario, fecha, intentos y relación con inventario y cartera.'
)
foreach ($s in $steps) { Add-Number $s }

Add-Callout 'Regla de control' 'Una factura solo debe marcarse como emitida cuando la respuesta de validación y sus archivos asociados estén almacenados. Los reintentos deben ser idempotentes para evitar documentos duplicados.' $softRed

Add-Heading 'Estados sugeridos' 2 | Out-Null
$rows = [object[][]]@(
  @('BORRADOR','La venta puede editarse; no consume numeración.'),
  @('PENDIENTE_ENVIO','Documento generado y listo para transmisión.'),
  @('EN_VALIDACION','Solicitud enviada; se espera respuesta.'),
  @('VALIDADA','Aceptada y lista para entrega al adquirente.'),
  @('RECHAZADA','La DIAN o el proveedor reportó errores corregibles.'),
  @('CONTINGENCIA','Emisión temporal bajo el procedimiento aplicable.'),
  @('ANULACION_LOGICA','No borra el documento; deriva en nota o evento según corresponda.')
)
Add-Table @('Estado','Uso') $rows @(1.65,4.7) | Out-Null

Add-PageBreak
Add-Heading '4. Alcance funcional y técnico propuesto' 1 | Out-Null
Add-Heading 'Módulo visible para usuarios' 2 | Out-Null
Add-Bullet 'Crear, consultar y filtrar facturas; vista de detalle con historial completo.'
Add-Bullet 'Parametrizar impuestos, resolución, prefijos, formas y medios de pago.'
Add-Bullet 'Emitir notas crédito y débito con referencia al documento original.'
Add-Bullet 'Descargar PDF y XML; reenviar por correo sin volver a emitir.'
Add-Bullet 'Panel de pendientes, rechazadas, contingencias y consumo de numeración.'
Add-Bullet 'Permisos separados para crear, emitir, anular, descargar y administrar configuración.'

Add-Heading 'Servicios de backend' 2 | Out-Null
$rows = [object[][]]@(
  @('Ventas y cálculo','Totales, descuentos, impuestos, redondeos y medios de pago.'),
  @('Numeración','Consecutivos transaccionales por prefijo y resolución.'),
  @('Documentos electrónicos','Construcción, firma/integración, envío, consulta y reintento.'),
  @('Archivos','Almacenamiento duradero de XML, PDF y respuestas; no usar disco efímero.'),
  @('Notificaciones','Correo al cliente y alertas internas sobre rechazos.'),
  @('Auditoría','Quién hizo qué, cuándo, desde dónde y con qué resultado.'),
  @('Cola de trabajos','Procesar envíos y correos sin bloquear la pantalla del usuario.'),
  @('Observabilidad','Métricas, logs, trazas, alertas y tablero de salud.')
)
Add-Table @('Componente','Responsabilidad') $rows @(1.85,4.5) | Out-Null

Add-Heading 'Datos mínimos adicionales' 2 | Out-Null
Add-Para 'Encabezado y detalle de factura, impuestos por línea, pagos, resolución y rangos, consecutivos, documentos electrónicos, respuestas de validación, notas, eventos, archivos, historial de estados, intentos de transmisión y bitácora de auditoría. Los datos fiscales del cliente deben versionarse en la factura para que cambios posteriores no alteren documentos históricos.' 10.5 $false $ink $wdAlignJustify 6 0 13.2 | Out-Null

Add-PageBreak
Add-Heading '5. Ruta de habilitación ante la DIAN' 1 | Out-Null
Add-Para 'La DIAN permite tres modos de operación: servicio gratuito, desarrollo propio o proveedor tecnológico. Para una empresa cuyo objetivo principal es producir y comercializar alimentos, la ruta con proveedor tecnológico reduce riesgo y tiempo. El software propio da mayor control, pero obliga a mantener la compatibilidad normativa, firma digital, pruebas y operación especializada.' 10.5 $false $ink $wdAlignJustify 7 0 13.2 | Out-Null

$rows = [object[][]]@(
  @('Facturación gratuita DIAN','Bajo costo y cumplimiento básico','Operación separada del ERP; más trabajo manual e integración limitada','Contingencia o volumen muy bajo.'),
  @('Proveedor tecnológico','Salida más rápida, API especializada y mantenimiento normativo','Tarifa externa y dependencia contractual','Recomendado para el lanzamiento.'),
  @('Desarrollo propio','Control total e integración profunda','Mayor costo, pruebas, firma, soporte y riesgo regulatorio','Evaluar solo con escala y equipo dedicado.')
)
Add-Table @('Modalidad','Ventaja','Implicación','Recomendación') $rows @(1.25,1.55,2.25,1.3) | Out-Null

Add-Heading 'Pasos organizacionales' 2 | Out-Null
Add-Number 'Confirmar RUT, responsabilidades, representante legal, correo registrado y obligación de facturar.'
Add-Number 'Elegir y contratar el modo de operación; si es proveedor tecnológico, verificar que esté autorizado por la DIAN.'
Add-Number 'Obtener o renovar el certificado de firma digital según la modalidad escogida.'
Add-Number 'Registrar el software o asociación, ingresar al ambiente de habilitación y ejecutar el set de pruebas aplicable.'
Add-Number 'Solicitar rangos de numeración electrónica y talonario de contingencia en MUISCA, y asociarlos correctamente.'
Add-Number 'Definir fecha de inicio, pasar a producción y validar con contabilidad los primeros documentos.'

Add-Callout 'Importante' 'No confundir ser facturador con convertirse en proveedor tecnológico. El Príncipe puede usar software propio para sí mismo o contratar un proveedor autorizado; prestar el servicio a terceros exige un proceso adicional y requisitos específicos.' $softGold

Add-PageBreak
Add-Heading '6. Por qué se necesita infraestructura robusta' 1 | Out-Null
Add-Para 'No se justifica un servidor grande solamente porque el proyecto esté al 70%. Se justifica una infraestructura con capacidad reservada, monitoreo y recuperación porque la facturación, el inventario y la producción se convierten en procesos de negocio críticos. La recomendación inicial de 1 CPU y 2 GB de RAM para la API es moderada, no excesiva, y puede escalarse con métricas reales.' 10.5 $false $ink $wdAlignJustify 7 0 13.2 | Out-Null

$rows = [object[][]]@(
  @('Concurrencia','Usuarios de recepción, inventario, calidad, producción y facturación consultan y escriben al mismo tiempo.','CPU, pool de conexiones y consultas optimizadas.'),
  @('Picos de cierre','Cierres de turno o de mes concentran generación de documentos, reportes y correos.','Memoria suficiente, cola de trabajos y escalamiento.'),
  @('Validación externa','La DIAN o el proveedor pueden responder lento o temporalmente no estar disponibles.','Reintentos, timeouts, idempotencia y persistencia.'),
  @('Archivos y trazabilidad','Cada documento produce archivos y evidencia que deben conservarse.','Almacenamiento de objetos y políticas de retención.'),
  @('Continuidad','Una caída impide facturar, despachar o consultar inventario.','Instancias sin suspensión, alertas, backups y restauración.'),
  @('Seguridad','Se procesan datos comerciales, fiscales y credenciales.','Gestión de secretos, TLS, mínimos privilegios y auditoría.')
)
Add-Table @('Motivo','Impacto en el negocio','Respuesta técnica') $rows @(1.25,2.8,2.3) | Out-Null

Add-Heading 'Qué significa potente en este caso' 2 | Out-Null
Add-Bullet 'API siempre activa: evitar el modo gratuito que se suspende por inactividad.'
Add-Bullet 'Memoria suficiente para ejecutar la aplicación, generar documentos y mantener conexiones sin reinicios.'
Add-Bullet 'Base de datos con cómputo pagado, copias y ventana de restauración acorde al riesgo.'
Add-Bullet 'Separar archivos de la base de datos y del disco efímero del servidor.'
Add-Bullet 'Capacidad de crecer vertical u horizontalmente sin rediseñar toda la solución.'

Add-PageBreak
Add-Heading '7. Costos estimados de nube' 1 | Out-Null
Add-Para 'Estimación preparada con precios públicos consultados el 28 de septiembre de 2026. Neon factura por uso; para hacerlo comparable se modelan horas activas promedio y almacenamiento. Vercel y Render pueden generar cargos adicionales por consumo, ancho de banda, asientos, compilación u otros servicios.' 10.3 $false $ink $wdAlignJustify 7 0 13 | Out-Null

$rows = [object[][]]@(
  @('Piloto controlado','Vercel Pro USD 20; Render 0,5 CPU/512 MB USD 7; Neon Launch: 55 CU-h + 5 GB aprox. USD 7,58','USD 34,58','COP 138.320','Validación y pocos usuarios; backend limitado.'),
  @('Producción recomendada','Vercel Pro USD 20; Render Pro USD 25 + API 1 CPU/2 GB USD 25; Neon Launch: 365 CU-h + 10 GB aprox. USD 42,19','USD 112,19','COP 448.760','Base operativa seria y escalable.'),
  @('Crecimiento','Vercel USD 20-60; Render Pro USD 25 + API 2 CPU/4 GB USD 85 + worker 1 CPU/2 GB USD 25; Neon Scale: 730 CU-h + 20 GB aprox. USD 169,06','USD 324-364','COP 1.296.000-1.456.000','Mayor concurrencia, cola separada y requisitos avanzados.')
)
Add-Table @('Escenario','Composición estimada','Total/mes','COP/mes','Uso') $rows @(1.05,2.65,0.8,1.05,1.05) | Out-Null

Add-Heading 'Detalle del escenario recomendado' 2 | Out-Null
$rows = [object[][]]@(
  @('Vercel Pro','Front-end, CDN, despliegues y controles de gasto','20,00'),
  @('Render Pro workspace','Colaboración, retención de logs y entorno de producción','25,00'),
  @('Render Web Service 1 CPU / 2 GB','API principal siempre disponible','25,00'),
  @('Neon Launch compute','0,5 CU promedio x 730 h x USD 0,106','38,69'),
  @('Neon Launch storage','10 GB-mes x USD 0,35','3,50'),
  @('TOTAL BASE','','112,19'),
  @('TOTAL + 15% RESERVA','','129,02')
)
$t = Add-Table @('Servicio','Supuesto','USD/mes') $rows @(2.0,3.5,0.85)
Set-CellShade $t.Cell(7,1) $softGold; Set-CellShade $t.Cell(7,2) $softGold; Set-CellShade $t.Cell(7,3) $softGold
Set-CellShade $t.Cell(8,1) $softRed; Set-CellShade $t.Cell(8,2) $softRed; Set-CellShade $t.Cell(8,3) $softRed
for ($c=1; $c -le 3; $c++) { $t.Cell(7,$c).Range.Font.Bold=1; $t.Cell(8,$c).Range.Font.Bold=1 }

Add-Para 'No incluidos: dominio, proveedor tecnológico de facturación, certificado digital si aplica, servicio de correo transaccional, almacenamiento de objetos, soporte contable, impuestos, WAF avanzado, monitoreo externo ni horas de desarrollo.' 8.8 $false $muted $wdAlignLeft 4 | Out-Null

Add-PageBreak
Add-Heading '8. Recomendación de arquitectura' 1 | Out-Null
Add-Heading 'Distribución de responsabilidades' 2 | Out-Null
$rows = [object[][]]@(
  @('Vercel','Aplicación Angular estática, CDN, TLS y despliegues del front-end.','No guardar secretos tributarios en el navegador.'),
  @('Render','API, autenticación, reglas de negocio, integración de facturación y procesos programados.','Instancia pagada; variables secretas; health checks.'),
  @('Neon','PostgreSQL transaccional: terceros, inventario, producción, facturas, estados y auditoría.','Pool de conexiones, índices, PITR y pruebas de restauración.'),
  @('Almacenamiento de objetos','XML, PDF, respuestas y adjuntos.','Cifrado, acceso privado y retención.'),
  @('Proveedor tecnológico','Firma/transmisión, validación, consulta y soporte normativo.','Contrato, SLA, sandbox, webhooks y portabilidad de archivos.'),
  @('Correo transaccional','Entrega y reenvío de documentos al cliente.','SPF, DKIM, trazabilidad y rebotes.')
)
Add-Table @('Capa','Función','Condición') $rows @(1.45,2.7,2.2) | Out-Null

Add-Heading 'Controles no negociables' 2 | Out-Null
Add-Bullet 'Ambientes separados para desarrollo, pruebas y producción.'
Add-Bullet 'Secretos fuera del código y rotación de credenciales.'
Add-Bullet 'Backups automáticos con ensayo de recuperación, no solo copia existente.'
Add-Bullet 'Logs con datos sensibles enmascarados y retención definida.'
Add-Bullet 'Alertas por API caída, errores 5xx, rechazos, cola acumulada y base de datos saturada.'
Add-Bullet 'Política de contingencia documentada y probada con usuarios.'

Add-Callout 'Criterio de escalamiento' 'Subir de 1 CPU/2 GB a 2 CPU/4 GB cuando, de forma sostenida, la CPU supere 70%, la memoria supere 75%, aumente la latencia p95 o la cola no se vacíe dentro del objetivo acordado.' $softGold

Add-PageBreak
Add-Heading '9. Plan de trabajo para completar el 30%' 1 | Out-Null
$rows = [object[][]]@(
  @('1. Descubrimiento y diseño','1-2 semanas','Definición fiscal con contador; proveedor; modelo de datos; UX; criterios de aceptación.'),
  @('2. Núcleo de ventas','2-3 semanas','Factura, detalle, impuestos, pagos, numeración, inventario y permisos.'),
  @('3. Integración electrónica','2-4 semanas','Sandbox, emisión, estados, XML/PDF, notas, correo, reintentos y webhooks.'),
  @('4. Infraestructura y seguridad','1-2 semanas en paralelo','Ambientes, secretos, almacenamiento, monitoreo, backups y dominio.'),
  @('5. Habilitación y pruebas','2-3 semanas','Set de pruebas, carga, seguridad, aceptación contable y contingencia.'),
  @('6. Salida controlada','1 semana','Piloto, conciliación diaria, soporte y estabilización.')
)
Add-Table @('Fase','Duración indicativa','Resultado') $rows @(1.65,1.35,3.35) | Out-Null
Add-Para 'Rango orientativo total: 8 a 12 semanas, con actividades paralelas. Depende de la disponibilidad del proveedor, decisiones contables, calidad del backend existente y acceso oportuno a credenciales y ambientes DIAN.' 9 $false $muted $wdAlignLeft 7 | Out-Null

Add-Heading 'Criterios de salida a producción' 2 | Out-Null
Add-Bullet 'El set de habilitación aplicable fue aprobado y los rangos están asociados.'
Add-Bullet 'Una factura de prueba puede crearse, validarse, enviarse y consultarse de extremo a extremo.'
Add-Bullet 'Notas crédito/débito, rechazo, reintento y contingencia fueron probados.'
Add-Bullet 'Inventario y numeración permanecen consistentes ante doble clic, timeout o reintento.'
Add-Bullet 'Existe restauración probada y responsables de soporte definidos.'
Add-Bullet 'Contabilidad aprobó impuestos, redondeos, representación gráfica y reportes.'

Add-Heading 'Decisiones que debe tomar la empresa' 2 | Out-Null
Add-Number 'Aprobar un presupuesto mensual de infraestructura de hasta COP 516.000 para la primera etapa.'
Add-Number 'Solicitar al menos tres cotizaciones de proveedores tecnológicos autorizados y comparar API, SLA, soporte, costo por documento y portabilidad.'
Add-Number 'Nombrar un responsable contable y uno operativo para validar reglas y pruebas.'
Add-Number 'Autorizar el desarrollo del módulo de ventas y facturación como prioridad del 30% restante.'

Add-PageBreak
Add-Heading '10. Riesgos y mitigaciones' 1 | Out-Null
$rows = [object[][]]@(
  @('Cambios normativos o anexos técnicos','Alto','Delegar mantenimiento técnico al proveedor; versionar integraciones y hacer pruebas.'),
  @('Factura duplicada por reintento','Alto','Idempotencia, bloqueo de consecutivo y clave única transaccional.'),
  @('Caída del proveedor o DIAN','Alto','Cola persistente, reintentos, monitoreo y procedimiento de contingencia.'),
  @('Pérdida de XML/PDF','Alto','Almacenamiento de objetos privado, copias y verificación de recuperación.'),
  @('Sobrecosto inesperado','Medio','Límites de gasto, alertas, revisión mensual y reserva del 15%.'),
  @('Datos fiscales incompletos','Medio','Validaciones obligatorias y revisión de maestros antes de emitir.'),
  @('Servidor pequeño en cierres','Medio','Pruebas de carga y escalamiento por métricas, no por intuición.'),
  @('Credenciales expuestas','Alto','Secret manager, rotación, mínimos privilegios y revisión de logs.')
)
Add-Table @('Riesgo','Nivel','Mitigación') $rows @(2.05,0.75,3.55) | Out-Null

Add-Heading 'Conclusión' 2 | Out-Null
Add-Para 'El sistema tiene suficiente avance funcional para justificar su terminación, pero la facturación electrónica cambia el nivel de exigencia: pasa de ser una aplicación administrativa a una plataforma que soporta ingresos, inventario y cumplimiento tributario. La inversión recomendada no es un lujo de capacidad; compra disponibilidad, trazabilidad, margen para picos y una ruta de recuperación.' 10.5 $false $ink $wdAlignJustify 7 0 13.2 | Out-Null
Add-Para 'La decisión más prudente es iniciar con un tamaño moderado y profesional, medir durante los primeros 60 a 90 días y escalar solo cuando los indicadores lo exijan. El presupuesto sugerido de COP 516.000 mensuales cubre la nube base con reserva, pero debe complementarse con la cotización del proveedor tecnológico y los servicios auxiliares.' 10.5 $false $ink $wdAlignJustify 7 0 13.2 | Out-Null

Add-PageBreak
Add-Heading 'Fuentes y supuestos' 1 | Out-Null
Add-Para 'Fuentes oficiales consultadas para requisitos y precios. Las tarifas pueden cambiar; confirmar antes de contratar.' 9.5 $false $muted $wdAlignLeft 8 | Out-Null
Add-Link 'DIAN - Cómo ser facturador electrónico' 'https://www.dian.gov.co/impuestos/factura-electronica/como-hacerlo/Paginas/ser-facturador-electronico.aspx'
Add-Link 'DIAN - Requerimientos para ser facturador electrónico' 'https://micrositios.dian.gov.co/sistema-de-facturacion-electronica/requerimientos-para-ser-facturador-electronico/'
Add-Link 'DIAN - Proveedores tecnológicos autorizados' 'https://micrositios.dian.gov.co/sistema-de-facturacion-electronica/proveedores-tecnologicos/'
Add-Link 'DIAN - Resolución 000165 de 2023' 'https://www.dian.gov.co/normatividad/Normatividad/Resoluci%C3%B3n%20000165%20de%2001-11-2023.pdf'
Add-Link 'Vercel - Pricing' 'https://vercel.com/pricing'
Add-Link 'Render - Pricing' 'https://render.com/pricing'
Add-Link 'Render - Compute plans' 'https://render.com/docs/compute-plans'
Add-Link 'Neon - Plans and pricing model' 'https://neon.com/blog/new-usage-based-pricing'
Add-Link 'Neon - Compute price reduction (rates used)' 'https://neon.com/blog/major-compute-price-reduction-on-neon'

Add-Heading 'Supuestos financieros' 2 | Out-Null
Add-Bullet 'Tasa presupuestal: COP 4.000/USD; no representa una TRM contractual.'
Add-Bullet 'Mes de 730 horas para cargas siempre activas.'
Add-Bullet 'Neon Launch: USD 0,106 por CU-h y USD 0,35 por GB-mes.'
Add-Bullet 'Neon Scale: USD 0,222 por CU-h y USD 0,35 por GB-mes.'
Add-Bullet 'Los consumos reales dependen de actividad, autoscaling, almacenamiento, transferencia y arquitectura.'

Add-Heading 'Base técnica revisada' 2 | Out-Null
Add-Para 'Repositorio local Productos de Pollo El Príncipe: package.json, app.routes.ts, configuración de API, componentes, servicios y módulos disponibles al 28 de septiembre de 2026. No se revisó en este encargo el código del backend, la configuración real de las cuentas cloud ni las facturas actuales de los proveedores.' 9.5 $false $ink $wdAlignJustify 6 | Out-Null

# Header/footer and page numbering
foreach ($section in $doc.Sections) {
  $header = $section.Headers.Item(1)
  $header.Range.Text = 'PRODUCTOS DE POLLO EL PRÍNCIPE  |  PROPUESTA DE FACTURACIÓN E INFRAESTRUCTURA'
  $header.Range.Font.Name = 'Aptos'
  $header.Range.Font.Size = 7.5
  $header.Range.Font.Bold = 1
  $header.Range.Font.Color = $muted
  $header.Range.ParagraphFormat.Alignment = $wdAlignRight
  $header.Range.ParagraphFormat.Borders.Item($wdBorderBottom).LineStyle = $wdLineStyleSingle
  $header.Range.ParagraphFormat.Borders.Item($wdBorderBottom).Color = $gold
  $footer = $section.Footers.Item(1)
  $footer.Range.Text = 'Confidencial - Planeación interna  |  Página '
  $footer.Range.Font.Name = 'Aptos'
  $footer.Range.Font.Size = 8
  $footer.Range.Font.Color = $muted
  $footer.Range.ParagraphFormat.Alignment = $wdAlignCenter
  $r = $footer.Range
  $r.Collapse($wdCollapseEnd)
  $footer.Range.Fields.Add($r, $wdFieldPage) | Out-Null
  $r = $footer.Range
  $r.Collapse($wdCollapseEnd)
  $r.InsertAfter(' de ')
  $r.Collapse($wdCollapseEnd)
  $footer.Range.Fields.Add($r, $wdFieldNumPages) | Out-Null
}

$doc.Fields.Update() | Out-Null
$doc.Repaginate()
$doc.SaveAs2($docxPath, $wdFormatDocumentDefault)
$doc.ExportAsFixedFormat($pdfPath, $wdExportFormatPDF)
$pages = $doc.ComputeStatistics(2)
$doc.Close($false)
$word.Quit()
[System.Runtime.InteropServices.Marshal]::ReleaseComObject($doc) | Out-Null
[System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) | Out-Null
[GC]::Collect(); [GC]::WaitForPendingFinalizers()

Write-Output "DOCX=$docxPath"
Write-Output "PDF=$pdfPath"
Write-Output "PAGES=$pages"

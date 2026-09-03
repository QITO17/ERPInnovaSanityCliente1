$ErrorActionPreference = 'Stop'
$source = 'C:\Users\jahurtado\Downloads\Anexo 1. Listado maestro de documentos (1).xlsx'
$output = Join-Path $PSScriptRoot '.tmp-recepcion.pdf'
$excel = New-Object -ComObject Excel.Application
$excel.Visible = $false
$excel.DisplayAlerts = $false
try {
  $workbook = $excel.Workbooks.Open($source, 0, $true)
  try {
    $sheet = $workbook.Worksheets.Item('Recepción')
    $range = $sheet.UsedRange
    [pscustomobject]@{
      Sheet = $sheet.Name
      Rows = $range.Rows.Count
      Columns = $range.Columns.Count
      PrintArea = $sheet.PageSetup.PrintArea
      Shapes = $sheet.Shapes.Count
    } | Format-List
    for ($row = 1; $row -le $range.Rows.Count; $row++) {
      $values = for ($column = 1; $column -le $range.Columns.Count; $column++) {
        $value = $sheet.Cells.Item($row, $column).Text
        if ($value) { "C${column}=$value" }
      }
      if ($values.Count -gt 0) { "R${row}: " + ($values -join ' | ') }
    }
    $sheet.ExportAsFixedFormat(0, $output)
    "PDF=$output"
  } finally {
    $workbook.Close($false)
  }
} finally {
  $excel.Quit()
  [System.Runtime.InteropServices.Marshal]::ReleaseComObject($excel) | Out-Null
}

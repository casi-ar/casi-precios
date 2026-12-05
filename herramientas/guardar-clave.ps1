# Guarda la clave secreta de Supabase (la que esté copiada en el portapapeles):
#  1) en supabase/.clave-servicio (archivo privado, para que Claude pueda editar la lista)
#  2) como secreto del panel en Cloudflare (para que la lista entre sola dentro del panel)
# La clave no se muestra en pantalla y el portapapeles se limpia al terminar.
$ErrorActionPreference = 'Stop'
$clave = (Get-Clipboard -Raw).Trim()
if (-not ($clave.StartsWith('sb_secret_') -or $clave.StartsWith('eyJ'))) {
  Write-Host ''
  Write-Host 'Lo copiado no parece la clave secreta de Supabase.' -ForegroundColor Red
  Write-Host 'Tiene que empezar con sb_secret_ (o con eyJ si es la clave "service_role"). Copiala de nuevo y volve a correr esto.'
  exit 1
}
$raiz = Split-Path -Parent $PSScriptRoot
$archivo = Join-Path $raiz 'supabase\.clave-servicio'
[System.IO.File]::WriteAllText($archivo, $clave)
Write-Host 'OK: clave guardada en el archivo privado.' -ForegroundColor Green
$web = Join-Path (Split-Path -Parent $raiz) 'casi-web'
Push-Location $web
try {
  $clave | & node .\node_modules\wrangler\bin\wrangler.js secret put SUPABASE_SERVICE_KEY | Out-Null
  Write-Host 'OK: clave cargada en el panel (Cloudflare).' -ForegroundColor Green
} finally { Pop-Location }
Set-Clipboard -Value ' '
Write-Host 'Listo. Ya podes cerrar esta ventana.' -ForegroundColor Green

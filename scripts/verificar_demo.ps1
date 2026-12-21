# Verifica el entorno, corre una conciliacion y guarda la evidencia en salida_verificacion.txt
# Uso (desde la carpeta del proyecto):
#   $env:TOKEN_CONCILIACION = "el-token-del-webhook"
#   .\scripts\verificar_demo.ps1
# Opcional: $env:URL_BASE = "https://tu-tunel.ngrok-free.app"  (por defecto http://localhost:5690)
$ErrorActionPreference = "Continue"
if (-not $env:TOKEN_CONCILIACION) { Write-Host "Define primero: `$env:TOKEN_CONCILIACION = 'token'"; exit 1 }
$base = if ($env:URL_BASE) { $env:URL_BASE.TrimEnd('/') } else { "http://localhost:5690" }
$out = "salida_verificacion.txt"
"Verificacion $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') (hora local)  URL: $base" | Out-File $out -Encoding utf8
function Paso($t) { "`n=== $t ===" | Out-File $out -Append -Encoding utf8 }
Paso "1. docker compose ps"
docker compose ps 2>&1 | Out-File $out -Append -Encoding utf8
Paso "2. Webhook sin token (esperado 403)"
curl.exe -s -o NUL -w "HTTP %{http_code}`n" -X POST "$base/webhook/conciliar" -H "Content-Type: application/json" -d "@body.json" 2>&1 | Out-File $out -Append -Encoding utf8
Paso "3. Webhook con token correcto (esperado 200)"
curl.exe -s -w "`nHTTP %{http_code}`n" -X POST "$base/webhook/conciliar" -H "X-Token-Conciliacion: $env:TOKEN_CONCILIACION" -H "Content-Type: application/json" -d "@body.json" 2>&1 | Out-File $out -Append -Encoding utf8
Paso "4. Trazabilidad de P-101|F-4504 (registro_logs)"
docker compose exec -T pgvector psql -U lab -d lab_rag -c "SELECT paso, dato_clave, categoria, creado_en FROM registro_logs WHERE caso_id = 'P-101|F-4504' ORDER BY id;" 2>&1 | Out-File $out -Append -Encoding utf8
Paso "5. resultados_conciliacion"
docker compose exec -T pgvector psql -U lab -d lab_rag -c "SELECT caso_id, estado, derivacion, diferencia, requiere_revision_humana FROM resultados_conciliacion ORDER BY creado_en;" 2>&1 | Out-File $out -Append -Encoding utf8
Write-Host "Listo. Resultado guardado en $out"

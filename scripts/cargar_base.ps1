# Carga la base de conocimiento en pgvector (equivalente Windows de cargar_base.sh).
# Uso (desde la raíz del repositorio, con los contenedores arriba):
#   $env:GEMINI_KEY="<clave-embeddings>"; $env:PGVECTOR_USER="<usuario>"; $env:PGVECTOR_DB="<base>"
#   powershell -ExecutionPolicy Bypass -File .\scripts\cargar_base.ps1
$ErrorActionPreference = "Stop"
foreach ($v in "GEMINI_KEY","PGVECTOR_USER","PGVECTOR_DB") { if (-not (Get-Item "env:$v" -ErrorAction SilentlyContinue)) { throw "Define la variable de entorno $v (no se guarda en el repositorio)" } }
$raiz = Split-Path $PSScriptRoot -Parent
$base = if ($env:GEMINI_BASE) { $env:GEMINI_BASE } else { "http://localhost:5691/gemini-sim" }
$url = "$base/v1beta/models/gemini-embedding-lab:embedContent"
$utf8 = New-Object System.Text.UTF8Encoding($false)
$filas = @("DELETE FROM procedimientos_conciliacion;"); $i = 0
foreach ($f in (Get-ChildItem "$raiz\base-conocimiento\docs\*.md" | Sort-Object Name)) {
  $i++
  $l = [IO.File]::ReadAllLines($f.FullName, $utf8) | Where-Object { $_.Trim() -ne "" }
  $titulo = $l[0].TrimStart("#"," ").Trim(); $texto = ($l | Select-Object -Skip 1) -join " "
  $cuerpo = @{ content = @{ parts = @(@{ text = "$titulo. $texto" }) } } | ConvertTo-Json -Depth 5
  $r = Invoke-RestMethod -Method Post -Uri $url -Headers @{ "x-goog-api-key" = $env:GEMINI_KEY } -ContentType "application/json; charset=utf-8" -Body ([Text.Encoding]::UTF8.GetBytes($cuerpo))
  $vec = $r.embedding.values
  if ($vec.Count -ne 3072) { throw "$($f.Name): $($vec.Count) dimensiones, se esperaban 3072" }
  $v = ($vec | ForEach-Object { $_.ToString([Globalization.CultureInfo]::InvariantCulture) }) -join ","
  $filas += "INSERT INTO procedimientos_conciliacion (id, titulo, texto, embedding) VALUES ($i, '$($titulo.Replace("'","''"))', '$($texto.Replace("'","''"))', '[$v]');"
}
$sql = "$raiz\base-conocimiento\02_insertar_documentos.sql"
[IO.File]::WriteAllText($sql, ($filas -join "`n") + "`n", $utf8)
Get-Content $sql -Raw | docker compose -f "$raiz\docker-compose.yml" exec -T pgvector psql -U $env:PGVECTOR_USER -d $env:PGVECTOR_DB -v ON_ERROR_STOP=1
docker compose -f "$raiz\docker-compose.yml" exec -T pgvector psql -U $env:PGVECTOR_USER -d $env:PGVECTOR_DB -c "SELECT id, titulo, vector_dims(embedding) AS dimensiones FROM procedimientos_conciliacion ORDER BY id;"

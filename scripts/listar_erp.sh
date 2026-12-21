#!/usr/bin/env bash
# Lista las facturas del ERP del laboratorio (45 en 3 páginas) y marca folios repetidos entre proveedores.
# Uso: ERP_KEY=<clave-erp> ./scripts/listar_erp.sh      (la clave nunca se escribe en el archivo)
set -euo pipefail
: "${ERP_KEY:?Define ERP_KEY con la clave del ERP (no se guarda en el repositorio)}"
BASE="${ERP_BASE:-http://localhost:5691}"
for p in 1 2 3; do
  curl -s -H "X-API-Key: ${ERP_KEY}" "${BASE}/api/v1/facturas?page=${p}&per_page=20"
  echo
  sleep 2.1   # límite: 5 peticiones cada 10 s
done | python3 -c '
import sys, json, collections
filas = []
for linea in sys.stdin:
    linea = linea.strip()
    if linea:
        filas += json.loads(linea).get("datos", [])
print(f"{len(filas)} facturas")
for f in filas: print(f["proveedor"], f["id"], f["monto"], f["estado"])
c = collections.defaultdict(list)
for f in filas: c[f["id"]].append(f["proveedor"])
rep = {k: v for k, v in c.items() if len(v) > 1}
print("Folios en más de un proveedor:", rep or "ninguno")
'

#!/usr/bin/env bash
# Genera los embeddings de base-conocimiento/docs y los carga en pgvector.
# Uso: GEMINI_KEY=<clave-embeddings> PGVECTOR_USER=... PGVECTOR_DB=... ./scripts/cargar_base.sh
set -euo pipefail
: "${GEMINI_KEY:?Define GEMINI_KEY (no se guarda en el repositorio)}"
: "${PGVECTOR_USER:?}"; : "${PGVECTOR_DB:?}"
cd "$(dirname "$0")/../base-conocimiento"
python3 generar_inserts.py
docker compose -f ../docker-compose.yml exec -T pgvector psql -U "$PGVECTOR_USER" -d "$PGVECTOR_DB" -v ON_ERROR_STOP=1 < 02_insertar_documentos.sql
docker compose -f ../docker-compose.yml exec -T pgvector psql -U "$PGVECTOR_USER" -d "$PGVECTOR_DB" -c "SELECT id, titulo, vector_dims(embedding) AS dimensiones FROM procedimientos_conciliacion ORDER BY id;"

-- schema.sql · Proyecto Conciliación de facturas con el ERP (Caso C) · Distribuidora Calbuco SpA
-- Ejecutar una sola vez en el servicio pgvector, antes de importar los workflows:
--   docker compose exec -T pgvector psql -U "$PGVECTOR_USER" -d "$PGVECTOR_DB" -v ON_ERROR_STOP=1 < schema.sql
-- Todos los datos de ejemplo son SINTÉTICOS.

CREATE EXTENSION IF NOT EXISTS vector;

-- 1) Base de conocimiento (procedimientos) para la búsqueda vectorial. Se carga con scripts/cargar_base.*
CREATE TABLE IF NOT EXISTS procedimientos_conciliacion (
  id int PRIMARY KEY,
  titulo text,
  texto text,
  embedding vector(3072)   -- debe coincidir con la dimensión del modelo de embeddings
);

-- 2) Planilla de control (origen de las facturas del período). Sustituye a la hoja de cálculo en esta versión.
CREATE TABLE IF NOT EXISTS planilla_control (
  id serial PRIMARY KEY,
  proveedor text,
  folio text,
  monto_planilla numeric(12,0),
  fecha_emision date NOT NULL     -- el período se delimita por fecha de emisión (extremos incluidos)
);

-- 3) Resultado de cada conciliación (persistencia). caso_id = proveedor|folio, p. ej. P-101|F-4504.
CREATE TABLE IF NOT EXISTS resultados_conciliacion (
  caso_id text PRIMARY KEY,
  run_id text NOT NULL,
  proveedor text NOT NULL,
  folio text NOT NULL,
  monto_planilla numeric(12,0),
  monto_erp numeric(12,0),
  diferencia numeric(12,0),
  estado text NOT NULL CHECK (estado IN
    ('conciliada','diferencia_monto','folio_repetido','no_encontrada','consulta_incompleta','datos_incompletos')),
  derivacion text NOT NULL DEFAULT 'ninguna' CHECK (derivacion IN
    ('ninguna','analista_regla_negocio','analista_baja_confianza','analista_falla_ia')),
  requiere_revision_humana boolean NOT NULL,
  motivo text,
  periodo_desde date,
  periodo_hasta date,
  creado_en timestamp NOT NULL DEFAULT now()
);

-- 4) Registro de pasos y errores (trazabilidad por caso_id; los pasos de la corrida usan caso_id = 'RUN')
CREATE TABLE IF NOT EXISTS registro_logs (
  id serial PRIMARY KEY,
  run_id text,
  caso_id text NOT NULL,
  paso text NOT NULL,
  dato_clave text,
  categoria text,                -- solo errores: transitoria | datos | decision_negocio | credencial
  creado_en timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_logs_caso ON registro_logs (caso_id, id);

-- Datos sintéticos de prueba. Período de prueba: 2026-12-01 a 2026-12-15 (ambos extremos incluidos).
-- Los folios F-4503 y F-4504 existen en el ERP del laboratorio (P-103 / 65.838 y P-101 / 73.757).
INSERT INTO planilla_control (proveedor, folio, monto_planilla, fecha_emision) VALUES
  ('P-103', 'F-4503', 65838, '2026-12-15'),   -- F1 y F4: coincide con el ERP y es el ÚLTIMO día del período (caso límite)
  ('P-101', 'F-4504', 75000, '2026-12-10'),   -- F2: el ERP dice 73.757 -> diferencia_monto de 1.243
  ('P-101', 'F-9999', 50000, '2026-12-12'),   -- E3: no existe en el ERP -> no_encontrada (solo con consulta completa)
  ('P-102', 'F-4520', NULL,  '2026-12-11'),   -- E2: sin monto -> datos_incompletos, no se consulta el ERP
  ('P-103', 'F-4599', 41000, '2026-12-16');   -- F5: emitida el día SIGUIENTE al cierre -> queda fuera del período
-- F3 (mismo folio en dos proveedores, CON-03). El ERP del laboratorio no tiene un folio bajo dos proveedores,
-- así que se usa el folio F-4501, que en el ERP existe solo para P-101: P-101|F-4501 se concilia y P-102|F-4501
-- NO existe (llave compuesta). Período aparte (noviembre) para no alterar la corrida de diciembre: body_f3.json.
INSERT INTO planilla_control (proveedor, folio, monto_planilla, fecha_emision) VALUES
  ('P-101', 'F-4501', 50000, '2026-11-10'),
  ('P-102', 'F-4501', 50000, '2026-11-12');

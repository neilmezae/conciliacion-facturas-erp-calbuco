-- 1) Verificar que todos los vectores tienen 3072 dimensiones (debe devolver una fila por documento)
SELECT id, titulo, vector_dims(embedding) AS dimensiones FROM procedimientos_conciliacion ORDER BY id;

-- 2) Consulta de similitud (la que usa el nodo Postgres del workflow).
--    Reemplazar [vector de la pregunta] por embedding.values de la pregunta (embedContent).
SELECT id, titulo, texto, embedding <-> '[vector de la pregunta]'::vector AS distancia
FROM procedimientos_conciliacion
ORDER BY distancia
LIMIT 1;

-- 3) Control: con el vector exacto de un documento la distancia debe ser 0.
SELECT a.titulo, a.embedding <-> b.embedding AS distancia
FROM procedimientos_conciliacion a, procedimientos_conciliacion b
WHERE a.id = b.id;

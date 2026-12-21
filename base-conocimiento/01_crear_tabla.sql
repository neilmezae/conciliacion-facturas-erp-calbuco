-- Ejecutar en el servicio pgvector del laboratorio (puerto 15432, aparte del Postgres de n8n)
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS procedimientos_conciliacion (
  id int PRIMARY KEY,
  titulo text,
  texto text,
  embedding vector(3072)   -- debe coincidir con la dimensión del modelo de embeddings
);

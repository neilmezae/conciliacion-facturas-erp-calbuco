# Distancias medidas para calibrar el umbral

Medición real: se ejecutó el workflow `Grupo3_AgenteAvance2.json` con `umbral_distancia = 0`, cambiando la `pregunta`
en el nodo "Caso de prueba y parámetros" y copiando el campo `distancia` de la salida del nodo "Buscar documento más cercano"
(distancia euclidiana `<->` de pgvector, embeddings de 3072 dimensiones del simulador del laboratorio).

| # | Pregunta | ¿La cubre la base? | Documento más cercano | Distancia |
|---|----------|--------------------|-----------------------|-----------|
| 1 | La planilla dice $310.000 y el ERP $301.000, ¿qué hago? | Sí | 2 · Procedimiento ante diferencia de monto o folio repetido | 44,7510 |
| 2 | Un mismo folio aparece en dos proveedores, ¿es duplicado? | Sí | 4 · Datos incompletos en la planilla | 44,4072 |
| 3 | ¿Cuándo puedo decir que una factura no existe en el ERP? | Sí | 4 · Datos incompletos en la planilla | 45,1536 |
| 4 | ¿Cómo solicito vacaciones? | No | 2 · Procedimiento ante diferencia de monto o folio repetido | 45,4812 |
| 5 | ¿Cuál es el plazo de despacho a Los Lagos? | No | 3 · Factura no encontrada y consulta incompleta | 45,0013 |

Evidencia: `evidencia_consulta_similitud.png` (pregunta 1) y `distancia_p2.png` a `distancia_p5.png`.

**Umbral elegido:** 45.3  **Cómo se eligió:** el valor queda por encima de la mayor distancia de las preguntas que sí cubre
la base (45,1536) y por debajo de la pregunta fuera de dominio más lejana (45,4812, "vacaciones"). No existe un valor que separe
las dos clases por completo: la pregunta 5 ("despacho", 45,0013) queda más cerca que la pregunta 3, así que con 45.3 no se
deriva aunque debería. Se eligió 45.3 para que ninguna pregunta cubierta se derive por error y al menos una fuera de dominio
sí se derive; el error que queda (pregunta 5) se declara como limitación.

**Verificación del umbral:** con 45.3, "¿Cómo solicito vacaciones?" termina en "Derivar: baja confianza"
(`4_derivacion-humano/captura_rama_derivacion.png`) y la pregunta de prueba de $75.000 (distancia 44,8128) llega al agente.

**Nota de alcance:** con el simulador del laboratorio se verifica el mecanismo (la consulta corre y devuelve un
documento con su distancia). Los embeddings del simulador no representan significado: todas las distancias caen entre 44,4 y 45,5
y el documento recuperado no siempre es el pertinente (preguntas 2 y 3). Que el documento recuperado sea el pertinente, y que el
umbral separe bien, depende de un embedding real; con un modelo real habría que repetir esta medición y recalcular el umbral.

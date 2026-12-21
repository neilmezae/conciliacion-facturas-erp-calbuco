# Documento de diseño técnico (7 apartados) · Caso C Calbuco

## 1. Descripción del problema y proceso
**AS-IS.** La analista de Adquisiciones y Cuentas por Pagar concilia a mano 450 facturas al mes en cuatro cierres: filtra el período en la planilla, busca cada factura en el ERP página por página, compara código de proveedor + folio y monto, y ante una diferencia o ausencia vuelve al correo original; después decide si corresponde corregir el registro (tres decisiones). Cuesta unas 60 horas y $480.000 al mes (8 minutos por factura, $8.000 por hora). Diagrama: `diagramas/as_is.png`.
**TO-BE.** Un flujo en n8n lee el período (por fecha de emisión, extremos incluidos), lee el ERP una vez, cruza por llave y monto sin IA, usa IA solo para pre-diagnosticar excepciones, persiste cada resultado y entrega un resumen; toda excepción queda en manos de la analista. Diagrama: `diagramas/to_be.png`.
**Supuesto prestado:** una tasa de error del 9 % y 15 minutos por corrección provienen del proceso de digitación de documentos de Calbuco, no del Caso C; no se usan en el ROI.

## 2. Requerimientos funcionales (medibles)
1. El sistema **debe** leer la planilla del período por fecha de emisión, incluyendo ambos extremos, y excluir las facturas emitidas fuera de él (prueba F4 y F5).
2. El sistema **debe** cruzar por código de proveedor + folio y declarar `conciliada` solo si el monto coincide exactamente (F1), y `diferencia_monto` con la diferencia calculada si no (F2).
3. El sistema **debe** tratar como independientes dos facturas con el mismo folio de proveedores distintos (F3).
4. El sistema **no debe** declarar `no_encontrada` una factura si la lectura del ERP fue incompleta; en ese caso debe registrar `consulta_incompleta` (E1) y solo declarar ausente tras leer todas las páginas (E3).
5. El sistema **debe** respetar el límite de 5 peticiones cada 10 s, reintentar hasta 3 veces ante 429/500 y detener la corrida sin reintentar ante un 401.
6. El sistema **debe** derivar a la analista toda fila con datos incompletos sin consultar el ERP (E2) y toda salida de IA inválida o de baja confianza.
7. El sistema **debe** guardar cada resultado en `resultados_conciliacion` una sola vez por `caso_id` y registrar cada paso en `registro_logs` con ese mismo `caso_id`.

## 3. Arquitectura y servicios integrados
Docker Compose: n8n 2.44.6, PostgreSQL (metadatos de n8n), pgvector (conocimiento, planilla, resultados y logs) y el simulador `api-lab` (ERP y Gemini). Workflows: principal, Sub_LeerERP, Sub_ProcesarCaso, Sub_Registrar y Error Workflow. Diagrama: `diagramas/arquitectura.png`. Servicios y autenticación: ERP (API Key en cabecera), Gemini (API Key), PostgreSQL (credencial), webhook (token en cabecera).
**Comparación Make vs n8n.** n8n gana en alojamiento y datos (las facturas incluyen datos tributarios y de proveedores y no salen de la infraestructura), en flexibilidad con código (paginación con espera y reintento, llave compuesta) y en versionamiento (JSON en el repositorio). **Make gana en curva de aprendizaje**: es más fácil de operar para un equipo no técnico y no requiere que TI mantenga una instancia. Se elige n8n suponiendo que TI opera la instancia y que el volumen no justifica pagar operaciones; si TI no pudiera mantenerla o la política permitiera datos en una nube de terceros, se cambiaría a Make y habría que rediseñar la paginación con los módulos del proveedor.

## 4. Modelo de datos
`planilla_control` (id, proveedor, folio, monto_planilla, fecha_emision) · `resultados_conciliacion` (caso_id PK = proveedor|folio, run_id, montos, diferencia, estado, derivacion, requiere_revision_humana, motivo, período, creado_en) · `registro_logs` (id, run_id, caso_id, paso, dato_clave, categoria, creado_en) · `procedimientos_conciliacion` (id, titulo, texto, embedding vector(3072)). Definiciones en `schema.sql`.

## 5. Seguridad
Credenciales solo en el gestor de n8n (ninguna en nodos, código, README ni scripts); `.env` fuera del repositorio con `.env.example` sin valores; token en cabecera para el webhook (403 sin token); datos sintéticos; el agente recibe solo proveedor, folio, monto, el resultado del cruce y el documento recuperado; el agente no puede corregir ni aprobar. Si una credencial se filtra o vence: revocarla en el servicio, crear la nueva en n8n y reasignarla; mientras tanto la lectura del ERP responde 401 y la corrida se detiene. Checklist: `seguridad/checklist_seguridad.md`.

## 6. ROI e indicadores
54 horas liberadas × $8.000 = $432.000; menos $75.000 de operación = **$357.000 netos al mes**; inversión inicial $1.450.000: **payback 4,06 meses**; ROI a 12 meses **195,45 %**. Escenario conservador (60 % sin intervención): payback 4,69 meses, ROI 155,8 %. El 80 % sin intervención es una estimación del grupo. Indicadores (se calculan desde las tablas): % de casos `conciliada` por corrida, falsos «ausentes» (meta 0), corridas con `consulta_incompleta` y horas de cotejo. Ejemplo: `SELECT estado, COUNT(*) FROM resultados_conciliacion GROUP BY estado;`

## 7. Criterios de aceptación
Se acepta cuando: la URL pública responde una corrida completa; las 8 pruebas del registro coinciden con lo esperado y están vigentes; no hay claves en ningún archivo; un caso se reconstruye desde `registro_logs`; ninguna factura se declara ausente con lectura incompleta; y el README permite instalar el proyecto desde cero.

# Conciliación de facturas con el ERP (Caso C) · Distribuidora Calbuco SpA

Automatización con n8n, un agente de IA y supervisión humana para conciliar las facturas de la planilla de control contra el ERP. Proyecto integrador del bootcamp *Construcción de Agentes IA y Automatización de Tareas* (Grupo 3). Todos los datos son **sintéticos**.

> **Estado de este repositorio.** Los cinco workflows fueron importados, publicados y probados en n8n. Las 11 pruebas ejecutables del registro (F1, F2, F4, F5, E1, E2, E3, X1, X2, X3, X4) pasaron y coinciden con el resultado esperado; F3 no se ejecuta (ver `pruebas/`). Durante las pruebas se encontraron y corrigieron 5 bugs reales (detalle en `pruebas/Grupo3_RegistroPruebas.xlsx`, hoja Vigencia).

## 1. Descripción

**Problema.** La analista de Adquisiciones y Cuentas por Pagar revisa hoy 450 facturas al mes, una por una y en cuatro cierres: busca cada factura en el ERP página por página, compara a mano el código de proveedor, el folio y el monto, y vuelve al correo original cuando hay una diferencia o una ausencia. Son unos 8 minutos por factura, unas **60 horas y $480.000 al mes**.

**Solución.** Un webhook protegido por token recibe el **período a conciliar** (por fecha de emisión, ambos extremos incluidos). n8n lee la planilla del período, valida cada fila, lee el ERP **una sola vez** (paginado, 5 peticiones cada 10 s, con reintentos) y cruza **sin IA** por la llave *código de proveedor + folio* y el monto. Solo las **excepciones** (diferencia de monto, folio repetido) pasan por la búsqueda vectorial de procedimientos y el agente de IA, que solo pre-diagnostica. Todo resultado queda en PostgreSQL con su registro de pasos.

**Qué decide la IA y qué no.** El agente no corrige registros, no aprueba, no resuelve diferencias y no declara ausente una factura. Toda diferencia, folio repetido, factura no encontrada, consulta incompleta o dato faltante queda **siempre en manos de la analista** (`requiere_revision_humana = true`). Una factura solo se declara `no_encontrada` si la lectura del ERP fue **completa**.

**Estados** (vocabulario único): `conciliada`, `diferencia_monto`, `folio_repetido`, `no_encontrada`, `consulta_incompleta`, `datos_incompletos`. La derivación puede ser `ninguna`, `analista_regla_negocio`, `analista_baja_confianza` o `analista_falla_ia`.

## 2. Diagrama de la solución

Arquitectura real (workflows de `workflows/`), con los subflujos marcados con recuadro punteado. Ver imagen: diagramas/arquitectura.png

**Criterio de subflujo:** se separa lo que se **repite o se reutiliza** o tiene un **riesgo propio**. *Leer ERP* (paginación con reintento y límite de velocidad) lo usan el flujo principal y la herramienta del agente; *Procesar caso* aísla la rama de IA y la persistencia por factura; *Registrar* es el log común. El **Error Workflow** clasifica las fallas.

Autenticación por servicio: **webhook** con token en cabecera (Header Auth); **ERP** con `X-API-Key` en una credencial Header Auth; **embeddings/Gemini** con API Key en credencial; **PostgreSQL** con credencial Postgres. Ningún valor secreto está en los archivos del repositorio. Diagramas del proceso: ver diagramas/as_is.png y diagramas/to_be.png

## 3. Instalación desde cero

Requisitos: Docker con Docker Compose, Git, `curl` o Postman, la carpeta `api-lab` del laboratorio del curso y (para la demo pública) ngrok o cloudflared.

```bash
# 1. Clonar y entrar
git clone URL-DEL-REPOSITORIO conciliacion-calbuco && cd conciliacion-calbuco

# 2. Variables de entorno: copiar la plantilla y completar CADA valor (no se sube el .env)
cp .env.example .env

# 3. Copiar el simulador del laboratorio (ERP y Gemini simulados) junto al docker-compose.yml
cp -r CARPETA-DEL-LABORATORIO/api-lab ./api-lab

# 4. Levantar los servicios y esperar a que estén 'healthy'
docker compose up -d
docker compose ps

# 5. Crear las tablas y los datos sintéticos (carga las variables del .env en la sesión)
set -a; source .env; set +a
docker compose exec -T pgvector psql -U "$PGVECTOR_USER" -d "$PGVECTOR_DB" -v ON_ERROR_STOP=1 < schema.sql

# 6. Generar los embeddings y cargar la base de conocimiento (4 procedimientos)
GEMINI_KEY=clave-embeddings ./scripts/cargar_base.sh        # Windows: scripts\cargar_base.ps1
```

En PowerShell el paso 5 es: `Get-Content schema.sql | docker compose exec -T pgvector psql -U usuario -d base -v ON_ERROR_STOP=1`.

**7. Configurar n8n** (`http://localhost:5690`, crear la cuenta de propietario):

1. *Credentials* → crear estas cinco, con **exactamente estos nombres** (los workflows las buscan por nombre): `ERP Calbuco (Header Auth)` (cabecera `X-API-Key`), `Embeddings Gemini (Header Auth)` (cabecera `x-goog-api-key`), `Webhook Conciliacion (Header Auth)` (cabecera `X-Token-Conciliacion` con el token que elijan), `pgvector lab` (Postgres: host `pgvector`, puerto `5432`, usuario, contraseña y base del `.env`) y `Gemini (laboratorio o AI Studio)` (Google Gemini/PaLM API).
2. Importar, **en este orden**, los JSON de `workflows/`: `Grupo3_Sub_Registrar`, `Grupo3_Sub_LeerERP`, `Grupo3_Sub_ProcesarCaso`, `Grupo3_ErrorWorkflow`, `Grupo3_Conciliacion_principal`.
3. Abrir cada nodo *Execute Workflow* (y la herramienta `consultar_factura_erp`) y comprobar que apunta al subworkflow correcto (si n8n asignó otros ID al importar, seleccionarlo de la lista). Asignar las credenciales en los nodos que las piden.
4. **Publicar** los tres subworkflows, el Error Workflow y, al final, el principal.
5. Para la demo pública: `ngrok http 5690`, poner la dirección en `URL_PUBLICA` del `.env` y ejecutar `docker compose up -d` otra vez para que n8n regenere las URL de webhook.

## 4. Uso

Una corrida se dispara con una llamada al webhook (URL de producción, sin `-test`):

```bash
curl -X POST "URL-PUBLICA/webhook/conciliar" \
  -H "Content-Type: application/json" \
  -H "X-Token-Conciliacion: TOKEN" \
  -d '{"periodo_desde":"2026-12-01","periodo_hasta":"2026-12-15"}'
```

Sin la cabecera o con un token incorrecto la respuesta es **403**; con fechas inválidas, **400**. Con datos válidos devuelve un resumen como este (forma de la respuesta; las cifras dependen de los datos cargados):

```json
{
  "run_id": "run-20261218120000-ab12",
  "periodo": {"desde": "2026-12-01", "hasta": "2026-12-15"},
  "total_filas": 4, "procesadas": 4, "omitidas": 0,
  "por_estado": {"conciliada": 1, "diferencia_monto": 1, "no_encontrada": 1, "datos_incompletos": 1},
  "requieren_revision": [{"caso_id": "P-101|F-4504", "estado": "diferencia_monto", "derivacion": "analista_regla_negocio", "motivo": "…"}],
  "mensaje_alerta": "[run-…] decisión de negocio pendiente: 3 caso(s) requieren a la analista: …"
}
```

Cuando hay casos que exigen decisión humana, **después de responder** la ejecución termina con *Stop and Error* y el Error Workflow lo registra como `decision_negocio`. Es intencional: es la alerta para la analista.

**Trazabilidad de un caso** y resultados:

```sql
SELECT paso, dato_clave, categoria, creado_en FROM registro_logs WHERE caso_id = 'P-101|F-4504' ORDER BY id;
SELECT caso_id, estado, derivacion, diferencia, requiere_revision_humana FROM resultados_conciliacion ORDER BY creado_en;
```

Los datos de ejemplo (`schema.sql`) cubren: conciliada y caso límite del último día (P-103|F-4503), diferencia de $1.243 (P-101|F-4504), ausente (P-101|F-9999), monto vacío (P-102|F-4520) y una fila emitida un día después del cierre (P-103|F-4599, queda fuera del período). Para el caso «mismo folio en dos proveedores» use `scripts/listar_erp.sh` y complete las filas indicadas en `schema.sql`.

## 5. Limitaciones conocidas

- **Entorno simulado.** El ERP y Gemini son los simuladores del laboratorio por defecto; se probó también contra la API real de Gemini (credencial, host y embeddings confirmados funcionando), pero las pruebas con modelo real pueden bloquearse de forma intermitente por el límite de capacidad del nivel gratuito de Google (503 "high demand"). El umbral de distancia (45,3) se calibró con el simulador y debería recalibrarse con embeddings reales de forma sostenida.
- **Herramienta del agente.** Verificado el 2026-12-21 con el modelo Gemini real (ejecución #326 de Sub_ProcesarCaso, 8,3 s): el agente llamó a `consultar_factura_erp` y envió `proveedor = P-101` y `folio = F-4504` por sí mismo; la herramienta devolvió el monto del ERP. Con el simulador del laboratorio esto no es demostrable, porque no envía argumentos. El nivel gratuito de Google puede devolver 503 por alta demanda; en ese caso el caso se deriva a la analista (`analista_falla_ia`).
- **Origen de la planilla.** En esta versión es la tabla `planilla_control`; la hoja de Google Sheets es una mejora pendiente (ver roadmap).
- **Supuestos.** El folio de la planilla equivale al `id` del ERP y la llave es proveedor + folio (a confirmar con la analista). El ERP del laboratorio no entrega fecha de emisión: el período se filtra con la fecha de la planilla. La lectura se limita a 10 páginas; si el ERP tuviera más, la consulta queda `consulta_incompleta`.
- **80 % sin intervención** es una estimación del grupo, no un dato medido; el piloto en un cierre real la validaría.
- Un 401 del ERP detiene la corrida y no responde el webhook (el cliente ve un error): el aviso a TI es el registro del Error Workflow. Notificación por correo: pendiente.

Más detalle: `docs/diseno_tecnico.md` (7 apartados), `seguridad/checklist_seguridad.md`, `docs/retrospectiva_roadmap.md` y `pruebas/`.
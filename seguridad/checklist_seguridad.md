# Checklist de seguridad (marcar solo tras verificarlo)

- [x] Ninguna clave, token ni contraseña real en `workflows/*.json` (búsqueda de `key`, `token`, `password`, `secret`; un nombre de credencial no es un secreto).
- [x] Ninguna clave en `README.md`, `docs/`, `scripts/`, `base-conocimiento/` ni en las capturas.
- [x] `.env` en `.gitignore`; `.env.example` sin valores reales.
- [x] Repositorio nuevo, sin historial con claves antiguas; claves del laboratorio revocadas o rotadas si alguna vez se subieron. (revisado el 2026-12-21: 1 commit, sin .env; solo valores por defecto del simulador del laboratorio)
- [x] Credenciales de ERP, embeddings, webhook, Postgres y Gemini creadas en n8n con los nombres del README.
- [x] Webhook: 403 sin cabecera y con token incorrecto; 200 con token correcto (evidencia en el registro de pruebas).
- [x] 401 del ERP: la corrida se detiene sin reintentos (evidencia).
- [x] Capturas recortadas: sin nombre de espacio de trabajo, correo ni barra del sistema. (el repositorio no incluye capturas de pantalla, solo diagramas generados)
- [x] Datos 100 % sintéticos.
- [x] Documentado qué ocurre si una credencial se filtra o vence (README y diseño técnico, apartado 5).

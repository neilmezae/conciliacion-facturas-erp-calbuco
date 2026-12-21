# Checklist de seguridad (marcar solo tras verificarlo)

- [ ] Ninguna clave, token ni contraseña real en `workflows/*.json` (búsqueda de `key`, `token`, `password`, `secret`; un nombre de credencial no es un secreto).
- [ ] Ninguna clave en `README.md`, `docs/`, `scripts/`, `base-conocimiento/` ni en las capturas.
- [ ] `.env` en `.gitignore`; `.env.example` sin valores reales.
- [ ] Repositorio nuevo, sin historial con claves antiguas; claves del laboratorio revocadas o rotadas si alguna vez se subieron.
- [ ] Credenciales de ERP, embeddings, webhook, Postgres y Gemini creadas en n8n con los nombres del README.
- [ ] Webhook: 403 sin cabecera y con token incorrecto; 200 con token correcto (evidencia en el registro de pruebas).
- [ ] 401 del ERP: la corrida se detiene sin reintentos (evidencia).
- [ ] Capturas recortadas: sin nombre de espacio de trabajo, correo ni barra del sistema.
- [ ] Datos 100 % sintéticos.
- [ ] Documentado qué ocurre si una credencial se filtra o vence (README y diseño técnico, apartado 5).

# Retrospectiva y roadmap (borrador para confirmar como equipo)

## Retrospectiva
**Funcionó mejor de lo esperado**
- Separar lo comprobado de lo esperado en cada avance (por ejemplo, declarar que el simulador responde con texto fijo). *Causa:* se decidió desde el Avance 2 respaldar cada afirmación con una captura real; eso permitió encontrar luego qué faltaba.
- La calibración del umbral con datos propios y la regla «no declarar ausente sin lectura completa». *Causa:* se escribieron como reglas de negocio antes de programar, y el cruce determinista las aplica sin depender de la IA.

**Costó más de lo previsto**
- Pasar de dos prototipos a una solución integrada. *Causa de proceso:* el Avance 1 se enfocó en el patrón del webhook y el Avance 2 en el agente, sin fijar antes una arquitectura única; se tuvo que rediseñar (lectura del ERP una vez por corrida en vez de por factura).
- Probar el agente con argumentos reales. *Causa técnica:* el simulador del laboratorio no envía argumentos a la herramienta y responde con texto fijo, por lo que la herramienta usaba un respaldo; se resolvió con una herramienta de tipo workflow con esquema de entrada, pendiente de comprobar con un modelo real.
- Mantener claves fuera del código. *Causa de proceso:* en el laboratorio las claves estaban a mano en nodos y scripts; no se definió desde el inicio dónde vivirían las credenciales.
- Inconsistencias entre diagramas (llave, ruta «Ausente», destino del resultado). *Causa de proceso:* se dibujó cada diagrama por separado, sin un vocabulario común de estados.

**Haríamos distinto:** definir persistencia, logs y credenciales desde el Avance 1; probar con un modelo real desde el principio; fijar una sola definición de llave, período y estados antes de dibujar.

## Roadmap (2 a 3 mejoras, ligadas a componentes pendientes)
1. **Gemini real y recalibración** (componente 9): ejecutar con Google AI Studio, recalibrar el umbral con embeddings reales, medir si el prompt v2 mejora al v1 con 5 a 8 casos y verificar que el agente entregue proveedor y folio por sí mismo.
2. **Planilla real y disparo programado** (origen de datos): leer la hoja de Google Sheets con OAuth y programar los cuatro cierres del mes, además del webhook.
3. **Avisos y piloto** (confiabilidad): notificar por correo a la analista y a TI (por ejemplo ante un 401) y validar el 80 % sin intervención en un cierre real.

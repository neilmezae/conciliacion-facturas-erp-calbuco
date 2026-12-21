// Valida la salida del agente ANTES de usarla: JSON con estado permitido, motivo y requiere_revision_humana booleano.
const c = $('Inicio').item.json;
const permitidos = ['conciliada', 'diferencia_monto', 'folio_repetido', 'no_encontrada', 'consulta_incompleta', 'datos_incompletos'];
const bruto = String($json.output === undefined ? '' : $json.output).trim().replace(/```json|```/g, '').trim();
let r = null;
try { r = JSON.parse(bruto); } catch (e) { const m = bruto.match(/\{[\s\S]*\}/); if (m) { try { r = JSON.parse(m[0]); } catch (e2) { r = null; } } }
const valido = r && permitidos.includes(r.estado) && typeof r.motivo === 'string' && typeof r.requiere_revision_humana === 'boolean';
const dist = Number($('Buscar procedimiento').item.json.distancia);
if (!valido) {
  return [{ json: { ...c, derivacion: 'analista_falla_ia', requiere_revision_humana: true, distancia: dist,
    motivo: c.motivo + ' | La salida del agente no es un JSON válido: se conserva la clasificación determinista y se deriva a la analista.' } }];
}
const nota = r.estado !== c.estado ? ' (el agente clasificó "' + r.estado + '"; se conserva la clasificación determinista "' + c.estado + '")' : '';
return [{ json: { ...c, derivacion: c.derivacion, requiere_revision_humana: true, distancia: dist,
  motivo: c.motivo + ' | Pre-diagnóstico del agente: ' + r.motivo + nota } }];

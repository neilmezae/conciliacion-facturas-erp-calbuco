// Cruce SIN IA por llave compuesta proveedor + folio y comparación de monto.
// "No encontrada" solo si la lectura del ERP fue COMPLETA; si no, "consulta_incompleta" (nunca un falso ausente).
const erp = $input.first().json;
const completa = erp.consulta_completa === true;
const idx = {};
for (const f of (erp.facturas || [])) { const k = f.proveedor + '|' + f.id; (idx[k] = idx[k] || []).push(f); }
const fmt = (n) => '$' + Number(n).toLocaleString('es-CL');
const casos = $('Preparar casos').all();
const out = [];
for (const it of casos) {
  const c = it.json;
  const base = { ...c, monto_erp: null, diferencia: null, estado: null, derivacion: 'ninguna',
                 requiere_revision_humana: true, ruta: 'directo', pregunta: null };
  if (c.ya_procesado) { out.push({ json: { ...base, estado: 'omitida', ruta: 'omitir', motivo: 'Ya existe un resultado para este caso_id; no se reprocesa.' } }); continue; }
  if (c.orden_en_corrida > 1 && !c.datos_incompletos) { out.push({ json: { ...base, estado: 'omitida', ruta: 'omitir', motivo: 'Fila repetida en la misma planilla: se evalúa solo la primera aparición.' } }); continue; }
  if (c.datos_incompletos) {
    out.push({ json: { ...base, estado: 'datos_incompletos', derivacion: 'analista_regla_negocio', ruta: 'analista' } });
    continue;
  }
  const m = idx[c.caso_id] || [];
  if (m.length > 1 || c.repetido_en_planilla) {
    const erpMonto = m.length ? Number(m[0].monto) : null;
    out.push({ json: { ...base, estado: 'folio_repetido', monto_erp: erpMonto,
      diferencia: erpMonto === null ? null : c.monto_planilla - erpMonto, derivacion: 'analista_regla_negocio', ruta: 'excepcion_ia',
      motivo: 'El folio ' + c.folio + ' aparece más de una vez para el proveedor ' + c.proveedor + '.',
      pregunta: 'El folio ' + c.folio + ' del proveedor ' + c.proveedor + ' aparece repetido. ¿Cómo se trata un folio repetido y qué debo revisar?' } });
  } else if (m.length === 1) {
    const e = Number(m[0].monto), d = c.monto_planilla - e;
    if (d === 0) {
      out.push({ json: { ...base, estado: 'conciliada', monto_erp: e, diferencia: 0, requiere_revision_humana: false, ruta: 'directo', motivo: 'Coinciden llave y monto.' } });
    } else {
      out.push({ json: { ...base, estado: 'diferencia_monto', monto_erp: e, diferencia: d, derivacion: 'analista_regla_negocio', ruta: 'excepcion_ia',
        motivo: 'La planilla registra ' + fmt(c.monto_planilla) + ' y el ERP ' + fmt(e) + ': diferencia de ' + fmt(d) + '.',
        pregunta: 'La planilla registra ' + fmt(c.monto_planilla) + ' y el ERP registra ' + fmt(e) + ' para la factura ' + c.folio + ' del proveedor ' + c.proveedor + ': ¿qué tipo de discrepancia es y qué debo revisar?' } });
    }
  } else if (completa) {
    out.push({ json: { ...base, estado: 'no_encontrada', derivacion: 'analista_regla_negocio', ruta: 'analista',
      motivo: 'No existe en el ERP tras leer todas las páginas (' + (erp.paginas || '?') + '). La analista decide.' } });
  } else {
    out.push({ json: { ...base, estado: 'consulta_incompleta', derivacion: 'analista_regla_negocio', ruta: 'analista',
      motivo: 'Lectura del ERP incompleta (' + (erp.motivo || 'sin detalle') + '): no se declara ausente.' } });
  }
}
return out;

// Valida cada fila de la planilla (3 validaciones: campo obligatorio vacío, monto numérico, duplicado) y construye caso_id = proveedor|folio.
const sol = $('Validar solicitud').first().json;
const filas = $('Leer planilla del período').all().map(i => i.json).filter(r => r && r.id !== undefined && r.id !== null);
const yaProcesados = new Set($input.all().map(i => i.json.caso_id).filter(Boolean));
const txt = (v) => (v === null || v === undefined) ? '' : String(v).trim();
const monto = (v) => {
  if (v === null || v === undefined || String(v).trim() === '') return null;
  const n = Number(String(v).trim().replace(/\./g, '').replace(',', '.'));   // regla del curso: quitar separador de miles
  return Number.isFinite(n) ? n : NaN;
};
const vistos = {};
const salida = [];
for (const r of filas) {
  const proveedor = txt(r.proveedor), folio = txt(r.folio), m = monto(r.monto_planilla);
  const caso_id = (proveedor && folio) ? proveedor + '|' + folio : 'SIN-LLAVE-' + r.id;
  let motivo = null;
  if (!proveedor || !folio) motivo = 'La fila no trae proveedor o folio: no hay llave compuesta para conciliar.';
  else if (m === null) motivo = 'La fila no trae monto: no se puede comparar contra el ERP.';
  else if (Number.isNaN(m)) motivo = 'El monto de la fila no es numérico.';
  vistos[caso_id] = (vistos[caso_id] || 0) + 1;
  salida.push({ json: {
    run_id: sol.run_id, desde: sol.desde, hasta: sol.hasta, umbral_distancia: sol.umbral_distancia,
    fila_id: r.id, caso_id, proveedor, folio,
    monto_planilla: (m === null || Number.isNaN(m)) ? null : m,
    fecha_emision: txt(r.fecha_emision).slice(0, 10),
    datos_incompletos: motivo !== null, motivo,
    ya_procesado: yaProcesados.has(caso_id),
    orden_en_corrida: vistos[caso_id],      // 1 = primera aparición; >1 = repetido en la misma planilla
  } });
}
for (const it of salida) it.json.repetido_en_planilla = vistos[it.json.caso_id] > 1 && !it.json.datos_incompletos;
return salida;

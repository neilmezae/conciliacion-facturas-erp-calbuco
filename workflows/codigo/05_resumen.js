// Resumen único de la corrida (se ejecuta una sola vez, con todos los resultados).
const sol = $('Validar solicitud').first().json;
const res = $input.all().map(i => i.json).filter(r => r && r.caso_id);
const por_estado = {};
for (const r of res) por_estado[r.estado] = (por_estado[r.estado] || 0) + 1;
const omitidas = por_estado.omitida || 0;
const revisar = res.filter(r => r.estado !== 'omitida' && r.requiere_revision_humana);
return [{ json: {
  run_id: sol.run_id, periodo: { desde: sol.desde, hasta: sol.hasta },
  total_filas: res.length, procesadas: res.length - omitidas, omitidas,
  por_estado,
  requieren_revision: revisar.map(r => ({ caso_id: r.caso_id, estado: r.estado, derivacion: r.derivacion, motivo: r.motivo })),
  mensaje_alerta: revisar.length
    ? '[' + sol.run_id + '] decisión de negocio pendiente: ' + revisar.length + ' caso(s) requieren a la analista: ' + revisar.map(r => r.caso_id + ' (' + r.estado + ')').join(', ')
    : null,
} }];

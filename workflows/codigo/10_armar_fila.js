// Deja exactamente las columnas de resultados_conciliacion (el nodo Postgres mapea por nombre).
const c = $json;
return [{ json: {
  caso_id: c.caso_id, run_id: c.run_id, proveedor: c.proveedor, folio: c.folio,
  monto_planilla: c.monto_planilla, monto_erp: c.monto_erp, diferencia: c.diferencia,
  estado: c.estado, derivacion: c.derivacion, requiere_revision_humana: c.requiere_revision_humana,
  motivo: c.motivo, periodo_desde: c.desde, periodo_hasta: c.hasta,
} }];

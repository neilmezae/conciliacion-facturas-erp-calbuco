// Salida del subworkflow "Leer ERP": una sola respuesta, en el formato que espera el cruce y la herramienta del agente.
const s = $input.first().json;
const buscar = !!(s.proveedor && s.folio);
if (buscar) {
  if (s.resultado) return [{ json: s.resultado }];
  if (s.completa === true) return [{ json: { encontrada: false, consulta_completa: true, paginas_revisadas: s.total_paginas } }];
  return [{ json: { encontrada: null, consulta_incompleta: true, motivo: s.motivo || 'lectura incompleta' } }];
}
return [{ json: { consulta_completa: s.completa === true, paginas: s.total_paginas, facturas: s.facturas, motivo: s.motivo || null } }];

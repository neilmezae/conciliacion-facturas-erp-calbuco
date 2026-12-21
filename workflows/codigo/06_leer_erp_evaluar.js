// Evalúa la respuesta de UNA página del ERP y decide el siguiente paso del bucle.
// Reintenta SOLO 429/5xx/errores de red (hasta 3 intentos en la misma página); el 401 detiene la corrida sin reintentar.
const st = $('Preparar petición').last().json;
const r = $input.first().json;
const code = r.statusCode;
const MAX_INTENTOS = 3, MAX_PAGINAS = 10;
const buscar = !!(st.proveedor && st.folio);
const sig = (extra) => [{ json: { ...st, ...extra } }];
if (code === 200) {
  const b = r.body || {};
  const total = Number(b.total_paginas) || 1;
  const datos = b.datos || [];
  if (buscar) {
    const f = datos.find(x => x.proveedor === st.proveedor && x.id === st.folio);
    if (f) return sig({ accion: 'fin', total_paginas: total, facturas: [], resultado: { encontrada: true, proveedor: f.proveedor, folio: f.id, monto: f.monto, estado: f.estado, pagina: st.pagina } });
  }
  const facturas = buscar ? [] : st.facturas.concat(datos);
  if (total > MAX_PAGINAS) return sig({ accion: 'fin', total_paginas: total, facturas, completa: false, motivo: 'se alcanzó el tope de ' + MAX_PAGINAS + ' páginas sin leer todo el ERP' });
  if (st.pagina < total) return sig({ accion: 'continuar', pagina: st.pagina + 1, intentos: 0, total_paginas: total, facturas });
  return sig({ accion: 'fin', total_paginas: total, facturas, completa: true });
}
if (code === 401) return sig({ accion: 'detener_401', motivo: '401: la credencial del ERP es inválida; avisar a TI' });
const transitorio = code === undefined || code === 429 || code >= 500;
if (transitorio && st.intentos + 1 < MAX_INTENTOS) return sig({ accion: 'continuar', intentos: st.intentos + 1 });
return sig({ accion: 'fin', completa: false,
  motivo: (code ? 'HTTP ' + code : 'error de red') + (transitorio ? ' persistente en la página ' + st.pagina + ' tras ' + MAX_INTENTOS + ' intentos' : ' en la página ' + st.pagina) });

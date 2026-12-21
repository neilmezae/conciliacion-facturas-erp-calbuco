// Valida el cuerpo del webhook: período por FECHA DE EMISIÓN (AAAA-MM-DD), extremos incluidos.
const b = $input.first().json.body || {};
const re = /^\d{4}-\d{2}-\d{2}$/;
const fechaValida = (s) => re.test(s || '') && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) &&
  new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
const errores = [];
if (!fechaValida(b.periodo_desde)) errores.push('periodo_desde debe ser una fecha AAAA-MM-DD válida');
if (!fechaValida(b.periodo_hasta)) errores.push('periodo_hasta debe ser una fecha AAAA-MM-DD válida');
if (!errores.length && b.periodo_desde > b.periodo_hasta) errores.push('periodo_desde no puede ser posterior a periodo_hasta');
const ahora = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
const run_id = 'run-' + ahora + '-' + Math.random().toString(36).slice(2, 6);
const umbral = Number(b.umbral_distancia);
return [{ json: {
  run_id, desde: b.periodo_desde, hasta: b.periodo_hasta,
  umbral_distancia: Number.isFinite(umbral) && umbral > 0 ? umbral : 45.3,
  valida: errores.length === 0, errores,
} }];

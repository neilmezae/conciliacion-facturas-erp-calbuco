// Error Workflow: clasifica la falla en una de las categorías y arma la fila de registro_logs.
const e = $input.first().json;
const msg = String((e.execution && e.execution.error && e.execution.error.message) || (e.error && e.error.message) || JSON.stringify(e)).slice(0, 500);
let categoria = 'datos';
if (/decisi[oó]n de negocio|regla incumplida|requieren a la analista/i.test(msg)) categoria = 'decision_negocio';
else if (/\b401\b|\b403\b|unauthori[sz]ed|credencial/i.test(msg)) categoria = 'credencial';
else if (/\b429\b|\b5\d\d\b|timeout|timed out|ETIMEDOUT|ECONNRESET|ECONNREFUSED|ENOTFOUND/i.test(msg)) categoria = 'transitoria';
const m = msg.match(/\[([^\]]+)\]/);
return [{ json: {
  run_id: m ? m[1] : null, caso_id: (m && !/^run-/.test(m[1])) ? m[1] : 'RUN',
  paso: 'error:' + ((e.execution && e.execution.lastNodeExecuted) || 'desconocido'),
  dato_clave: msg, categoria,
} }];

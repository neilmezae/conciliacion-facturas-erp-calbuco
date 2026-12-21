const c = $('Inicio').item.json;
const d = Number($json.distancia);
return [{ json: { ...c, derivacion: 'analista_baja_confianza', requiere_revision_humana: true,
  motivo: c.motivo + ' | Derivado por baja confianza: la distancia del documento más cercano (' + d.toFixed(2) + ') supera el umbral (' + c.umbral_distancia + '); no hay certeza de que responda la consulta.',
  distancia: d } }];

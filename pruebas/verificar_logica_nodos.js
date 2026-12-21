const fs=require('fs'); const dir=require('path').join(__dirname,'..','workflows','codigo')+'/';
const run=(f,{input=[],nodes={},json={},item=null})=>{
  const $input={all:()=>input,first:()=>input[0]};
  const $=(n)=>{const a=nodes[n]; if(!a) throw new Error('nodo no mockeado '+n); const arr=Array.isArray(a)?a:[a];
    return {all:()=>arr,first:()=>arr[0],last:()=>arr[arr.length-1],item:arr[0]};};
  const fn=new Function('$input','$','$json',fs.readFileSync(dir+f,'utf8'));
  return fn($input,$,json);
};
const J=(o)=>({json:o}); let fallos=0;
const ok=(c,m)=>{console.log((c?'OK   ':'FALLA ')+m); if(!c)fallos++;};
// 01
let r=run('01_validar_solicitud.js',{input:[J({body:{periodo_desde:'2026-12-01',periodo_hasta:'2026-12-15'}})]})[0].json;
ok(r.valida&&r.umbral_distancia===45.3&&/^run-\d{14}-/.test(r.run_id),'01 solicitud válida');
r=run('01_validar_solicitud.js',{input:[J({body:{periodo_desde:'2026-02-30',periodo_hasta:'2026-12-15'}})]})[0].json; ok(!r.valida,'01 fecha inexistente rechazada');
r=run('01_validar_solicitud.js',{input:[J({body:{periodo_desde:'2026-12-16',periodo_hasta:'2026-12-15'}})]})[0].json; ok(!r.valida,'01 desde>hasta rechazado');
r=run('01_validar_solicitud.js',{input:[J({})]})[0].json; ok(!r.valida,'01 cuerpo vacío rechazado');
// 02
const sol=J({run_id:'run-x',desde:'2026-12-01',hasta:'2026-12-15',umbral_distancia:45.3});
const planilla=[
 {id:1,proveedor:'P-103',folio:'F-4503',monto_planilla:'65838',fecha_emision:'2026-12-15'},
 {id:2,proveedor:'P-101',folio:'F-4504',monto_planilla:'75000',fecha_emision:'2026-12-10'},
 {id:3,proveedor:'P-101',folio:'F-9999',monto_planilla:'50000',fecha_emision:'2026-12-12'},
 {id:4,proveedor:'P-102',folio:'F-4520',monto_planilla:null,fecha_emision:'2026-12-11'},
 {id:5,proveedor:'P-105',folio:'F-4510',monto_planilla:'abc',fecha_emision:'2026-12-11'},
 {id:6,proveedor:'P-101',folio:'F-4504',monto_planilla:'75000',fecha_emision:'2026-12-10'},
 {id:7,proveedor:'P-109',folio:'F-4600',monto_planilla:'1.250',fecha_emision:'2026-12-11'},
].map(J);
const casos=run('02_preparar_casos.js',{input:[J({caso_id:'P-109|F-4600'})],nodes:{'Validar solicitud':sol,'Leer planilla del período':planilla}});
const by=(i)=>casos[i].json;
ok(casos.length===7,'02 siete filas');
ok(by(3).datos_incompletos&&/monto/.test(by(3).motivo),'02 monto vacío → incompleto');
ok(by(4).datos_incompletos&&/numérico/.test(by(4).motivo),'02 monto no numérico → incompleto');
ok(by(1).repetido_en_planilla&&by(5).repetido_en_planilla&&by(5).orden_en_corrida===2,'02 duplicado en planilla detectado');
ok(by(6).ya_procesado&&by(6).monto_planilla===1250,'02 ya procesado + separador de miles');
// 03
const erp={consulta_completa:true,paginas:3,facturas:[{id:'F-4503',proveedor:'P-103',monto:65838,estado:'observada'},{id:'F-4504',proveedor:'P-101',monto:73757,estado:'pendiente'}]};
let out=run('03_cruce_determinista.js',{input:[J(erp)],nodes:{'Preparar casos':casos}}).map(x=>x.json);
const e=(id)=>out.find(o=>o.caso_id===id&&o.estado!=='omitida')||out.find(o=>o.caso_id===id);
ok(e('P-103|F-4503').estado==='conciliada'&&!e('P-103|F-4503').requiere_revision_humana,'03 F1 conciliada sin revisión');
ok(e('P-101|F-4504').estado==='folio_repetido','03 folio repetido en planilla (fila 2 y 6)');
ok(e('P-101|F-9999').estado==='no_encontrada','03 ausente con lectura completa');
ok(e('P-102|F-4520').estado==='datos_incompletos'&&e('P-102|F-4520').ruta==='analista','03 datos incompletos → analista');
ok(out.filter(o=>o.estado==='omitida').length===2,'03 se omiten la repetida y la ya procesada');
// diferencia simple
const solo=[J({run_id:'r',desde:'a',hasta:'b',umbral_distancia:45.3,caso_id:'P-101|F-4504',proveedor:'P-101',folio:'F-4504',monto_planilla:75000,datos_incompletos:false,ya_procesado:false,orden_en_corrida:1,repetido_en_planilla:false})];
out=run('03_cruce_determinista.js',{input:[J(erp)],nodes:{'Preparar casos':solo}}).map(x=>x.json);
ok(out[0].estado==='diferencia_monto'&&out[0].diferencia===1243&&out[0].ruta==='excepcion_ia'&&/1\.243/.test(out[0].motivo),'03 F2 diferencia 1.243 → IA');
out=run('03_cruce_determinista.js',{input:[J({...erp,consulta_completa:false,motivo:'HTTP 429 persistente'})],nodes:{'Preparar casos':[J({...solo[0].json,proveedor:'P-101',folio:'F-0001',caso_id:'P-101|F-0001'})]}}).map(x=>x.json);
ok(out[0].estado==='consulta_incompleta','03 E1 lectura incompleta NUNCA declara ausente');
// 05
const res=run('05_resumen.js',{input:[J({caso_id:'a',estado:'conciliada',requiere_revision_humana:false}),J({caso_id:'b',estado:'no_encontrada',requiere_revision_humana:true,derivacion:'analista_regla_negocio',motivo:'x'}),J({caso_id:'c',estado:'omitida'})],nodes:{'Validar solicitud':sol}})[0].json;
ok(res.procesadas===2&&res.omitidas===1&&res.requieren_revision.length===1&&/decisión de negocio/.test(res.mensaje_alerta),'05 resumen y alerta');
// 06 evaluar
const st=(o)=>({'Preparar petición':J({proveedor:null,folio:null,pagina:1,intentos:0,total_paginas:null,facturas:[],...o})});
let r6=run('06_leer_erp_evaluar.js',{input:[J({statusCode:200,body:{datos:[{id:'A',proveedor:'P',monto:1}],total_paginas:3}})],nodes:st({})})[0].json;
ok(r6.accion==='continuar'&&r6.pagina===2&&r6.facturas.length===1,'06 200 → siguiente página');
r6=run('06_leer_erp_evaluar.js',{input:[J({statusCode:200,body:{datos:[],total_paginas:1}})],nodes:st({})})[0].json; ok(r6.accion==='fin'&&r6.completa===true,'06 última página → fin completo');
r6=run('06_leer_erp_evaluar.js',{input:[J({statusCode:401,body:{}})],nodes:st({})})[0].json; ok(r6.accion==='detener_401','06 401 detiene sin reintentar');
r6=run('06_leer_erp_evaluar.js',{input:[J({statusCode:429})],nodes:st({intentos:0})})[0].json; ok(r6.accion==='continuar'&&r6.intentos===1&&r6.pagina===1,'06 429 reintenta la MISMA página');
r6=run('06_leer_erp_evaluar.js',{input:[J({statusCode:500})],nodes:st({intentos:2,pagina:2})})[0].json; ok(r6.accion==='fin'&&r6.completa===false&&/3 intentos/.test(r6.motivo),'06 500 persistente → incompleta');
r6=run('06_leer_erp_evaluar.js',{input:[J({error:'ECONNRESET'})],nodes:st({})})[0].json; ok(r6.accion==='continuar','06 error de red reintenta');
r6=run('06_leer_erp_evaluar.js',{input:[J({statusCode:200,body:{datos:[{id:'F-1',proveedor:'P-1',monto:9}],total_paginas:3}})],nodes:st({proveedor:'P-1',folio:'F-1'})})[0].json; ok(r6.accion==='fin'&&r6.resultado.encontrada&&r6.resultado.monto===9,'06 modo búsqueda corta al encontrar');
r6=run('06_leer_erp_evaluar.js',{input:[J({statusCode:200,body:{datos:[],total_paginas:25}})],nodes:st({})})[0].json; ok(r6.accion==='fin'&&r6.completa===false&&/tope/.test(r6.motivo),'06 tope de páginas → incompleta');
// 07
ok(run('07_leer_erp_salida.js',{input:[J({completa:true,total_paginas:3,facturas:[1,2]})]})[0].json.consulta_completa===true,'07 salida lectura completa');
ok(run('07_leer_erp_salida.js',{input:[J({proveedor:'P',folio:'F',completa:true,total_paginas:3})]})[0].json.encontrada===false,'07 búsqueda: ausente tras lectura completa');
ok(run('07_leer_erp_salida.js',{input:[J({proveedor:'P',folio:'F',completa:false,motivo:'m'})]})[0].json.consulta_incompleta===true,'07 búsqueda: incompleta, nunca ausente');
// 09
const cn={caso_id:'P-101|F-4504',estado:'diferencia_monto',motivo:'dif',derivacion:'analista_regla_negocio',umbral_distancia:45.3};
const nodes9={'Inicio':J(cn),'Buscar procedimiento':J({distancia:44.8})};
let r9=run('09_validar_salida_agente.js',{json:{output:'SIMULACION del laboratorio: texto fijo'},nodes:nodes9})[0].json; ok(r9.derivacion==='analista_falla_ia','09 salida inválida → falla IA derivada');
r9=run('09_validar_salida_agente.js',{json:{output:'```json\n{"estado":"diferencia_monto","diferencia":1243,"motivo":"El monto difiere","requiere_revision_humana":true}\n```'},nodes:nodes9})[0].json; ok(r9.derivacion==='analista_regla_negocio'&&/Pre-diagnóstico/.test(r9.motivo),'09 salida válida aceptada');
r9=run('09_validar_salida_agente.js',{json:{output:'{"estado":"inventado","motivo":"x","requiere_revision_humana":false}'},nodes:nodes9})[0].json; ok(r9.derivacion==='analista_falla_ia','09 estado fuera de lista rechazado');
// 11
let r11=run('11_clasificar_falla.js',{input:[J({execution:{lastNodeExecuted:'Leer ERP',error:{message:'[RUN] 401: la credencial del ERP es inválida'}}})]})[0].json; ok(r11.categoria==='credencial','11 401 → credencial');
r11=run('11_clasificar_falla.js',{input:[J({execution:{error:{message:'[run-1] decisión de negocio pendiente: 2 caso(s) requieren a la analista'}}})]})[0].json; ok(r11.categoria==='decision_negocio','11 decisión de negocio');
r11=run('11_clasificar_falla.js',{input:[J({execution:{error:{message:'The service refused: 429 Too Many Requests'}}})]})[0].json; ok(r11.categoria==='transitoria','11 429 → transitoria');
r11=run('11_clasificar_falla.js',{input:[J({execution:{error:{message:'Campo monto vacío'}}})]})[0].json; ok(r11.categoria==='datos','11 dato inválido → datos');
console.log(fallos? 'FALLOS: '+fallos : 'TODAS LAS PRUEBAS DE LÓGICA PASARON'); process.exit(fallos?1:0);

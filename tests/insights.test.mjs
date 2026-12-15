import test from 'node:test';
import assert from 'node:assert/strict';
import { comparableWeeks, weeklySeries, funnelStages, buildAlerts, DEFAULT_PLAN, validPlan, validInitiative } from '../web/insights.js';
import { KPI_KEYS } from '../web/roles.js';
test('las semanas comparables son completas y posteriores al cambio de registro',()=>{
  assert.deepEqual(comparableWeeks('2026-09-25','2026-10-27'),[{start:'2026-09-28',end:'2026-10-04'},{start:'2026-10-05',end:'2026-10-11'},{start:'2026-10-12',end:'2026-10-18'},{start:'2026-10-19',end:'2026-10-25'}]);
  assert.deepEqual(comparableWeeks('2026-09-28','2026-10-05').length,1);
});
test('la retención de la primera semana no se compara con una cohorte previa al cambio',()=>{
  const rows=weeklySeries([{start:'2026-09-28',complete:true,retention:4.18,wifi_retention:null},{start:'2026-10-05',complete:true,retention:7.42,wifi_retention:70},{start:'2026-10-26',complete:false,retention:9}],'2026-09-25');
  assert.equal(rows.length,2);assert.equal(rows[0].retention,null);assert.equal(rows[1].retention,7.42);assert.equal(rows[1].wifi_retention,70);
});
test('el embudo usa las cifras de la selección y declara cada cociente',()=>{
  const s=funnelStages({wifi_users:13215,active:2114,reach:2101,clicks:227,views:82056,ctr:0.27664});
  assert.deepEqual(s.map(x=>x.value),[13215,2114,2101,227]);
  assert.ok(Math.abs(s[1].rate-15.99697)<1e-4);assert.equal(s[3].rate,0.27664);
  assert.equal(funnelStages({wifi_users:null,active:0,reach:0,clicks:0,views:0,ctr:null})[0].rate,null);
});
const base={current:{active:2114,retention:8.9,reach:2101,ctr:0.277,wifi_users:13215,wifi_retention:69.54,penetration:16,views:82056,anonymous:26246},previous:{active:1899,retention:8.33,reach:1895,ctr:0.264,wifi_users:11887,wifi_retention:65.95,penetration:15.98},
  ads:[{id:'a',ctr:0.579,views:1},{id:'b',ctr:0.063,views:1}],names:Object.fromEntries(KPI_KEYS.map(k=>[k,k])),attention:85,format:(k,v)=>String(v),comparable:()=>true,adLabel:id=>id};
test('las alertas ordenan atención, oportunidad y datos con reglas explícitas',()=>{
  const progress={active:90.9,retention:81.7,reach:90.9,ctr:87,wifi_users:90.9,wifi_retention:97.2,penetration:80,goals:{}};
  const alerts=buildAlerts({...base,progress});
  assert.deepEqual(alerts.map(a=>a.tone),['atencion','atencion','oportunidad','oportunidad','oportunidad','dato']);
  assert.deepEqual(alerts.filter(a=>a.tone==='atencion').map(a=>a.kpis[0]),['retention','penetration']);
  assert.ok(alerts.some(a=>/a responde 9,2 veces más que b/.test(a.title)));
});
test('sin semana completa ni base comparable no hay alertas de metas ni de caídas',()=>{
  const progress={...Object.fromEntries(KPI_KEYS.map(k=>[k,null])),goals:{}};
  const alerts=buildAlerts({...base,current:{...base.current,active:10},progress,comparable:()=>false});
  assert.ok(!alerts.some(a=>a.tone==='atencion'));assert.ok(alerts.some(a=>a.title==='Metas sin evaluar'));
});
test('el plan propuesto es válido y se rechazan iniciativas incompletas',()=>{
  assert.ok(validPlan([...DEFAULT_PLAN]));
  assert.ok(!validInitiative({...DEFAULT_PLAN[0],title:'  '}));assert.ok(!validInitiative({...DEFAULT_PLAN[0],kpi:'ventas'}));
  assert.ok(!validInitiative({...DEFAULT_PLAN[0],due:'27/12'}));assert.ok(!validPlan([DEFAULT_PLAN[0],DEFAULT_PLAN[0]]));
});

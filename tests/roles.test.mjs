import test from 'node:test';
import assert from 'node:assert/strict';
import { ROLES, KPI_KEYS, DEFAULT_ROLE, validRole, otherKpis, roleReading } from '../web/roles.js';
import { DEFAULT_GOALS } from '../web/format.js';
const names=Object.fromEntries(KPI_KEYS.map(key=>[key,key]));
const none=Object.fromEntries(KPI_KEYS.map(key=>[key,null]));
test('cada rol conserva los siete KPI entre destacados y resto',()=>{
  assert.deepEqual([...KPI_KEYS].sort(),Object.keys(DEFAULT_GOALS).sort());
  for(const role of Object.keys(ROLES))assert.deepEqual([...ROLES[role].kpis,...otherKpis(role)].sort(),[...KPI_KEYS].sort());
  assert.equal(validRole('inexistente'),DEFAULT_ROLE);assert.equal(validRole(null),DEFAULT_ROLE);assert.equal(validRole('toString'),DEFAULT_ROLE);
});
test('dirección no evalúa metas sin semana completa y señala el KPI más lejano',()=>{
  assert.match(roleReading('direccion',{progress:none,names,attention:85}),/semana completa/);
  const text=roleReading('direccion',{progress:{...none,active:90.9,retention:81.6,penetration:80},names,attention:85});
  assert.match(text,/^2 de 3 KPI evaluados requieren atención: penetration y retention\./);assert.match(text,/es penetration, con 80%/);
  assert.match(roleReading('direccion',{progress:{...none,active:104},names,attention:85}),/alcanzaron su meta/);
});
test('una retención no calculable no se informa como cero',()=>{
  const text=roleReading('marketing',{current:{active:7847,retention:null,returning:817,previous_active:7288,penetration:33.06}});
  assert.match(text,/no es calculable/);assert.doesNotMatch(text,/817|0,00%/);
});
test('las lecturas comercial y de operaciones salen de la selección',()=>{
  const ads=[{id:'a',ctr:.1},{id:'b',ctr:.5}];const adLabel=id=>`Creativo ${id}`;
  assert.match(roleReading('comercial',{current:{views:100,clicks:2},ads,adLabel}),/Creativo b tiene el mayor CTR \(0,500%\) y Creativo a, el menor/);
  assert.match(roleReading('comercial',{current:{views:0,clicks:0},ads:[],adLabel}),/No hay impresiones/);
  const heatmap=Array.from({length:7},()=>Array(24).fill(0));heatmap[4][13]=9;const current={wifi_users:5,wifi_sessions:9};
  assert.match(roleReading('operaciones',{current,onboard:{heatmap,lines:[{line:'12'},{line:'42'}]}}),/viernes a las 13 h\. Más usuarios: líneas 12 y 42\./);
  assert.equal(roleReading('operaciones',{current,onboard:null}),'5 usuarios en 9 sesiones.');
});

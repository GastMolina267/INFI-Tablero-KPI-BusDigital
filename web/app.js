import { integer, percent, escapeHtml as e, shortDate, rangeLabel, delta, DEFAULT_GOALS, validGoals, goalStatus } from './format.js';
import { icon, hydrateIcons } from './icons.js';
import { destroyCharts, trendChart, creativeChart, onboardDailyChart, barChart, weeklyChart } from './charts.js';
import { stopsMap } from './map.js';
import { dataUrl, isPages } from './data-source.js';
import { ROLES, DEFAULT_ROLE, validRole, otherKpis, roleReading } from './roles.js';
import { comparableWeeks, weeklySeries, funnelStages, buildAlerts, DEFAULT_PLAN, validPlan, STATUSES, PLAN_KPIS } from './insights.js';

const $ = selector => document.querySelector(selector);
const titles = { resumen:['Audiencia y rendimiento','Una mirada al acceso, la recurrencia y la respuesta del portal.','Resumen'], objetivos:['Objetivos que se pueden medir','Tres prioridades del negocio. Siete indicadores para tomar decisiones.','Objetivos y metas'], anuncios:['Rendimiento publicitario','Impresiones, alcance y respuesta de cada creativo del portal.','Publicidad'], abordo:['Audiencia a bordo','Cuándo, dónde y cómo se conectan los pasajeros al WiFi de los coches.','Audiencia a bordo'], calidad:['La confianza empieza en los datos','Cobertura, integridad y límites de las mediciones que usamos.','Calidad de datos'] };
const metricNames={active:'Cuentas con acceso',retention:'Retención de acceso',reach:'Alcance identificado',ctr:'CTR del portal',wifi_users:'Usuarios WiFi a bordo',wifi_retention:'Retención WiFi',penetration:'Penetración del portal'};
const metricIcons={active:'people',retention:'repeat',reach:'eye',ctr:'click',wifi_users:'wifi',wifi_retention:'repeat',penetration:'funnel'};
const RATES=new Set(['ctr','retention','wifi_retention','penetration']);
const WIFI=['wifi_users','wifi_retention','penetration'];
const baseFor=key=>WIFI.includes(key)?state.meta.wifi_base?.[{wifi_users:'users',wifi_retention:'retention',penetration:'penetration'}[key]]:state.meta.target_base[key];
function readStored(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
function store(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{/* The dashboard also works with storage disabled. */}}
// Goals saved before Objective 3 existed keep their values; new keys take the proposal.
const savedGoals={...DEFAULT_GOALS,...(readStored('busdigital:goals:v1',{})||{})};
const savedPlan=readStored('busdigital:plan:v1',null);
const query=new URLSearchParams(location.search);
const state={meta:null,data:null,start:query.get('start')||'2026-10-19',end:query.get('end')||'2026-10-25',ad:query.get('ad')||'',view:Object.hasOwn(titles,location.hash.slice(1))?location.hash.slice(1):'resumen',role:validRole(query.get('rol')),chart:ROLES[validRole(query.get('rol'))].chart,sort:{key:'ctr',direction:'desc'},goals:validGoals(savedGoals)?savedGoals:{...DEFAULT_GOALS},theme:readStored('busdigital:theme',matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'),controller:null,sequence:0,plan:validPlan(savedPlan)?savedPlan:DEFAULT_PLAN.map(item=>({...item})),trend:null};
if(!['light','dark'].includes(state.theme))state.theme='light';

function metricValue(key,value){return key==='ctr'?percent(value,3):RATES.has(key)?percent(value):integer(value);}
function numericValue(key,value){if(value==null)return 'No calculable';if(RATES.has(key))return Number(value).toLocaleString('es-AR',{minimumFractionDigits:key==='ctr'?3:2,maximumFractionDigits:key==='ctr'?3:2})+'<span class="unit">%</span>';return integer(value);}
function infoButton(key){return `<button class="info-button" data-info="${key}" aria-label="Cómo se calcula ${metricNames[key]||key}">${icon('info')}</button>`;}
function goal(key){if((key==='retention'||key==='wifi_retention')&&!state.data.period.cohort_comparable)return {label:'Cohorte no comparable',progress:null,tone:'neutral'};return goalStatus(state.data.current[key],state.goals[key],state.data.period.full_week,key,!!state.ad);}
// WiFi sessions share the 25/09 instrumentation boundary with advertising events.
function isComparable(key){const p=state.data.period;if(p.partial)return false;return ['ctr','reach','wifi_users','penetration'].includes(key)?p.advertising_comparable:key==='retention'||key==='wifi_retention'?p.retention_comparable:true;}
function comparison(key){
  const d=state.data;const p=d.period;
  if(p.partial)return '<span>Período parcial</span>';
  if(!isComparable(key))return '<span>Base previa no comparable</span>';
  const difference=delta(d.current[key],d.previous[key],RATES.has(key));
  if(difference==null)return '<span>Sin base de comparación</span>';
  const sign=difference>0?'+':'';const suffix=RATES.has(key)?' pp':'%';
  const formatted=Number(difference).toLocaleString('es-AR',{minimumFractionDigits:suffix===' pp'?2:1,maximumFractionDigits:suffix===' pp'?2:1});
  return `<span class="delta ${difference>0?'positive':difference<0?'negative':'neutral'}">${sign}${formatted}${suffix}</span><span>vs. período anterior</span>`;
}
// Daily trend drawn as inline SVG: lightweight context for the period total, not a second measurement.
function sparkline(key){
  const rows=state.data.daily||[];if(key==='retention'||key==='wifi_retention'||key==='penetration'||rows.length<2)return '';
  const values=rows.map(r=>r[key]);const valid=values.filter(v=>v!=null);if(valid.length<2)return '';
  const w=100,h=40,min=Math.min(...valid),max=Math.max(...valid),span=max-min||1;
  const points=values.map((v,i)=>v==null?null:[+(i/(values.length-1)*w).toFixed(2),+(h-4-(v-min)/span*(h-10)).toFixed(2)]).filter(Boolean);
  const line=points.map(([x,y],i)=>`${i?'L':'M'}${x} ${y}`).join(' ');
  const area=`${line} L${points.at(-1)[0]} ${h} L${points[0][0]} ${h} Z`;
  const label=key==='ctr'?'CTR diario':key==='reach'?'Alcance diario':key==='wifi_users'?'Usuarios por día':'Acceso diario';
  return `<div class="sparkline-wrap" title="${label} del período"><svg class="sparkline" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="spark-${key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#spark-${key})"/><path class="spark-line" d="${line}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" pathLength="1"/></svg><span>${label}</span></div>`;
}
function aside(key){
  const c=state.data.current;
  if(key==='retention')return c.returning==null||!c.previous_active?'':`<div class="kpi-aside"><strong>${integer(c.returning)}</strong><span>de ${integer(c.previous_active)} cuentas regresaron</span></div>`;
  if(key==='wifi_retention')return c.wifi_returning==null||!c.wifi_previous?'':`<div class="kpi-aside"><strong>${integer(c.wifi_returning)}</strong><span>de ${integer(c.wifi_previous)} usuarios volvieron</span></div>`;
  if(key==='penetration')return c.wifi_users?`<div class="kpi-aside"><strong>${integer(c.active)}</strong><span>cuentas en el portal</span></div>`:'';
  return sparkline(key);
}
function statusPill(s,compact=false){
  if(progressTone(s)==='behind')return `<span class="mini-status behind" title="Avance por debajo del 85% de la meta propuesta">${icon('info')}${compact?'Atención':'Requiere atención'}</span>`;
  return `<span class="mini-status ${s.tone}">${s.tone==='positive'?icon('check'):''}${s.label}</span>`;
}
const ATTENTION=85;
function progressTone(s){if(s.progress==null)return 'neutral';return s.progress>=100?'positive':s.progress>=ATTENTION?'near':'behind';}
function metricCard(key,index=0){
  const s=goal(key),value=state.data.current[key];
  const label=state.data.period.full_week?({active:'Acceso semanal',retention:'Retención semanal',wifi_users:'Usuarios WiFi semanales',wifi_retention:'Retención WiFi semanal'}[key]||metricNames[key]):metricNames[key];
  const width=s.progress==null?0:Math.max(0,Math.min(100,s.progress));
  return `<article class="kpi-card tone-${key}" style="--i:${index}" aria-label="${e(label)}"><div class="kpi-top"><span class="kpi-label"><span class="kpi-icon">${icon(metricIcons[key])}</span>${e(label)}</span>${infoButton(key)}</div><div class="kpi-body"><div class="kpi-value ${value==null?'no-value':''}" data-metric="${key}" data-value="${value??''}">${numericValue(key,value)}</div>${aside(key)}</div><div class="kpi-comparison">${comparison(key)}</div><div class="kpi-footer"><span>Meta <strong>${metricValue(key,state.goals[key])}</strong>${s.progress!=null?` <em class="kpi-pct">· ${percent(s.progress,0)}</em>`:''}</span>${statusPill(s,true)}</div><div class="kpi-progress ${progressTone(s)}" aria-hidden="true"><span style="width:${width}%"></span></div></article>`;
}
function cards(){return `<section class="objectives-row" aria-label="Indicadores por objetivo"><div class="objective-block"><div class="objective-heading"><span class="objective-number obj-1">OBJETIVO 1</span><h2>Ampliar y fidelizar la audiencia</h2><span>Todo el portal</span></div><div class="kpi-pair">${metricCard('active',0)}${metricCard('retention',1)}</div></div><div class="objective-block"><div class="objective-heading"><span class="objective-number obj-2">OBJETIVO 2</span><h2>Mejorar el alcance y la respuesta</h2><span>${state.ad?'Anuncio seleccionado':'Todos los anuncios'}</span></div><div class="kpi-pair">${metricCard('reach',2)}${metricCard('ctr',3)}</div></div></section>${objectiveThree(4)}`;}
function objectiveThree(offset=0,link=true){return `<section class="objectives-row single" aria-label="Objetivo 3"><div class="objective-block"><div class="objective-heading"><span class="objective-number obj-3">OBJETIVO 3</span><h2>Ampliar y fidelizar la audiencia WiFi a bordo</h2>${link?'<button class="text-button" data-view="abordo">Ver audiencia a bordo '+icon('chevron')+'</button>':'<span>Todos los coches con router</span>'}</div><div class="kpi-trio">${WIFI.map((key,i)=>metricCard(key,offset+i)).join('')}</div></div></section>`;}
function chartPanel(large=false){
  const mode=state.chart;const title=mode==='audience'?'Evolución de la audiencia':mode==='impressions'?'Impresiones del portal':'Evolución de la tasa de clics';
  return `<section class="panel"><div class="panel-header"><div><h2 id="trend-title">${title}</h2><p>Medición diaria · ${rangeLabel(state.start,state.end)}</p></div><span class="scope-badge">${mode==='audience'?'Cuentas únicas':'Publicidad'}</span></div><div class="chart-toolbar"><div class="segmented" role="group" aria-label="Métrica del gráfico"><button data-chart="audience" aria-pressed="${mode==='audience'}">Audiencia</button><button data-chart="impressions" aria-pressed="${mode==='impressions'}">Impresiones</button><button data-chart="ctr" aria-pressed="${mode==='ctr'}">CTR</button></div><div class="chart-legend">${mode==='audience'?'<span><i class="legend-dot tone-active"></i>Acceso</span><span><i class="legend-dot tone-reach"></i>Alcance identificado</span>':`<span><i class="legend-dot tone-${mode==='ctr'?'ctr':'reach'}"></i>${mode==='ctr'?'CTR del portal':'Impresiones'}</span>`}</div></div><div class="chart-container ${large?'large':''}"><canvas id="trend-chart" role="img" aria-label="${title}. Datos diarios disponibles en la exportación CSV."></canvas></div><p class="chart-annotation">${mode==='audience'?'Cuentas distintas en cada día; los valores diarios no se suman para obtener el alcance del período.':mode==='ctr'?'Clics / impresiones × 100. Un día sin impresiones se informa sin tasa.':'Cada evento view representa una aparición de un anuncio; una cuenta puede generar muchas impresiones.'}</p><div class="panel-footer"><span>Fuente: ${mode==='audience'?'accesos y eventos del portal':'eventos publicitarios'} · UTC−3</span><button class="text-button" data-info="${mode==='ctr'?'ctr':mode==='impressions'?'impressions':'active'}">Cómo leerlo</button></div></section>`;
}
// Goal progress as a ring per metric; the ring caps at 100% while the label keeps the real value.
function ring(key){
  const s=goal(key);const value=s.progress==null?0:Math.max(0,Math.min(100,s.progress));
  const aria=s.progress!=null?`role="progressbar" aria-label="Avance de ${metricNames[key]}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(value)}"`:'';
  return `<div class="ring tone-${key}" ${aria}><div class="ring-graphic"><svg viewBox="0 0 80 80" aria-hidden="true"><circle class="ring-track" cx="40" cy="40" r="33"/><circle class="ring-value" cx="40" cy="40" r="33" pathLength="100" style="stroke-dasharray:${value.toFixed(1)} 100"/></svg><strong>${s.progress==null?'—':percent(s.progress,0)}</strong></div><span>${metricNames[key]}</span>${progressTone(s)==='behind'?'<em class="ring-flag">Requiere atención</em>':''}</div>`;
}
function goalsSummary(){return `<aside class="panel goals-summary"><div class="panel-header"><div><h2>Seguimiento de metas</h2><p>Propuesta · 8 semanas, del 2 nov al 27 dic 2026</p></div><button class="info-button" data-edit-goals aria-label="Editar metas">${icon('edit')}</button></div><div class="goal-summary-item"><div class="goal-label">${icon('people')}Audiencia recurrente</div><p>Más cuentas que acceden y regresan.</p><div class="rings">${ring('active')}${ring('retention')}</div></div><div class="goal-summary-item"><div class="goal-label">${icon('ads')}Respuesta publicitaria</div><p>Más alcance y mejor interacción.</p><div class="rings">${ring('reach')}${ring('ctr')}</div></div><div class="goal-summary-item"><div class="goal-label">${icon('wifi')}Audiencia a bordo</div><p>Más pasajeros conectados que vuelven y llegan al portal.</p><div class="rings three">${WIFI.map(ring).join('')}</div></div><div class="goal-summary-note">${!state.data.period.full_week?'Las metas se evalúan con una semana completa.':state.ad?'Las metas publicitarias se evalúan con todos los anuncios.':'Avance respecto de metas propuestas, no del tiempo transcurrido.'}<br><button class="text-button" data-view="objetivos">Explorar los objetivos</button></div></aside>`;}
function sortedAds(){return [...state.data.ads].sort((a,b)=>{const key=state.sort.key;if(a[key]==null)return 1;if(b[key]==null)return -1;const comp=typeof a[key]==='number'?a[key]-b[key]:String(a[key]).localeCompare(String(b[key]));return (state.sort.direction==='asc'?1:-1)*comp;});}
function adIndex(id){return state.meta.ads.findIndex(a=>a.id===id)+1;}
function creativeTable(){
  const rows=sortedAds();
  const rates=rows.map(a=>a.ctr).filter(v=>v!=null);const top=rates.length?Math.max(...rates):0;
  const best=rows.length>1&&top>0?rows.find(a=>a.ctr===top)?.id:null;
  const columns=[['name','Anuncio'],['views','Impresiones'],['clicks','Clics'],['reach','Alcance identificado'],['ctr','CTR']];
  return `<section class="panel table-panel"><div class="panel-header"><div><h2>Rendimiento por creativo</h2><p>Tres piezas, una misma marca. Compará su respuesta observada.</p></div><span class="scope-badge">${rows.length} ${rows.length===1?'anuncio':'anuncios'}</span></div><div class="table-wrapper"><table><caption class="sr-only">Resultados publicitarios del ${e(state.start)} al ${e(state.end)}</caption><thead><tr>${columns.map(([key,label],i)=>`<th scope="col" class="${i?'numeric':''}" ${state.sort.key===key?`aria-sort="${state.sort.direction==='asc'?'ascending':'descending'}"`:''}><button data-sort="${key}" aria-label="Ordenar por ${label}">${label}<span aria-hidden="true">${state.sort.key===key?(state.sort.direction==='asc'?'▴':'▾'):'↕'}</span></button></th>`).join('')}</tr></thead><tbody>${rows.map(a=>`<tr><td><button class="creative-name" data-ad="${e(a.id)}" aria-label="Filtrar anuncio ${e(a.id.slice(0,8))}"><span class="creative-badge ad-${adIndex(a.id)}">${String(adIndex(a.id)).padStart(2,'0')}</span><span><strong>${e(a.name)}${a.id===best?`<span class="best-badge">${icon('award')}Mejor CTR</span>`:''}</strong><small>${a.duration?`${a.duration} s por rotación`:'Duración no informada'} · ID ${e(a.id.slice(0,8))}</small></span></button></td><td class="numeric">${integer(a.views)}</td><td class="numeric">${integer(a.clicks)}</td><td class="numeric">${integer(a.reach)}</td><td class="numeric ctr-cell"><span class="ctr-value"><span class="ctr-bar" aria-hidden="true"><i style="width:${a.ctr==null||!top?0:Math.max(4,a.ctr/top*100)}%"></i></span>${percent(a.ctr,3)}</span></td></tr>`).join('')}</tbody></table></div><p class="table-caption">Alcance: cuentas con userId. Una misma cuenta puede ver varios anuncios; no sumes la columna para calcular el alcance total.</p></section>`;
}
function identityNote(){const d=state.data.current;return `<div class="identity-note">${icon('info')}<p>${d.views?`El <strong>${percent(100*d.anonymous/d.views)}</strong> de las impresiones del período no tiene una cuenta asociada. El alcance identificado es parcial.`:'No hay impresiones registradas para esta selección. El CTR no es calculable.'} <button class="text-button" data-view="calidad">Ver cobertura</button></p></div>`;}
function creativePanel(){return `<section class="panel"><div class="panel-header"><div><h2>Respuesta por creativo</h2><p>CTR observado · mismo período</p></div></div>${state.data.ads.some(a=>a.views)?'<div class="chart-container compact"><canvas id="creative-chart" role="img" aria-label="CTR por anuncio. Los valores se detallan en la tabla de creativos."></canvas></div>':empty('No hay impresiones','Probá con otro período o anuncio.')}<div class="panel-footer"><span>Fuente: eventos del portal</span></div></section>`;}
// Stakeholder lens: changes emphasis in the overview only. Filters, formulas and exports stay the same.
const kpiSummary=key=>{const s=goal(key);return `<li class="tone-${key}"><span>${metricNames[key]}</span><strong>${metricValue(key,state.data.current[key])}</strong>${statusPill(s,true)}</li>`;};
function roleBar(){
  const role=ROLES[state.role];
  const reading=roleReading(state.role,{current:state.data.current,ads:state.data.ads,names:metricNames,attention:ATTENTION,adLabel:id=>`Creativo ${String(adIndex(id)).padStart(2,'0')}`,
    progress:Object.fromEntries(Object.keys(metricNames).map(key=>[key,goal(key).progress])),onboard:state.onboard?.key===onboardKey()?state.onboard.data:null});
  return `<section class="panel role-lens" aria-label="Resumen según interesado"><div class="role-head"><span class="role-label" id="role-label">Ver como</span><div class="segmented role-tabs" role="group" aria-labelledby="role-label">${Object.entries(ROLES).map(([key,r])=>`<button data-role="${key}" aria-pressed="${key===state.role}">${icon(r.icon)}${r.name}</button>`).join('')}</div><span class="role-note">Roles propuestos. Cambia el énfasis, no los cálculos.</span></div><div class="role-brief"><div><h2>${role.question}</h2><p>${e(reading)}</p></div><div class="role-decision"><h3>Decisión que habilita</h3><p>${role.decision}</p><button class="text-button" data-view="${role.view}">${role.link} ${icon('chevron')}</button></div></div></section>`;
}
function roleCards(){const keys=ROLES[state.role].kpis;return `<section class="role-kpis ${keys.length===3?'kpi-trio':'kpi-pair'}" aria-label="KPI destacados">${keys.map((key,i)=>metricCard(key,i)).join('')}</section>`;}
function otherMetrics(){return `<section class="panel other-kpis"><div class="panel-header"><div><h2>El resto de los KPI</h2><p>Para no perder de vista la estrategia completa.</p></div><button class="text-button" data-role="${DEFAULT_ROLE}">Ver como Dirección ${icon('chevron')}</button></div><ul>${otherKpis(state.role).map(kpiSummary).join('')}</ul></section>`;}
function roleEvidence(){
  const alerts=alertsPanel(ROLES[state.role].kpis);
  if(state.role==='comercial')return alerts+ `<div class="main-grid wide-side">${chartPanel()}${creativePanel()}</div>${creativeTable()}${identityNote()}`;
  if(state.role==='marketing')return `${alerts}${funnelPanel()}${chartPanel()}`;
  const o=state.onboard;
  if(!o||o.key!==onboardKey())return skeleton();
  if(o.error)return empty('No pudimos cargar la audiencia a bordo',o.error);
  return `${alerts}${heatPanel(o.data)}<div class="insight-row two-panels">${onboardDailyPanel(o.data)}${linesPanel(o.data)}</div>`;
}
// The funnel: four totals of the selection, from riders on board to clicks on ads.
function funnelPanel(){
  const stages=funnelStages(state.data.current,!!state.ad);const top=Math.max(1,stages[0].value||0);
  return `<section class="panel funnel-panel"><div class="panel-header"><div><h2>El embudo a bordo</h2><p>Del pasajero conectado al clic · ${rangeLabel(state.start,state.end)}</p></div><span class="scope-badge">${state.ad?'Anuncio seleccionado':'Todos los anuncios'}</span></div><ol class="funnel">${stages.map((s,i)=>`<li class="tone-${s.key==='clicks'?'ctr':s.key}" style="--i:${i}"><div class="funnel-text"><span>${s.label}</span><strong>${integer(s.value)} <small>${s.unit}</small></strong></div><div class="funnel-bar"><i style="width:${Math.max(.8,100*(s.value||0)/top).toFixed(2)}%"></i></div><p>${s.rate===undefined?s.note:s.rate==null?'Sin base para el cociente':`<b>${percent(s.rate,s.digits||1)}</b> ${s.note}`}</p></li>`).join('')}</ol><div class="panel-footer"><span>Las etapas cuentan unidades distintas: usuarios RADIUS, cuentas del portal y eventos de clic. Los cocientes comparan totales, no siguen a las mismas personas.</span></div></section>`;
}
const ALERT_TONES={atencion:['Atención','info'],oportunidad:['Oportunidad','funnel'],logro:['Logro','check'],dato:['Dato','database']};
function currentAlerts(){
  return buildAlerts({current:state.data.current,previous:state.data.previous,ads:state.data.ads,names:metricNames,attention:ATTENTION,
    format:(key,value)=>metricValue(key,value),comparable:isComparable,adLabel:id=>`Creativo ${String(adIndex(id)).padStart(2,'0')}`,
    progress:{...Object.fromEntries(Object.keys(metricNames).map(key=>[key,goal(key).progress])),goals:state.goals}});
}
function alertsPanel(keys=null){
  const alerts=currentAlerts().filter(a=>!keys||a.kpis.some(k=>keys.includes(k)));
  return `<section class="panel alerts-panel"><div class="panel-header"><div><h2>Alertas del período</h2><p>Reglas fijas sobre la selección actual</p></div><span class="scope-badge">${alerts.length}</span></div>${alerts.length?`<ul class="alert-list">${alerts.map(a=>`<li class="alert-item ${a.tone}"><span class="alert-icon">${icon(ALERT_TONES[a.tone][1])}</span><div><span class="alert-tone">${ALERT_TONES[a.tone][0]}</span><h3>${e(a.title)}</h3><p>${e(a.text)}</p></div><button class="icon-button" data-view="${a.view}" aria-label="Ver detalle: ${e(a.title)}">${icon('chevron')}</button></li>`).join('')}</ul>`:'<p class="alerts-empty">Sin alertas para esta selección.</p>'}<div class="panel-footer"><span>Atención: menos del ${ATTENTION}% de la meta o una caída comparable.</span><button class="text-button" data-info="alerts">Reglas</button></div></section>`;
}
function setRole(role){
  state.role=validRole(role);state.chart=ROLES[state.role].chart;state.view='resumen';render(true);updateUrl();
  $(`.role-tabs [data-role="${state.role}"]`)?.focus({preventScroll:true});
}
const usesOnboard=()=>state.view==='abordo'||(state.view==='resumen'&&state.role==='operaciones');
function overview(){return roleBar()+(state.role===DEFAULT_ROLE?strategicOverview():roleCards()+roleEvidence()+otherMetrics());}
function strategicOverview(){return cards()+`${alertsPanel()}${funnelPanel()}<div class="main-grid">${chartPanel()}${goalsSummary()}</div>`+creativeTable()+identityNote();}
function advertising(){
  const c=state.data.current;
  return `<section class="objectives-row"><div class="objective-block"><div class="objective-heading"><span class="objective-number obj-2">OBJETIVO 2</span><h2>Alcance y respuesta publicitaria</h2></div><div class="kpi-pair">${metricCard('reach')}${metricCard('ctr')}</div></div><div class="reading"><div class="eyebrow">CONTEXTO DEL PERÍODO</div><h3>${integer(c.views)} impresiones · ${integer(c.clicks)} clics</h3><p>El CTR evalúa la respuesta registrada. No equivale a compras, ingresos ni conversiones comerciales.</p></div></section><div class="main-grid">${chartPanel(true)}${creativePanel()}</div>${creativeTable()}${identityNote()}`;
}
function goalDetail(key){
  const s=goal(key);const c=state.data.current[key];
  return `<article class="goal-detail tone-${key}"><div class="goal-detail-top"><h3><span class="kpi-icon">${icon(metricIcons[key])}</span>${metricNames[key]}</h3>${statusPill(s)}</div><div class="goal-values"><strong>${metricValue(key,c)}</strong><span>/ meta ${metricValue(key,state.goals[key])}</span></div><div class="progress ${progressTone(s)}"><span style="width:${s.progress==null?0:Math.min(100,Math.max(0,s.progress))}%"></span></div><p>${s.progress==null?'Seleccioná una semana completa y todos los anuncios para evaluar las metas correspondientes.':`${percent(s.progress,1)} de la meta propuesta. Base histórica: ${metricValue(key,baseFor(key))}.`}</p><button class="text-button" data-info="${key}">Consultar definición ${icon('info')}</button></article>`;
}
function objectives(){return `<div class="section-title"><div><h2>Del objetivo a la decisión</h2><p>Metas iniciales a validar con el negocio. Base: 19–25 oct 2026.</p></div><button class="button secondary" data-edit-goals>${icon('edit')}Editar metas</button></div><section class="panel objective-detail"><div class="objective-detail-header"><div><div class="eyebrow">OBJETIVO 1 · AUDIENCIA</div><h2>Ampliar y fidelizar la audiencia con acceso registrado</h2><p>Al 27/12/2026 (8 semanas desde el 02/11), alcanzar al menos ${integer(state.goals.active)} cuentas con acceso semanal y una retención de acceso de ${percent(state.goals.retention)}, respecto de la base del 19–25/10.</p><div class="objective-meta"><span>Medición semanal</span><span>Fuente: accesos del portal</span><span>Responsable propuesto: marketing / producto</span></div></div><span class="scope-badge">Todo el portal</span></div><div class="goal-detail-grid">${goalDetail('active')}${goalDetail('retention')}</div></section><section class="panel objective-detail"><div class="objective-detail-header"><div><div class="eyebrow">OBJETIVO 2 · PUBLICIDAD</div><h2>Ampliar el alcance y mejorar la respuesta publicitaria</h2><p>Al 27/12/2026 (8 semanas desde el 02/11), alcanzar al menos ${integer(state.goals.reach)} cuentas identificadas y un CTR de ${percent(state.goals.ctr,3)}, manteniendo los criterios de registro y la población de comparación.</p><div class="objective-meta"><span>Medición semanal</span><span>Fuente: eventos publicitarios</span><span>Responsable propuesto: marketing comercial</span></div></div><span class="scope-badge">Todos los anuncios</span></div><div class="goal-detail-grid">${goalDetail('reach')}${goalDetail('ctr')}</div></section><section class="panel objective-detail obj3"><div class="objective-detail-header"><div><div class="eyebrow">OBJETIVO 3 · AUDIENCIA A BORDO</div><h2>Ampliar y fidelizar la audiencia WiFi, y convertirla en audiencia del portal</h2><p>Al 27/12/2026 (8 semanas desde el 02/11), alcanzar al menos ${integer(state.goals.wifi_users)} usuarios WiFi semanales, una retención WiFi de ${percent(state.goals.wifi_retention)} y una penetración del portal de ${percent(state.goals.penetration)}, con la misma definición de sesión y la flota con router.</p><div class="objective-meta"><span>Medición semanal</span><span>Fuente: sesiones RADIUS de los routers a bordo</span><span>Responsable propuesto: producto / operaciones</span></div></div><span class="scope-badge">Todos los coches con router</span></div><div class="goal-detail-grid three">${WIFI.map(goalDetail).join('')}</div></section><div class="reading"><div class="eyebrow">CRITERIO DE GESTIÓN</div><h3>Una meta requiere una base y un plazo</h3><p>El plazo es de 8 semanas completas, del lunes 02/11 al domingo 27/12/2026, y se evalúa semana a semana contra la base del 19–25/10. Antes de la primera semana conviene validar la factibilidad y acordar las cuentas de prueba a excluir. Editar una meta cambia el umbral local; no modifica la fórmula ni los datos históricos.</p></div>`+trendSection()+planSection();}
// Weekly tracking: the comparable complete weeks, independent of the filters, with each goal.
function trendRange(){if(!state.meta.stable_from||!state.meta.cutoff)return null;const weeks=comparableWeeks(state.meta.stable_from,state.meta.cutoff);return weeks.length?{start:weeks[0].start,end:weeks.at(-1).end,count:weeks.length}:null;}
async function loadTrend(){
  const range=trendRange();if(!range||state.trend?.data||state.trend?.loading)return;
  state.trend={loading:true};
  try{
    const response=await fetch(dataUrl('dashboard',{start:range.start,end:range.end}));const data=await response.json();
    if(!response.ok)throw new Error(data.error||'No fue posible consultar la evolución semanal.');
    state.trend={data:weeklySeries(data.weekly,state.meta.stable_from)};
  }catch(error){state.trend={error:error.message};}
  if(state.view==='objetivos'&&state.data)render();
}
const WEEK_TONES={active:'c-active',retention:'c-retention',reach:'c-reach',ctr:'c-ctr',wifi_users:'c-wifi',wifi_retention:'c-wret',penetration:'c-pen'};
function trendSection(){
  const range=trendRange();if(!range)return '';
  const t=state.trend;const head=`<div class="section-title"><div><h2>Evolución semanal</h2><p>${range.count} semanas completas comparables, del ${shortDate(range.start)} al ${shortDate(range.end,true)} · todos los anuncios. No cambia con los filtros.</p></div></div>`;
  if(!t?.data)return head+(t?.error?empty('No pudimos cargar la evolución semanal',t.error):`<div class="skeleton" aria-hidden="true"><div class="skeleton-kpis">${'<div class="skeleton-card"><i class="sk sk-line w40"></i><i class="sk sk-block" style="height:110px"></i></div>'.repeat(4)}</div></div>`);
  return head+`<section class="week-grid">${Object.keys(metricNames).map(key=>{
    const rows=t.data;const last=rows.at(-1)?.[key];const first=rows.find(r=>r[key]!=null)?.[key];const firstWeek=rows.find(r=>r[key]!=null);
    const d=first!=null&&last!=null&&firstWeek!==rows.at(-1)?delta(last,first,RATES.has(key)):null;
    const missing=rows.filter(r=>r[key]==null).map(r=>shortDate(r.start));
    return `<article class="panel week-card tone-${key}"><div class="week-head"><span class="kpi-icon">${icon(metricIcons[key])}</span><h3>${metricNames[key]}</h3>${infoButton(key)}</div><div class="week-value"><strong>${metricValue(key,last)}</strong>${d==null?'':`<span class="delta ${d>0?'positive':d<0?'negative':'neutral'}">${d>0?'+':''}${d.toLocaleString('es-AR',{maximumFractionDigits:RATES.has(key)?2:1,minimumFractionDigits:RATES.has(key)?2:1})}${RATES.has(key)?' pp':'%'}</span><small>desde la semana del ${shortDate(firstWeek.start)}</small>`}</div><div class="chart-container week-chart"><canvas id="week-${key}" role="img" aria-label="${metricNames[key]} por semana: ${rows.map(r=>`${shortDate(r.start)} ${metricValue(key,r[key])}`).join(', ')}. Meta ${metricValue(key,state.goals[key])}."></canvas></div><p class="week-note">Línea punteada: meta ${metricValue(key,state.goals[key])}.${missing.length?` Semana del ${missing.join(', ')}: no comparable.`:''}</p></article>`;}).join('')}</section>`;
}
function trendCharts(){
  if(!state.trend?.data)return;const rows=state.trend.data;
  for(const key of Object.keys(metricNames))weeklyChart(`week-${key}`,rows.map(r=>shortDate(r.start)),rows.map(r=>r[key]),state.goals[key],{tone:WEEK_TONES[key],rate:RATES.has(key),digits:key==='ctr'?3:2});
}
// Action plan: proposed initiatives tied to a KPI, editable and kept in this browser like the goals.
const planKpiName=key=>key==='datos'?'Gobierno del dato':metricNames[key];
function planSection(){
  const counts=Object.fromEntries(STATUSES.map(s=>[s,state.plan.filter(i=>i.status===s).length]));
  return `<div class="section-title" id="plan"><div><h2>Plan de acción</h2><p>Iniciativas propuestas para mover cada KPI. Responsables y fechas a confirmar con el negocio.</p></div><div class="plan-actions"><button class="button secondary" data-reset-plan>Restablecer propuesta</button><button class="button primary" data-add-initiative>${icon('edit')}Agregar iniciativa</button></div></div>
  <section class="panel table-panel plan-panel"><div class="plan-summary">${STATUSES.map(s=>`<span class="plan-count status-${s.replace(' ','-').toLowerCase()}"><strong>${counts[s]}</strong> ${s.toLowerCase()}</span>`).join('')}</div><div class="table-wrapper"><table><caption class="sr-only">Plan de acción</caption><thead><tr><th scope="col">Iniciativa</th><th scope="col">KPI</th><th scope="col">Responsable propuesto</th><th scope="col">Fecha propuesta</th><th scope="col">Estado</th><th scope="col"><span class="sr-only">Acciones</span></th></tr></thead><tbody>${state.plan.length?state.plan.map(i=>`<tr><td class="plan-title">${e(i.title)}</td><td><span class="plan-kpi tone-${i.kpi==='datos'?'none':i.kpi}">${e(planKpiName(i.kpi))}</span></td><td>${e(i.owner)}</td><td>${e(shortDate(i.due,true))}</td><td><select class="plan-status status-${i.status.replace(' ','-').toLowerCase()}" data-status="${e(i.id)}" aria-label="Estado de: ${e(i.title)}">${STATUSES.map(s=>`<option ${s===i.status?'selected':''}>${s}</option>`).join('')}</select></td><td class="plan-row-actions"><button class="icon-button" data-edit-initiative="${e(i.id)}" aria-label="Editar: ${e(i.title)}">${icon('edit')}</button><button class="icon-button" data-remove-initiative="${e(i.id)}" aria-label="Quitar: ${e(i.title)}">${icon('x')}</button></td></tr>`).join(''):`<tr><td colspan="6" class="plan-empty">No hay iniciativas. Agregá una o restablecé la propuesta.</td></tr>`}</tbody></table></div><div class="panel-footer"><span>Se guarda en este navegador. Completar una iniciativa no cambia los KPI: el efecto se ve en la evolución semanal.</span></div></section>`;
}
function savePlan(plan,message){state.plan=plan;store('busdigital:plan:v1',plan);render();if(message)toast(message);}
function editInitiative(id=null){
  const item=state.plan.find(i=>i.id===id)||{id:'',title:'',kpi:'penetration',owner:'',due:'2026-11-30',status:'Pendiente'};
  const form=$('#plan-form');form.elements.id.value=item.id;form.elements.title.value=item.title;form.elements.kpi.value=item.kpi;form.elements.owner.value=item.owner;form.elements.due.value=item.due;form.elements.status.value=item.status;
  $('#plan-title').textContent=id?'Editar iniciativa':'Nueva iniciativa';$('#plan-dialog').showModal();form.elements.title.focus();
}
const DAYS=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
const GENDER={female:'Mujer',male:'Varón',other:'Otro',sin_dato:'Sin dato'};
function share(part,total){return total?100*part/total:null;}
function onboardKey(){return `${state.start}|${state.end}`;}
async function loadOnboard(){
  const key=onboardKey();if(state.onboard?.key===key||state.onboardLoading===key)return;
  state.onboardLoading=key;
  try{
    const response=await fetch(dataUrl('onboard', {start:state.start,end:state.end}));const data=await response.json();
    if(response.status===404 && !isPages)throw new Error('El servidor en ejecución es de una versión anterior. Detenelo (Ctrl+C) y volvé a iniciarlo con npm start o npm run dev.');
    if(!response.ok)throw new Error(data.error||'No fue posible consultar la audiencia a bordo.');
    if(key!==onboardKey())return;state.onboard={key,data,error:null};
  }catch(error){if(key===onboardKey())state.onboard={key,data:null,error:error.message};}
  finally{if(state.onboardLoading===key)state.onboardLoading=null;}
  if(usesOnboard())render(true);
}
function heatmap(matrix){
  const max=Math.max(1,...matrix.flat());
  const peak=matrix.flatMap((row,d)=>row.map((v,h)=>({v,d,h}))).sort((a,b)=>b.v-a.v)[0];
  return `<div class="heatmap-wrap"><table class="heatmap" aria-label="Sesiones por día de la semana y hora"><thead><tr><th scope="col"><span class="sr-only">Día</span></th>${Array.from({length:24},(_,h)=>`<th scope="col">${h%3===0?h:''}<span class="sr-only">${h} h</span></th>`).join('')}</tr></thead><tbody>${matrix.map((row,d)=>`<tr><th scope="row">${DAYS[d]}</th>${row.map((v,h)=>`<td style="--v:${(v/max).toFixed(3)}" title="${DAYS[d]} ${h}:00 · ${integer(v)} sesiones"><span class="sr-only">${DAYS[d]} ${h} h: ${integer(v)} sesiones</span></td>`).join('')}</tr>`).join('')}</tbody></table><div class="heatmap-legend"><span>Menos</span><i></i><span>Más</span>${peak?.v?`<strong>Pico: ${DAYS[peak.d]} ${peak.h}:00 · ${integer(peak.v)} sesiones</strong>`:''}</div></div>`;
}
function distribution(id,title,subtitle,labels,keys,source,tone,unit){
  const total=keys.reduce((sum,k)=>sum+(source[k]||0),0);
  return `<section class="panel"><div class="panel-header"><div><h2>${title}</h2><p>${subtitle}</p></div></div><div class="chart-container compact"><canvas id="${id}" role="img" aria-label="${title}: ${keys.map((k,i)=>`${labels[i]} ${percent(share(source[k]||0,total),0)}`).join(', ')}"></canvas></div><div class="panel-footer"><span>${unit}</span></div></section>`;
}
function onboardDailyPanel(d){const t=d.totals;return `<section class="panel"><div class="panel-header"><div><h2>Pasajeros conectados por día</h2><p>Medición diaria · ${rangeLabel(state.start,state.end)}</p></div><span class="scope-badge">${integer(t.sessions)} sesiones · ${integer(Math.round(t.gb))} GB</span></div><div class="chart-toolbar"><span></span><div class="chart-legend"><span><i class="legend-dot tone-wifi_users"></i>Usuarios WiFi</span><span><i class="legend-dot tone-penetration"></i>Sesiones</span></div></div><div class="chart-container"><canvas id="onboard-chart" role="img" aria-label="Usuarios WiFi y sesiones por día. Datos diarios disponibles en la exportación CSV."></canvas></div><p class="chart-annotation">Usuarios distintos en cada día; no se suman para obtener los usuarios del período.</p><div class="panel-footer"><span>Fuente: sesiones RADIUS de los routers · UTC−3</span><button class="text-button" data-info="wifi_users">Cómo leerlo</button></div></section>`;}
function heatPanel(d){return `<section class="panel heat-panel"><div class="panel-header"><div><h2>¿Cuándo se conectan?</h2><p>Sesiones iniciadas por día de la semana y hora · Córdoba (UTC−3)</p></div><span class="scope-badge">Planificación de pauta y capacidad</span></div>${heatmap(d.heatmap)}</section>`;}
function linesPanel(d){const t=d.totals,topLines=d.lines.slice(0,15);return `<section class="panel"><div class="panel-header"><div><h2>Ranking de líneas</h2><p>Usuarios WiFi distintos por línea · top ${topLines.length}</p></div><span class="scope-badge">${percent(t.line_coverage,0)} de sesiones atribuidas</span></div><div class="chart-container tall"><canvas id="lines-chart" role="img" aria-label="Usuarios WiFi por línea: ${topLines.slice(0,5).map(l=>`línea ${e(l.line)} ${integer(l.users)}`).join(', ')}"></canvas></div><div class="panel-footer"><span>Sesión → router → coche → línea vigente a esa hora</span></div></section>`;}
function onboardView(){
  const c=state.data.current;const o=state.onboard;
  const head=objectiveThree(0,false);
  if(!o||o.key!==onboardKey())return head+skeleton();
  if(o.error)return head+empty('No pudimos cargar la audiencia a bordo',o.error);
  const d=o.data,t=d.totals;
  const freqKeys=['1','2','3-4','5-7','8+'];
  const insights=[
    ['funnel','Conversión al portal',c.penetration==null?'Sin datos':`${percent(c.penetration,1)} de los usuarios WiFi`,`${integer(c.active)} cuentas accedieron al portal y ${integer(c.wifi_users)} usuarios se conectaron al WiFi. La audiencia potencial del portal es ${(c.wifi_users/Math.max(1,c.active)).toLocaleString('es-AR',{maximumFractionDigits:1})} veces la actual.`],
    ['repeat','Usuarios recurrentes',`${percent(share(t.returning,t.users),0)} ya se había conectado antes`,`${integer(t.new)} usuarios se conectaron por primera vez en el período. ${integer((d.frequency['5-7']||0)+(d.frequency['8+']||0))} usaron el WiFi cinco días o más.`],
    ['shield','Verificación pendiente',`${percent(t.pending_share,0)} de los usuarios`,`${integer(t.pending)} usuarios del período siguen en el grupo con verificación pendiente al corte del dump: navegan con límites y son candidatos a completar su registro.`],
  ];
  return head+`<section class="insight-cards">${insights.map(([ic,label,value,text],i)=>`<article class="insight-card" style="--i:${i}"><span class="insight-icon">${icon(ic)}</span><div><span class="eyebrow">${label}</span><h3>${value}</h3><p>${text}</p></div></article>`).join('')}</section>
  <div class="main-grid wide-side">${onboardDailyPanel(d)}
  ${distribution('frequency-chart','Frecuencia de uso','Días con conexión por usuario en el período',['1 día','2 días','3–4','5–7','8+'],freqKeys,d.frequency,'c-wret','Usuarios según días distintos con al menos una sesión')}</div>
  ${heatPanel(d)}
  <section class="panel map-panel"><div class="panel-header"><div><h2>¿Dónde suben los pasajeros conectados?</h2><p>Paradas donde inician las sesiones · ${percent(t.stop_coverage,0)} de las sesiones tiene parada asociada</p></div><span class="scope-badge">Top ${d.boarding.length} paradas</span></div><div class="map-layout"><div class="map-canvas" data-map><canvas role="img" aria-label="Mapa de paradas de subida; el detalle está en el ranking."></canvas><div class="map-tip" hidden></div><span class="map-attr"></span></div><ol class="stop-list">${d.boarding.slice(0,10).map((s,i)=>`<li><span class="stop-rank">${i+1}</span><span class="stop-name">${e(s.address||'Parada sin dirección')}</span><strong>${integer(s.sessions)}</strong></li>`).join('')}</ol></div></section>
  <div class="insight-row two-panels">${linesPanel(d)}
  <section class="panel"><div class="panel-header"><div><h2>Perfil de la audiencia</h2><p>Cuentas vinculadas · ${percent(t.profile_coverage,0)} de los usuarios del período</p></div><span class="scope-badge">Muestra, no total</span></div><div class="profile-grid"><div><h3 class="mini-title">Género</h3><div class="chart-container mini"><canvas id="gender-chart" role="img" aria-label="Distribución por género de las cuentas vinculadas"></canvas></div></div><div><h3 class="mini-title">Edad</h3><div class="chart-container mini"><canvas id="age-chart" role="img" aria-label="Distribución por edad de las cuentas vinculadas"></canvas></div></div></div><div class="panel-footer"><span>Solo usuarios WiFi cuyo usuario coincide con una cuenta registrada</span></div></section></div>
  <div class="insight-row three-panels">${distribution('duration-chart','Duración de sesión','Sesiones según minutos conectados',['<1','1–5','5–15','15–30','30–60','60+'],['<1','1-5','5-15','15-30','30-60','60+'],d.duration,'c-wifi','Minutos por sesión')}
  ${distribution('data-chart','Consumo por sesión','Sesiones según MB transferidos',['<1','1–10','10–50','50–200','200+'],['<1','1-10','10-50','50-200','200+'],d.data,'c-pen','MB por sesión (subida + bajada)')}
  <section class="panel"><div class="panel-header"><div><h2>Límites del servicio</h2><p>Avisos por límite de tiempo o consumo</p></div></div><div class="chart-container compact"><canvas id="warnings-chart" role="img" aria-label="Avisos de límite por día"></canvas></div><div class="panel-footer"><span>${percent(share(d.causes['Session-Timeout']||0,t.sessions),1)} de las sesiones termina por tiempo máximo</span></div></section></div>
  <div class="identity-note">${icon('info')}<p>Usuarios WiFi y cuentas del portal son sistemas de identidad distintos: la penetración compara totales, no personas vinculadas una a una. <button class="text-button" data-view="calidad">Ver cobertura</button></p></div>`;
}
function onboardCharts(){
  const o=state.onboard;if(!o?.data||o.key!==onboardKey())return;
  const d=o.data;const top=d.lines.slice(0,15);
  onboardDailyChart(state.data);
  barChart('frequency-chart',['1 día','2 días','3–4','5–7','8+'],['1','2','3-4','5-7','8+'].map(k=>d.frequency[k]||0),{tone:'c-wret',unit:'Usuarios'});
  barChart('lines-chart',top.map(l=>`Línea ${l.line}`),top.map(l=>l.users),{tone:'c-wifi',horizontal:true,unit:'Usuarios WiFi distintos',highlight:3});
  const genders=['female','male','other','sin_dato'].filter(k=>d.gender[k]);
  barChart('gender-chart',genders.map(k=>GENDER[k]),genders.map(k=>d.gender[k]),{tone:'c-wret',unit:'Cuentas'});
  const ages=['13-17','18-24','25-34','35-44','45-54','55-64','65+'];
  barChart('age-chart',ages.map(k=>`${k} años`),ages.map(k=>d.age[k]||0),{tone:'c-pen',unit:'Cuentas',horizontal:true});
  barChart('duration-chart',['<1','1–5','5–15','15–30','30–60','60+'],['<1','1-5','5-15','15-30','30-60','60+'].map(k=>d.duration[k]||0),{tone:'c-wifi',unit:'Sesiones'});
  barChart('data-chart',['<1','1–10','10–50','50–200','200+'],['<1','1-10','10-50','50-200','200+'].map(k=>d.data[k]||0),{tone:'c-pen',unit:'Sesiones'});
  barChart('warnings-chart',d.warnings.map(w=>shortDate(w.day)),d.warnings.map(w=>w.time+w.consumption),{tone:'amber-bar',unit:'Avisos'});
  const map=document.querySelector('[data-map]');if(map)stopsMap(map,d.boarding);
}
function empty(title,text){return `<div class="empty-state">${icon('database')}<h3>${e(title)}</h3><p>${e(text)}</p></div>`;}
function quality(){
  const c=state.data.current;const meta=state.meta;
  const issues=[
    ['calendar','Cambio de registro de impresiones','Las impresiones se registran sistemáticamente desde el 25/09, según la maqueta. Antes hay clics con muy pocas vistas. Los filtros se limitan al tramo comparable.','Límite temporal',false],
    ['eye','Alcance con identidad parcial',c.views?`${integer(c.anonymous)} de ${integer(c.views)} impresiones del período no tienen userId (${percent(100*c.anonymous/c.views)}). Las cuentas identificadas no representan todas las personas alcanzadas.`:'No hay impresiones para medir la cobertura en esta selección.','Cobertura parcial',false],
    ['shield','Relaciones revisadas sin referencias huérfanas','En el análisis se comprobaron las referencias de eventos a usuarios y anuncios, y de accesos a usuarios. No hay IDs repetidos en las dos tablas de eventos revisadas.','Verificado',true],
    ['repeat','Repeticiones de acceso el 26/08','Hay 11.659 filas adicionales con el mismo usuario, fuente e instante. Los KPI de audiencia usan cuentas distintas. La ventana de comparación comienza después de esa fecha.','Control aplicado',true],
    ['people','Cuentas de prueba sin lista de exclusión','La maqueta menciona exclusiones, pero los archivos no aportan una lista reproducible. Las bases y metas siguen siendo preliminares hasta acordarla.','Pendiente de negocio',false],
    ['wifi','Sesiones WiFi desde el 25/09','El 24–25/09 cambia el registro de sesiones: se multiplican por cinco y el consumo medio cae de unos 100 a 30 MB. Las comparaciones de audiencia a bordo empiezan en el tramo estable.','Límite temporal',false],
    ['bus','Atribución a líneas y paradas','Cada sesión se asigna a la línea vigente del coche según su router. Alrededor del 68% de las sesiones tiene línea y el 71% una parada de subida; el resto se conserva en los totales.','Cobertura parcial',false],
    ['funnel','Dos sistemas de identidad','Los usuarios WiFi (RADIUS) y las cuentas del portal no comparten un identificador completo: solo una parte se vincula por email. La penetración compara totales y el perfil demográfico es una muestra.','Interpretación',false],
    ['clock','Corte histórico y períodos completos','El dump llega al 27/10/2026 a las 15:36 de Córdoba. Ese día es parcial. El tablero inicia en la última semana completa para comparar intervalos equivalentes.','Corte documentado',true],
  ];
  const tables=[...meta.inventory].sort((a,b)=>b.rows-a.rows);
  return `<section class="quality-overview"><article class="quality-stat"><span>Tablas con registros</span><strong>${integer(meta.validation.nonempty_tables)} <span class="small">/ ${meta.validation.table_definitions}</span></strong><p>Inventario completo del dump</p></article><article class="quality-stat"><span>Filas leídas</span><strong>${integer(meta.validation.rows)}</strong><p>Datos y catálogos; no son personas únicas</p></article><article class="quality-stat"><span>Impresiones identificadas</span><strong>${percent(c.identified,1)}</strong><p>Cobertura del período y anuncio seleccionados</p></article></section><section class="panel quality-list"><div class="panel-header" style="padding-bottom:18px"><div><h2>Controles y límites de interpretación</h2><p>Qué podemos afirmar y qué necesita una definición adicional.</p></div></div>${issues.map(([ic,title,text,status,ok])=>`<article class="quality-item"><span class="quality-icon">${icon(ic)}</span><div><h3>${title}</h3><p>${e(text)}</p></div><span class="quality-tag ${ok?'ok':''}">${status}</span></article>`).join('')}<div class="provenance">${icon('database')}<div>Archivo fuente: <strong>${e(meta.source)}</strong><br><code>SHA-256 ${e(meta.sha256.slice(0,24))}…</code> · Fechas en Córdoba (UTC−3)</div></div></section><div class="insight-row" style="margin-bottom:24px"><article class="reading"><div class="eyebrow">ALCANCE FUNCIONAL</div><h3>Campañas, notificaciones y canjes sin registros</h3><p>Sus tablas están vacías. Este dashboard evalúa audiencia y anuncios; el dump no permite sostener KPI de ingresos, ROI o conversión a ventas.</p></article><article class="reading"><div class="eyebrow">PREDICCIÓN</div><h3>Cuatro semanas comparables</h3><p>Es una base inicial para seguimiento. La comparación con el período anterior sirve como referencia observada; no se presenta como una predicción ni garantiza resultados futuros.</p></article></div><section class="panel table-panel"><div class="panel-header"><div><h2>Principales fuentes del dump</h2><p>Volumen bruto de las doce tablas con más registros.</p></div></div><div class="table-wrapper"><table><thead><tr><th scope="col">Tabla</th><th scope="col" class="numeric">Filas</th></tr></thead><tbody>${tables.slice(0,12).map(t=>`<tr><td>${e(t.name)}</td><td class="numeric">${integer(t.rows)}</td></tr>`).join('')}</tbody></table></div><div class="table-caption">Los 96 bloques se leyeron completos, validando compresión, terminadores COPY y cantidad de columnas.</div></section>`;
}
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
// Numbers count up from zero when a view or a new selection appears.
function countUp(root){
  if(reducedMotion())return;
  root.querySelectorAll('.kpi-value[data-value]').forEach(el=>{
    const key=el.dataset.metric,target=Number(el.dataset.value);if(el.dataset.value===''||!Number.isFinite(target))return;
    const integerMetric=key==='active'||key==='reach';const started=performance.now(),duration=900;
    const frame=now=>{const t=Math.min(1,(now-started)/duration),eased=1-Math.pow(1-t,4),v=target*eased;
      el.innerHTML=numericValue(key,t<1&&integerMetric?Math.round(v):t<1?v:target);if(t<1)requestAnimationFrame(frame);};
    requestAnimationFrame(frame);
  });
}
function enter(root){
  [...root.children].forEach((child,i)=>child.style.setProperty('--i',i));
  root.classList.remove('is-entering');void root.offsetWidth;root.classList.add('is-entering');
  clearTimeout(enter.timer);enter.timer=setTimeout(()=>root.classList.remove('is-entering'),1400);
  countUp(root);
}
// Headlines for the hero, derived only from the current selection.
function heroStats(){
  const d=state.data,p=d.period,c=d.current,items=[];
  items.push(['calendar',rangeLabel(state.start,state.end),p.full_week?'Semana completa':p.partial?'Incluye un día parcial':`${p.days} días`]);
  const change=!p.partial?delta(c.active,d.previous.active):null;
  if(change!=null)items.push(['people',`${change>0?'+':''}${change.toLocaleString('es-AR',{maximumFractionDigits:1,minimumFractionDigits:1})}% acceso`,'vs. período anterior',change>=0?'up':'down']);
  const ranked=d.ads.filter(a=>a.ctr!=null).sort((a,b)=>b.ctr-a.ctr);
  if(ranked.length>1)items.push(['award',`Creativo ${String(adIndex(ranked[0].id)).padStart(2,'0')} lidera`,`${percent(ranked[0].ctr,3)} de CTR`]);
  else if(c.views)items.push(['eye',`${integer(c.views)} impresiones`,`${integer(c.clicks)} clics`]);
  if(c.wifi_users!=null)items.splice(1,0,['wifi',`${integer(c.wifi_users)} usuarios WiFi`,c.penetration!=null?`${percent(c.penetration,1)} llega al portal`:'a bordo']);
  else if(c.identified!=null)items.push(['shield',`${percent(c.identified,1)} identificado`,'de las impresiones']);
  return items.map(([ic,title,sub,trend])=>`<div class="hero-stat ${trend||''}"><span class="hero-stat-icon">${icon(ic)}</span><span><strong>${e(title)}</strong><small>${e(sub)}</small></span></div>`).join('');
}
function activeFilters(){
  const chips=[];
  if(state.ad){const ad=state.meta.ads.find(a=>a.id===state.ad);chips.push(`<span class="filter-chip"><span class="chip-label">Anuncio</span>${String(adIndex(state.ad)).padStart(2,'0')} · ${e(ad?.name||'')} · ${e(state.ad.slice(0,8))}<button data-clear-ad aria-label="Quitar filtro de anuncio">${icon('x')}</button></span>`);}
  if(!state.data.period.full_week)chips.push(`<span class="filter-chip muted-chip"><span class="chip-label">Período</span>${e(rangeLabel(state.start,state.end))}</span>`);
  $('#active-filters').hidden=!chips.length;
  $('#active-filters').innerHTML=chips.length?chips.join('')+'<button class="text-button" data-reset-filters>Restablecer todo</button>':'';
}
function render(animate=false){
  if(!state.data)return;
  // The role tabs are re-rendered, also when the onboard data arrives: keep the keyboard position.
  const focusedRole=document.activeElement?.closest?.('.role-tabs [data-role]')?.dataset.role;
  destroyCharts();
  const [title,subtitle,breadcrumb]=titles[state.view];$('#page-title').textContent=title;$('#page-subtitle').textContent=subtitle;$('#breadcrumb-view').textContent=breadcrumb;
  document.querySelectorAll('.nav-item').forEach(button=>{button.classList.toggle('active',button.dataset.view===state.view);if(button.dataset.view===state.view)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});
  $('#view-root').innerHTML=state.view==='objetivos'?objectives():state.view==='anuncios'?advertising():state.view==='calidad'?quality():state.view==='abordo'?onboardView():overview();
  if(state.view==='objetivos'){trendCharts();loadTrend();}
  if(state.view==='resumen'||state.view==='anuncios')trendChart(state.data,state.chart);
  if(state.view==='anuncios'||state.view==='resumen')creativeChart(state.data);
  if(usesOnboard()){onboardCharts();loadOnboard();}
  if(focusedRole)$(`.role-tabs [data-role="${focusedRole}"]`)?.focus({preventScroll:true});
  activeFilters();
  const hero=heroStats();if(hero!==render.hero){render.hero=hero;$('#hero-stats').innerHTML=hero;}
  if(animate)enter($('#view-root'));
  $('#period-context').textContent=state.data.period.full_week?'Semana completa · lunes a domingo':state.data.period.partial?'Incluye un día parcial':`${state.data.period.days} días seleccionados`;
  // A server started before the WiFi update omits these fields: say so instead of showing "No calculable".
  const notes=[...state.data.notes];
  if(!('wifi_users' in state.data.current))notes.unshift('El servidor en ejecución es de una versión anterior y no envía los datos de WiFi a bordo. Detenelo (Ctrl+C) y volvé a iniciarlo con npm start o npm run dev.');
  $('#filter-notes').hidden=!notes.length;$('#filter-notes').innerHTML=notes.map(note=>`<p>${e(note)}</p>`).join('');
}
function updateUrl(){const url=new URL(location.href);url.searchParams.set('start',state.start);url.searchParams.set('end',state.end);if(state.ad)url.searchParams.set('ad',state.ad);else url.searchParams.delete('ad');if(state.role!==DEFAULT_ROLE)url.searchParams.set('rol',state.role);else url.searchParams.delete('rol');url.hash=state.view;history.replaceState(null,'',url);}
function syncFilters(){const value=`${state.start}|${state.end}`;const preset=[...$('#period-select').options].some(o=>o.value===value);$('#period-select').value=preset?value:'custom';$('#custom-dates').hidden=preset;$('#date-start').value=state.start;$('#date-end').value=state.end;$('#ad-select').value=state.ad;}
function toast(message,kind='ok'){const el=$('#toast');el.innerHTML=`<span class="toast-icon ${kind}">${icon(kind==='ok'?'check':'info')}</span><span>${e(message)}</span>`;el.hidden=false;el.classList.remove('leaving');clearTimeout(toast.timer);clearTimeout(toast.hide);toast.timer=setTimeout(()=>{el.classList.add('leaving');toast.hide=setTimeout(()=>{el.hidden=true;el.classList.remove('leaving');},220);},3800);}
function skeleton(){const card='<div class="skeleton-card"><i class="sk sk-line w40"></i><i class="sk sk-line w60 tall"></i><i class="sk sk-line w80"></i><i class="sk sk-line w100"></i></div>';return `<div class="skeleton" aria-hidden="true"><div class="skeleton-kpis">${card.repeat(4)}</div><div class="skeleton-grid"><div class="skeleton-panel"><i class="sk sk-line w30"></i><i class="sk sk-block"></i></div><div class="skeleton-panel"><i class="sk sk-line w60"></i><i class="sk sk-line w100"></i><i class="sk sk-line w80"></i><i class="sk sk-line w100"></i><i class="sk sk-line w60"></i></div></div></div><span class="sr-only">Consultando los datos reales del portal…</span>`;}
async function loadData(){
  state.controller?.abort();const controller=new AbortController();state.controller=controller;const sequence=++state.sequence;
  $('#view-root').setAttribute('aria-busy','true');document.body.classList.add('is-loading');$('#status-message').hidden=true;$('#reload-button').disabled=true;
  $('#export-csv').disabled=true;$('#export-html').disabled=true;
  try{
    const qs=new URLSearchParams({start:state.start,end:state.end});if(state.ad)qs.set('ad',state.ad);
    const response=await fetch(dataUrl('dashboard', qs),{signal:controller.signal});const data=await response.json();if(!response.ok)throw new Error(data.error||'No fue posible consultar los datos.');
    if(sequence!==state.sequence)return;state.data=data;if(state.onboard?.key!==onboardKey())state.onboard=null;render(true);updateUrl();
  }catch(error){if(error.name==='AbortError'||sequence!==state.sequence)return;state.data=null;destroyCharts();$('#view-root').innerHTML=empty('No pudimos cargar esta selección',error.message)+'<button class="button secondary" data-reset-filters>Restablecer filtros</button>';$('#status-message').textContent=error.message;$('#status-message').hidden=false;}
  finally{if(sequence===state.sequence){$('#view-root').setAttribute('aria-busy','false');document.body.classList.remove('is-loading');$('#reload-button').disabled=false;$('#export-csv').disabled=!state.data;$('#export-html').disabled=!state.data;}}
}
function setTheme(theme){state.theme=theme;document.documentElement.dataset.theme=theme;store('busdigital:theme',theme);$('#theme-toggle').innerHTML=icon(theme==='dark'?'sun':'moon');$('#theme-toggle').setAttribute('aria-label',`Cambiar a tema ${theme==='dark'?'claro':'oscuro'}`);if(state.data)render();}
// Circular reveal from the toggle when the browser supports view transitions.
function switchTheme(origin){
  const next=state.theme==='dark'?'light':'dark';
  if(!document.startViewTransition||reducedMotion()){setTheme(next);return;}
  const box=origin?.getBoundingClientRect?.();const x=box?box.left+box.width/2:innerWidth-40,y=box?box.top+box.height/2:32;
  const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  const transition=document.startViewTransition(()=>setTheme(next));
  transition.ready.then(()=>document.documentElement.animate({clipPath:[`circle(0px at ${x}px ${y}px)`,`circle(${radius}px at ${x}px ${y}px)`]},{duration:520,easing:'cubic-bezier(.4,0,.2,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});
}
function go(view){if(!Object.hasOwn(titles,view))return;const changed=state.view!==view;state.view=view;render(changed);updateUrl();window.scrollTo({top:0,behavior:'instant'});}
function showInfo(key){
  const definitions={
    active:{title:'Cuentas con acceso',question:'¿Cuántas cuentas distintas están accediendo al portal?',tool:'Consulta SQL de la API local sobre la tabla derivada logins; vistas Resumen y Objetivos y metas',description:'Cuentas distintas con al menos un inicio de sesión registrado en el portal durante el período.',formula:'COUNT(DISTINCT userId)\nsource = portal',unit:'Cuentas',source:'user_login_histories.loginAt',frequency:'Semanal, con consulta diaria',scope:'Todo el portal. Responde al filtro de fechas.',decision:'Detectar caídas de acceso y revisar acciones de captación o el ingreso al portal.',limit:'No mide todas las sesiones WiFi ni confirma navegación efectiva. Una cuenta no equivale necesariamente a una persona.'},
    retention:{title:'Retención de acceso',question:'¿Qué proporción de las cuentas de la semana anterior vuelve a registrar acceso?',tool:'Consulta SQL de cohortes (intersección de conjuntos) en la API local; vista Objetivos y metas',description:'Proporción de cuentas del período anterior que también registran acceso en el período seleccionado.',formula:'100 × cuentas presentes en ambos períodos\n÷ cuentas del período anterior',unit:'Porcentaje (%)',source:'user_login_histories',frequency:'Semanal, con ambas semanas completas',scope:'Todo el portal. Usa períodos de igual duración.',decision:'Evaluar recurrencia y observar cambios en el comportamiento de acceso.',limit:'En un período personalizado se calcula retorno entre intervalos de la misma duración. No es retención de todas las conexiones WiFi. Si la cohorte anterior es cero, no es calculable.'},
    reach:{title:'Alcance publicitario identificado',question:'¿A cuántas cuentas distintas llegan los anuncios?',tool:'Consulta SQL de la API local sobre la tabla derivada events (view); vista Publicidad',description:'Cuentas distintas con al menos una visualización de un anuncio del portal.',formula:'COUNT(DISTINCT userId)\nactionType = view · platform = portal\nadvertisementId válido',unit:'Cuentas identificadas',source:'indicators.createdAt',frequency:'Semanal, con consulta diaria',scope:'Responde a fechas y anuncio.',decision:'Evaluar si los anuncios llegan a más cuentas y distinguir alcance de repetición de impresiones.',limit:'Excluye userId nulo. Las cuentas alcanzadas por diferentes anuncios o días se superponen; no sumes sus alcances.'},
    ctr:{title:'CTR del portal',question:'¿Qué respuesta registrada generan las impresiones de los anuncios?',tool:'Consulta SQL de clics e impresiones en la API local; vista Publicidad, ranking y tabla por creativo',description:'Relación entre los eventos de clic y las impresiones registradas en el mismo período y anuncio.',formula:'100 × COUNT(actionType = click)\n÷ COUNT(actionType = view)',unit:'Porcentaje (%)',source:'indicators',frequency:'Semanal y desglose por creativo',scope:'Responde a fechas y anuncio. Incluye impresiones anónimas.',decision:'Comparar la respuesta de creativos y revisar contenido, rotación o llamadas a la acción.',limit:'No es conversión a ventas ni atribución causal. Con cero impresiones se informa “no calculable”. La comparación publicitaria comienza después del cambio de registro del 25/09.'},
    wifi_users:{title:'Usuarios WiFi a bordo',question:'¿Cuántos pasajeros distintos usan el WiFi a bordo?',tool:'Consulta SQL de la API local sobre la tabla derivada wifi_sessions; vista Audiencia a bordo',description:'Usuarios distintos con al menos una sesión WiFi iniciada en un coche durante el período.',formula:'COUNT(DISTINCT username)\nradacct · acctstarttime en el período',unit:'Usuarios',source:'radacct (sesiones RADIUS de los routers)',frequency:'Semanal, con consulta diaria',scope:'Toda la flota con router. No responde al filtro de anuncio.',decision:'Dimensionar la audiencia real a bordo y priorizar líneas, horarios y paradas para la pauta.',limit:'Un usuario WiFi no es necesariamente una persona ni una cuenta del portal. Las sesiones se comparan desde el cambio de registro del 24–25/09.'},
    wifi_retention:{title:'Retención WiFi',question:'¿Qué proporción de los pasajeros conectados la semana anterior vuelve a conectarse?',tool:'Consulta SQL de cohortes sobre wifi_sessions en la API local; vista Audiencia a bordo',description:'Proporción de usuarios WiFi del período anterior que vuelven a conectarse en el período seleccionado.',formula:'100 × usuarios en ambos períodos\n÷ usuarios del período anterior',unit:'Porcentaje (%)',source:'radacct',frequency:'Semanal, con ambas semanas completas',scope:'Toda la flota. Usa períodos de igual duración.',decision:'Medir si el servicio genera hábito; separar crecimiento por nuevos usuarios de crecimiento por recurrencia.',limit:'Refleja hábito de viaje y de conexión a la vez: una caída puede deberse a cambios de recorrido o de flota, no solo al servicio.'},
    penetration:{title:'Penetración del portal',question:'¿Cuánto de la audiencia a bordo se convierte en audiencia del portal?',tool:'Cociente de KPI 1 y KPI 5 calculado por la API local; vistas Objetivos y metas y Audiencia a bordo',description:'Cuentas con acceso al portal por cada 100 usuarios WiFi del mismo período.',formula:'100 × cuentas con acceso al portal\n÷ usuarios WiFi a bordo',unit:'Porcentaje (%)',source:'user_login_histories y radacct',frequency:'Semanal',scope:'Todo el portal y toda la flota. No responde al filtro de anuncio.',decision:'Evaluar cuánto de la audiencia a bordo se convierte en audiencia del portal, donde están los anuncios.',limit:'Compara totales de dos sistemas de identidad distintos; no es una tasa de conversión persona a persona.'},
    impressions:{title:'Impresiones del portal',description:'Cantidad de eventos view de anuncios del portal. Una misma cuenta puede generar muchas impresiones.',formula:'COUNT(actionType = view)\nplatform = portal · anuncio válido',unit:'Impresiones',source:'indicators',frequency:'Diaria',scope:'Fechas y anuncio.',decision:'Entender el volumen de exposición que sirve como denominador del CTR.',limit:'Una impresión es una aparición de un anuncio. No representa una persona distinta ni confirma una venta.'},
    sources:{title:'Acerca de los datos',description:'Todos los resultados se calculan sobre el dump real de BusDigital del 27 de octubre de 2026. La maqueta se utiliza como referencia visual y contexto de instrumentación.',formula:state.meta.source,unit:'Córdoba · UTC−3',source:'Dump PostgreSQL original',frequency:'Corte histórico: 27/10/2026, 15:36',scope:'Solo se envían agregados al navegador.',decision:'Consultar el período, la población y los límites de cada indicador antes de tomar una decisión.',limit:'La maqueta tiene otra extracción, hasta el 11/11. Sus totales no se mezclan con este dump. Las metas son propuestas y las cuentas de prueba aún necesitan una lista de exclusión acordada.'},
  };
  definitions.alerts={title:'Reglas de las alertas',question:'¿Qué conviene mirar primero en esta selección?',description:'Las alertas se calculan con reglas fijas sobre los datos del período elegido. No son predicciones ni recomendaciones automáticas: señalan dónde mirar.',formula:`Atención: KPI por debajo del ${ATTENTION}% de su meta, o caída comparable mayor al 5% (volumen) o a 1 pp (tasas).\nOportunidad: penetración estable (±0,5 pp) con más de 5% de crecimiento WiFi; retención WiFi 30 pp o más sobre la del portal; mejor creativo con un CTR 3 veces o más el del peor.\nLogro: KPI en su meta o por encima.\nDato: más del 25% de impresiones sin cuenta; metas sin evaluar.`,unit:'Alertas',source:'La misma API que calcula los KPI',frequency:'Con cada cambio de filtros',scope:'Período y anuncio seleccionados',decision:'Ordenar la revisión: primero lo que se aleja de la meta, después las oportunidades.',limit:'Una alerta no explica la causa. Las comparaciones requieren un período anterior comparable.'};
  const d=definitions[key];if(!d)return;
  $('#info-content').innerHTML=`<h2 id="info-title">${e(d.title)}</h2>${d.question?`<p class="definition-question">${e(d.question)}</p>`:''}<p>${e(d.description)}</p><div class="formula">${e(d.formula).replaceAll('\n','<br>')}</div><dl class="definition-grid"><div><dt>Unidad</dt><dd>${e(d.unit)}</dd></div><div><dt>Fuente</dt><dd>${e(d.source)}</dd></div><div><dt>Frecuencia</dt><dd>${e(d.frequency)}</dd></div>${d.tool?`<div class="definition-wide"><dt>Herramienta</dt><dd>${e(d.tool)}</dd></div>`:''}<div><dt>Alcance del filtro</dt><dd>${e(d.scope)}</dd></div></dl><div class="definition-note"><h3>Decisión que informa</h3><p>${e(d.decision)}</p></div><div class="definition-note"><h3>Límite de interpretación</h3><p>${e(d.limit)}</p></div>`;
  $('#info-dialog').showModal();
}
function fillGoals(){for(const key of Object.keys(DEFAULT_GOALS))$('#goals-form').elements[key].value=state.goals[key];}
function editGoals(){fillGoals();$('#goals-dialog').showModal();}
function download(blob,name){const url=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=url;anchor.download=name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),5000);}
function exportCsv(){if(!state.data)return;const qs=new URLSearchParams({start:state.start,end:state.end});if(state.ad)qs.set('ad',state.ad);const anchor=document.createElement('a');anchor.href=dataUrl('export.csv', qs);anchor.download=`busdigital-${state.start}-${state.end}.csv`;anchor.click();toast('Exportación CSV preparada con la selección actual.');}
async function exportReport(){
  if(!state.data)return;const button=$('#export-html');button.disabled=true;
  try{
    const response=await fetch('./vendor/chart.umd.js');if(!response.ok)throw new Error('No se pudo incluir la biblioteca de gráficos.');
    const chartCode=(await response.text()).replaceAll('</script','<\\/script');
    const payload=JSON.stringify(state.data).replaceAll('<','\\u003c');
    const metricHtml=['active','retention','reach','ctr',...WIFI].filter(key=>state.data.current[key]!=null).map(key=>`<article class="${key}"><small>${metricNames[key]}</small><strong>${metricValue(key,state.data.current[key])}</strong><span>Meta propuesta: ${metricValue(key,state.goals[key])}</span></article>`).join('');
    const adHtml=state.data.ads.map(a=>`<tr><td>${e(a.name)} · ${e(a.id.slice(0,8))}</td><td>${integer(a.views)}</td><td>${integer(a.clicks)}</td><td>${integer(a.reach)}</td><td>${percent(a.ctr,3)}</td></tr>`).join('');
    const html=`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BusDigital · Informe ${e(state.start)}</title><style>:root{--ink:#172a3a;--muted:#5e6e7e;--line:#e3e9ef}*{box-sizing:border-box}body{font:16px/1.6 system-ui,sans-serif;color:var(--ink);background:#f3f5fb;margin:0;padding:32px}main{max-width:1100px;margin:auto}.hero{border-radius:18px;padding:28px 30px;color:#fff;background:linear-gradient(120deg,#1d4ed8,#4338ca 45%,#7c3aed 85%,#a21caf 125%);box-shadow:0 24px 44px -24px rgba(67,56,202,.6)}.hero small{color:rgba(255,255,255,.75);letter-spacing:.12em;font-size:11px;font-weight:650}.hero h1{line-height:1.15;margin:8px 0;font-size:32px;letter-spacing:-.03em}.hero p{margin:0;color:rgba(255,255,255,.85)}h2{letter-spacing:-.02em;margin:32px 0 12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin:22px 0}article{--a:#2563eb;--s:#e8efff;background:linear-gradient(180deg,var(--s),#fff 65%);border:1px solid var(--line);border-bottom:4px solid var(--a);border-radius:12px;padding:20px}article.retention{--a:#7c3aed;--s:#f1eaff}article.reach{--a:#0d9f94;--s:#e0f6f3}article.ctr{--a:#f97316;--s:#fff0e4}article.wifi_users{--a:#0284c7;--s:#e0f2fe}article.wifi_retention{--a:#db2777;--s:#fce7f3}article.penetration{--a:#4f46e5;--s:#e0e7ff}article small{color:var(--muted);font-weight:550}article strong{display:block;font-size:32px;margin:8px 0;letter-spacing:-.03em}article span{display:block;font-size:12px;color:var(--muted)}.chart{height:320px;background:#fff;padding:20px;border:1px solid var(--line);border-radius:12px}table{width:100%;border-collapse:collapse;background:#fff;font-size:14px}.table{overflow:auto;border:1px solid var(--line);border-radius:12px}td,th{padding:14px;text-align:left;border-bottom:1px solid var(--line)}th{background:#f8fafc;color:var(--muted);font-size:12px}tr:last-child td{border-bottom:0}td:last-child{color:#c2410c;font-weight:600}button{padding:8px 16px;margin:0 4px 14px 0;background:#fff;color:var(--ink);border:1px solid #cdd6e0;border-radius:8px;cursor:pointer;font:inherit;font-size:13px}button[aria-pressed=true]{background:linear-gradient(135deg,#2563eb,#7c3aed);color:#fff;border-color:transparent}footer{font-size:13px;color:var(--muted);margin-top:28px;border-top:1px solid var(--line);padding-top:16px}@media(max-width:600px){body{padding:16px 12px}.hero{padding:22px 18px}.hero h1{font-size:25px}.chart{height:280px}}@media print{button{display:none}body{background:#fff;padding:0}.hero{background:none;color:var(--ink);box-shadow:none;padding:0}.hero small,.hero p{color:var(--muted)}.grid,table{break-inside:avoid}}</style></head><body><main><header class="hero"><small>BUSDIGITAL · INFORME DEL PORTAL · DATOS REALES</small><h1>Audiencia y respuesta publicitaria</h1><p>${e(rangeLabel(state.start,state.end))} · Córdoba (UTC−3)<br>Anuncio: ${state.ad?e(state.ad.slice(0,8)):'todos'}. Acceso y retención: todo el portal.</p></header><div class="grid">${metricHtml}</div><h2>Alertas del período</h2><ul>${currentAlerts().map(a=>`<li><b>${e(a.title)}.</b> ${e(a.text)}</li>`).join('')||'<li>Sin alertas.</li>'}</ul><h2>Embudo a bordo</h2><div class="table"><table><tbody>${funnelStages(state.data.current,!!state.ad).map(s=>`<tr><td>${e(s.label)}</td><td>${integer(s.value)} ${s.unit}</td><td>${s.rate==null?'':`${percent(s.rate,s.digits||1)} ${e(s.note)}`}</td></tr>`).join('')}</tbody></table></div><h2>Evolución diaria</h2><button data-mode="audience" aria-pressed="true">Audiencia</button><button data-mode="ctr" aria-pressed="false">CTR</button><button onclick="window.print()">Imprimir</button><div class="chart"><canvas id="report-chart" role="img" aria-label="Evolución diaria del período seleccionado"></canvas></div><h2>Rendimiento por creativo</h2><div class="table"><table><thead><tr><th>Anuncio</th><th>Impresiones</th><th>Clics</th><th>Alcance identificado</th><th>CTR</th></tr></thead><tbody>${adHtml}</tbody></table></div><h2>Plan de acción propuesto</h2><div class="table"><table><thead><tr><th>Iniciativa</th><th>KPI</th><th>Responsable</th><th>Fecha</th><th>Estado</th></tr></thead><tbody>${state.plan.map(i=>`<tr><td>${e(i.title)}</td><td>${e(planKpiName(i.kpi))}</td><td>${e(i.owner)}</td><td>${e(shortDate(i.due,true))}</td><td>${e(i.status)}</td></tr>`).join('')}</tbody></table></div><footer>Fuente: ${e(state.meta.source)}. Corte: 27/10/2026, 15:36 de Córdoba. ${e(state.data.notes.join(' '))}<p>Alcance: cuentas con userId. No sumar los alcances por anuncio o por día. Metas propuestas al 27/12/2026 (8 semanas desde el 02/11): validar factibilidad y exclusiones de prueba. Retención: cuentas que acceden en ambos períodos / cuentas del período anterior. Un denominador cero se informa sin tasa.</p><p>Archivo autónomo: los datos y la biblioteca de gráficos están incluidos; no necesita conexión ni servidor.</p></footer></main><script>${chartCode}</script><script>const data=${payload};let chart;function render(mode){if(chart)chart.destroy();const rate=mode==='ctr';chart=new Chart(document.getElementById('report-chart'),{type:'line',data:{labels:data.daily.map(r=>r.day.slice(8)+'/'+r.day.slice(5,7)),datasets:rate?[{label:'CTR (%)',data:data.daily.map(r=>r.ctr),borderColor:'#f97316',backgroundColor:'rgba(249,115,22,.12)',fill:true,borderWidth:2.25,tension:.35}]:[{label:'Cuentas con acceso',data:data.daily.map(r=>r.active),borderColor:'#2563eb',backgroundColor:'rgba(37,99,235,.12)',fill:true,borderWidth:2.25,tension:.35},{label:'Alcance identificado',data:data.daily.map(r=>r.reach),borderColor:'#0d9f94',borderWidth:2,borderDash:[5,4],tension:.35}]},options:{responsive:true,maintainAspectRatio:false,animation:false,scales:{x:{title:{display:true,text:'Fecha · Córdoba (UTC−3)'}},y:{beginAtZero:true,title:{display:true,text:rate?'Clics / impresiones (%)':'Cuentas únicas por día'}}}}});document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));}document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>render(b.dataset.mode)));render('audience');</script></body></html>`;
    download(new Blob([html],{type:'text/html;charset=utf-8'}),`busdigital-informe-${state.start}-${state.end}.html`);toast('Informe guardado. Funciona sin conexión.');
  }catch(error){toast(error.message,'error');}finally{button.disabled=false;}
}

document.addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.dataset.view)go(button.dataset.view);
  if(button.dataset.role)setRole(button.dataset.role);
  if(button.hasAttribute('data-add-initiative'))editInitiative();
  if(button.dataset.editInitiative)editInitiative(button.dataset.editInitiative);
  if(button.hasAttribute('data-close-plan'))$('#plan-dialog').close();
  if(button.dataset.removeInitiative){const item=state.plan.find(i=>i.id===button.dataset.removeInitiative);if(item&&confirm(`¿Quitar la iniciativa «${item.title}»?`))savePlan(state.plan.filter(i=>i!==item),'Iniciativa quitada.');}
  if(button.hasAttribute('data-reset-plan')&&confirm('¿Restablecer el plan propuesto? Se pierden los cambios guardados en este navegador.'))savePlan(DEFAULT_PLAN.map(item=>({...item})),'Plan restablecido.');
  if(button.dataset.info)showInfo(button.dataset.info);
  if(button.hasAttribute('data-close-dialog'))$('#info-dialog').close();
  if(button.hasAttribute('data-close-goals'))$('#goals-dialog').close();
  if(button.hasAttribute('data-edit-goals'))editGoals();
  if(button.dataset.chart){state.chart=button.dataset.chart;render();}
  if(button.dataset.sort){const key=button.dataset.sort;state.sort={key,direction:state.sort.key===key&&state.sort.direction==='desc'?'asc':'desc'};render();}
  if(button.dataset.ad){state.ad=button.dataset.ad;syncFilters();loadData();}
  if(button.hasAttribute('data-clear-ad')){state.ad='';syncFilters();loadData();}
  if(button.hasAttribute('data-open-palette'))openPalette();
  if(button.hasAttribute('data-reset-filters')){if(!state.meta){location.reload();return;}state.start='2026-10-19';state.end='2026-10-25';state.ad='';syncFilters();loadData();}
});
for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',event=>{if(event.target===dialog){const box=dialog.getBoundingClientRect();if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();}});
$('#period-select').addEventListener('change',()=>{const value=$('#period-select').value;$('#custom-dates').hidden=value!=='custom';if(value!=='custom'){[state.start,state.end]=value.split('|');syncFilters();loadData();}});
$('#apply-dates').addEventListener('click',()=>{if(!$('#date-start').reportValidity()||!$('#date-end').reportValidity())return;state.start=$('#date-start').value;state.end=$('#date-end').value;loadData();});
$('#ad-select').addEventListener('change',()=>{state.ad=$('#ad-select').value;loadData();});
$('#theme-toggle').addEventListener('click',event=>switchTheme(event.currentTarget));
$('#reload-button').addEventListener('click',()=>loadData());
$('#export-csv').addEventListener('click',exportCsv);$('#export-html').addEventListener('click',exportReport);
$('#goals-form').addEventListener('submit',event=>{event.preventDefault();const values=Object.fromEntries(Object.keys(DEFAULT_GOALS).map(key=>[key,Number(event.target.elements[key].value)]));if(!validGoals(values)){toast('Revisá los valores de las metas.','error');return;}state.goals=values;store('busdigital:goals:v1',values);$('#goals-dialog').close();render();toast('Metas actualizadas en este navegador.');});
$('#reset-goals').addEventListener('click',()=>{for(const key of Object.keys(DEFAULT_GOALS))$('#goals-form').elements[key].value=DEFAULT_GOALS[key];});
document.addEventListener('change',event=>{const id=event.target.dataset?.status;if(!id)return;savePlan(state.plan.map(i=>i.id===id?{...i,status:event.target.value}:i),'Estado actualizado.');$(`[data-status="${CSS.escape(id)}"]`)?.focus();});
$('#plan-form').addEventListener('submit',event=>{event.preventDefault();const f=event.target.elements;const id=f.id.value||`i${Date.now().toString(36)}`;
  const item={id,title:f.title.value.trim(),kpi:f.kpi.value,owner:f.owner.value.trim(),due:f.due.value,status:f.status.value};
  const plan=f.id.value?state.plan.map(i=>i.id===id?item:i):[...state.plan,item];
  if(!validPlan(plan)){toast('Revisá los datos de la iniciativa.','error');return;}
  $('#plan-dialog').close();savePlan(plan,f.id.value?'Iniciativa actualizada.':'Iniciativa agregada.');});
window.addEventListener('hashchange',()=>{const view=location.hash.slice(1);if(Object.hasOwn(titles,view))go(view);});

/* Command palette: one keyboard entry point for views, periods, ads and actions. */
const normalize=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const palette={items:[],filtered:[],index:0};
function paletteCommands(){
  const views=Object.entries(titles).map(([key,[,subtitle,name]],i)=>({group:'Ir a',label:name,hint:subtitle,icon:{resumen:'overview',objetivos:'target',anuncios:'ads',abordo:'bus',calidad:'shield'}[key],key:String(i+1),active:state.view===key,run:()=>go(key)}));
  const roles=Object.entries(ROLES).map(([key,r])=>({group:'Ver como',label:r.name,hint:r.question,icon:r.icon,active:state.view==='resumen'&&state.role===key,run:()=>{if(state.data)setRole(key);}}));
  const periods=[...$('#period-select').options].filter(o=>o.value!=='custom').map(o=>({group:'Período',label:o.textContent,icon:'calendar',active:o.value===`${state.start}|${state.end}`,run:()=>{[state.start,state.end]=o.value.split('|');syncFilters();loadData();}}));
  if(!isPages)periods.push({group:'Período',label:'Intervalo personalizado…',icon:'calendar',run:()=>{$('#period-select').value='custom';$('#custom-dates').hidden=false;$('#date-start').focus();}});
  const ads=[{group:'Anuncio',label:'Todos los anuncios',icon:'ads',active:!state.ad,run:()=>{state.ad='';syncFilters();loadData();}},...(state.meta?.ads||[]).map(ad=>({group:'Anuncio',label:`${String(adIndex(ad.id)).padStart(2,'0')} · ${ad.name}`,hint:`ID ${ad.id.slice(0,8)}`,icon:'ads',active:state.ad===ad.id,run:()=>{state.ad=ad.id;syncFilters();loadData();}}))];
  const actions=[
    {group:'Acciones',label:state.theme==='dark'?'Cambiar a tema claro':'Cambiar a tema oscuro',icon:state.theme==='dark'?'sun':'moon',key:'T',run:()=>switchTheme($('#theme-toggle'))},
    {group:'Acciones',label:'Editar metas',icon:'edit',run:editGoals},
    {group:'Acciones',label:'Agregar iniciativa al plan',icon:'edit',run:()=>{go('objetivos');editInitiative();}},
    {group:'Ir a',label:'Plan de acción',hint:'Iniciativas, responsables y estado',icon:'target',run:()=>{go('objetivos');requestAnimationFrame(()=>$('#plan')?.scrollIntoView({behavior:'smooth'}));}},
    {group:'Ir a',label:'Evolución semanal',hint:'Los 7 KPI en las semanas comparables',icon:'calendar',run:()=>go('objetivos')},
    {group:'Acciones',label:'Exportar CSV',icon:'download',run:exportCsv},
    {group:'Acciones',label:'Guardar informe HTML',icon:'report',run:exportReport},
    {group:'Acciones',label:'Actualizar datos',icon:'refresh',key:'R',run:()=>loadData()},
    ...Object.keys(metricNames).map(key=>({group:'Definiciones',label:`Cómo se calcula: ${metricNames[key]}`,icon:metricIcons[key],run:()=>showInfo(key)})),
  ];
  return [...views,...roles,...periods,...ads,...actions];
}
function renderPalette(){
  const list=$('#palette-list');let group='';
  if(!palette.filtered.length){list.innerHTML=`<li class="palette-empty">Sin resultados para “${e($('#palette-input').value)}”</li>`;$('#palette-input').removeAttribute('aria-activedescendant');return;}
  list.innerHTML=palette.filtered.map((item,i)=>{const heading=item.group!==group?`<li class="palette-group" role="presentation">${e(item.group)}</li>`:'';group=item.group;return `${heading}<li role="option" id="cmd-${i}" class="palette-item ${i===palette.index?'selected':''}" aria-selected="${i===palette.index}" data-cmd="${i}"><span class="palette-icon">${icon(item.icon)}</span><span class="palette-text"><strong>${e(item.label)}</strong>${item.hint?`<small>${e(item.hint)}</small>`:''}</span>${item.active?'<span class="palette-active">Actual</span>':''}${item.key?`<kbd>${item.key}</kbd>`:''}</li>`;}).join('');
  $('#palette-input').setAttribute('aria-activedescendant',`cmd-${palette.index}`);
  $(`#cmd-${palette.index}`)?.scrollIntoView({block:'nearest'});
}
function filterPalette(){const q=normalize($('#palette-input').value.trim());palette.filtered=palette.items.filter(item=>!q||q.split(/\s+/).every(term=>normalize(`${item.group} ${item.label} ${item.hint||''}`).includes(term)));palette.index=0;renderPalette();}
function openPalette(){if($('#palette').open)return;palette.items=paletteCommands();$('#palette-input').value='';filterPalette();$('#palette').showModal();$('#palette-input').focus();}
function runCommand(i){const item=palette.filtered[i];if(!item)return;$('#palette').close();item.run();}
$('#palette-input').addEventListener('input',filterPalette);
$('#palette-input').addEventListener('keydown',event=>{
  const n=palette.filtered.length;
  if(event.key==='ArrowDown'){event.preventDefault();if(n){palette.index=(palette.index+1)%n;renderPalette();}}
  else if(event.key==='ArrowUp'){event.preventDefault();if(n){palette.index=(palette.index-1+n)%n;renderPalette();}}
  else if(event.key==='Enter'){event.preventDefault();runCommand(palette.index);}
});
$('#palette-list').addEventListener('click',event=>{const item=event.target.closest('[data-cmd]');if(item)runCommand(Number(item.dataset.cmd));});
$('#palette-list').addEventListener('mousemove',event=>{const item=event.target.closest('[data-cmd]');if(item&&Number(item.dataset.cmd)!==palette.index){palette.index=Number(item.dataset.cmd);$('#palette-list .selected')?.classList.remove('selected');item.classList.add('selected');}});
document.addEventListener('keydown',event=>{
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();$('#palette').open?$('#palette').close():openPalette();return;}
  const typing=event.target.closest?.('input,select,textarea,[contenteditable]');
  if(typing||event.ctrlKey||event.metaKey||event.altKey||document.querySelector('dialog[open]'))return;
  const views=Object.keys(titles);
  if(/^[1-5]$/.test(event.key)){go(views[Number(event.key)-1]);}
  else if(event.key.toLowerCase()==='t'){switchTheme($('#theme-toggle'));}
  else if(event.key.toLowerCase()==='r'&&state.meta){loadData();}
  else if(event.key==='/'||event.key==='?'){event.preventDefault();openPalette();}
});
// The top bar gains depth only after the page scrolls under it.
const onScroll=()=>document.body.classList.toggle('scrolled',scrollY>8);addEventListener('scroll',onScroll,{passive:true});onScroll();
hydrateIcons();setTheme(state.theme);$('#view-root').innerHTML=skeleton();
try{
  const response=await fetch(dataUrl('meta'));if(!response.ok)throw new Error('No se pudo consultar la información del dump.');state.meta=await response.json();
  for(const ad of state.meta.ads){const option=document.createElement('option');option.value=ad.id;option.textContent=`${String(adIndex(ad.id)).padStart(2,'0')} · ${ad.name} · ${ad.id.slice(0,8)}`;$('#ad-select').append(option);}
  if (isPages) {
    $('.local-badge').lastChild.textContent = 'Versión pública';
    $('#period-select option[value=custom]').remove();
    const preset = [...$('#period-select').options].some(option => option.value === onboardKey());
    if (!preset) {
      state.start = state.meta.default_start;
      state.end = state.meta.default_end;
    }
    if (!state.meta.ads.some(ad => ad.id === state.ad)) state.ad = '';
  }
  syncFilters();await loadData();
  // Warm the weekly series in the background: the server answers in parallel.
  setTimeout(loadTrend,1500);
}catch(error){$('#view-root').setAttribute('aria-busy','false');$('#view-root').innerHTML=empty(isPages ? 'Los datos publicados no están disponibles' : 'La base local no está disponible',error.message)+'<button class="button secondary" data-reset-filters>Reintentar</button>';}

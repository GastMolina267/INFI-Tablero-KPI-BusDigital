import { integer, percent, shortDate } from './format.js';
const instances = new Map();
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function destroyCharts() { for (const chart of instances.values()) chart.destroy(); instances.clear(); }
function palette() {
  const style = getComputedStyle(document.documentElement);
  return Object.fromEntries(['ink','secondary','muted','blue','blue-fill','grid','chart-alt','paper','line','line-strong','c-active','c-retention','c-reach','c-ctr','c-wifi','c-wret','c-pen','amber-bar','red'].map(key => [key,style.getPropertyValue(`--${key}`).trim()]));
}
function alpha(hex, a) {
  const value = hex.replace('#','');
  if (value.length !== 6) return hex;
  const [r,g,b] = [0,2,4].map(i => parseInt(value.slice(i,i+2),16));
  return `rgba(${r},${g},${b},${a})`;
}
// Vertical fade under a line or inside a bar, recalculated when the chart area changes.
function gradient(color, top = .28, bottom = 0) {
  return context => {
    const { ctx, chartArea } = context.chart;
    if (!chartArea) return alpha(color, top / 2);
    const fill = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
    fill.addColorStop(0, alpha(color, top));
    fill.addColorStop(1, alpha(color, bottom));
    return fill;
  };
}
// A thin guide line that follows the hovered day.
const crosshair = {
  id: 'crosshair',
  afterDatasetsDraw(chart) {
    const active = chart.tooltip?.getActiveElements?.();
    if (!active?.length || chart.config.type !== 'line') return;
    const { ctx, chartArea } = chart;
    const x = active[0].element.x;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, chartArea.top);
    ctx.lineTo(x, chartArea.bottom);
    ctx.lineWidth = 1;
    ctx.strokeStyle = palette()['line-strong'];
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.restore();
  },
};
function options(unit, rate = false) {
  const c = palette();
  return {
    responsive: true, maintainAspectRatio: false,
    animation: reducedMotion() ? false : { duration: 700, easing: 'easeOutQuart' },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor:c.ink, titleColor:c.paper, bodyColor:c.paper, borderWidth:0, padding:12, cornerRadius:8, caretSize:6,
        boxPadding:6, usePointStyle:true,
        titleFont:{family:'Inter',size:12,weight:600},bodyFont:{family:'Inter',size:12},
        callbacks:{label:context => ` ${context.dataset.label}: ${rate ? percent(context.parsed.y,3) : integer(context.parsed.y)}`},
      },
    },
    scales: {
      x: { grid:{display:false},border:{display:false},ticks:{color:c.muted,font:{family:'Inter',size:11},maxRotation:0,maxTicksLimit:8,padding:10},title:{display:true,text:'Fecha · Córdoba (UTC−3)',color:c.muted,font:{family:'Inter',size:10},padding:8} },
      y: { beginAtZero:true,border:{display:false},grid:{color:c.grid,drawTicks:false},ticks:{color:c.muted,font:{family:'Inter',size:11},maxTicksLimit:5,padding:10,precision:rate ? undefined : 0,callback:value => rate ? percent(value,2) : integer(value)},title:{display:true,text:unit,color:c.muted,font:{family:'Inter',size:10},padding:8} },
    },
  };
}
function create(id, config) {
  const element = document.getElementById(id);
  if (!element) return;
  instances.get(id)?.destroy();
  if (!globalThis.Chart) throw new Error('No se pudo cargar la biblioteca de gráficos. Ejecutá npm install.');
  const chart = new globalThis.Chart(element,{...config,plugins:[crosshair]});
  instances.set(id,chart);
}
export function trendChart(data, mode = 'audience', id = 'trend-chart') {
  const c = palette();
  const audience = mode === 'audience';
  const rate = mode === 'ctr';
  const rows = data.daily;
  let sets;
  if (audience) {
    sets = [
      {label:'Cuentas con acceso',data:rows.map(r=>r.active),borderColor:c['c-active'],backgroundColor:gradient(c['c-active'],.32),fill:true},
      {label:'Alcance identificado',data:rows.map(r=>r.reach),borderColor:c['c-reach'],borderDash:[5,4],fill:false},
    ];
  } else if (rate) {
    sets = [{label:'CTR del portal',data:rows.map(r=>r.ctr),borderColor:c['c-ctr'],backgroundColor:gradient(c['c-ctr'],.26),fill:true}];
  } else {
    sets = [{label:'Impresiones',data:rows.map(r=>r.views),borderColor:c['c-reach'],backgroundColor:gradient(c['c-reach'],.95,.35),hoverBackgroundColor:c['c-reach'],fill:false}];
  }
  const line = rate || audience;
  create(id,{type:line?'line':'bar',data:{labels:rows.map(r=>shortDate(r.day)),datasets:sets.map(ds=>({...ds,borderWidth:line?2.25:0,pointRadius:rows.length<=10?3:0,pointHoverRadius:6,pointBackgroundColor:c.paper,pointBorderColor:ds.borderColor,pointBorderWidth:2,pointHoverBackgroundColor:ds.borderColor,pointHoverBorderColor:c.paper,tension:.35,cubicInterpolationMode:'monotone',borderRadius:6,borderSkipped:false,maxBarThickness:32,spanGaps:false}))},options:options(audience?'Cuentas únicas por día':rate?'Clics / impresiones (%)':'Impresiones registradas',rate)});
}
export function creativeChart(data) {
  const c=palette();
  const rows=[...data.ads].filter(a=>a.ctr!=null).sort((a,b)=>b.ctr-a.ctr);
  if (!rows.length) return;
  const opts=options('CTR observado (%)',true);
  opts.indexAxis='y';
  opts.interaction={mode:'nearest',axis:'y',intersect:false};
  opts.scales={
    x:{beginAtZero:true,border:{display:false},grid:{color:c.grid,drawTicks:false},title:{display:true,text:'Clics / impresiones (%)',color:c.muted,font:{family:'Inter',size:10}},ticks:{color:c.muted,font:{family:'Inter',size:11},callback:value=>percent(value,2)}},
    y:{border:{display:false},grid:{display:false},title:{display:true,text:'Anuncio (ID)',color:c.muted,font:{family:'Inter',size:10}},ticks:{color:c.secondary,font:{family:'Inter',size:11}}},
  };
  opts.plugins.tooltip.callbacks={label:context=>` CTR: ${percent(context.parsed.x,3)}`};
  create('creative-chart',{type:'bar',data:{labels:rows.map(a=>a.id.slice(0,8)),datasets:[{label:'CTR por creativo',data:rows.map(a=>a.ctr),backgroundColor:rows.map((_,i)=>i===0?c['c-ctr']:alpha(c['c-ctr'],.4)),hoverBackgroundColor:c['c-ctr'],borderRadius:6,borderSkipped:false,maxBarThickness:24}]},options:opts});
}

// On-board WiFi: distinct riders per day (line) over sessions per day (bars, second axis).
export function onboardDailyChart(data) {
  const c = palette();
  const rows = data.daily;
  const opts = options('Usuarios WiFi distintos por día');
  opts.scales.y2 = { position: 'right', beginAtZero: true, border: { display: false }, grid: { display: false },
    ticks: { color: c.muted, font: { family: 'Inter', size: 11 }, maxTicksLimit: 5, callback: value => integer(value) },
    title: { display: true, text: 'Sesiones', color: c.muted, font: { family: 'Inter', size: 10 } } };
  create('onboard-chart', { type: 'bar', data: { labels: rows.map(r => shortDate(r.day)), datasets: [
    { type: 'line', label: 'Usuarios WiFi', data: rows.map(r => r.wifi_users), borderColor: c['c-wifi'], backgroundColor: gradient(c['c-wifi'], .28), fill: true,
      borderWidth: 2.25, tension: .35, cubicInterpolationMode: 'monotone', pointRadius: rows.length <= 10 ? 3 : 0, pointHoverRadius: 6,
      pointBackgroundColor: c.paper, pointBorderColor: c['c-wifi'], pointBorderWidth: 2, order: 1 },
    { type: 'bar', label: 'Sesiones', data: rows.map(r => r.wifi_sessions), yAxisID: 'y2', backgroundColor: alpha(c['c-pen'], .22),
      hoverBackgroundColor: alpha(c['c-pen'], .45), borderRadius: 6, borderSkipped: false, maxBarThickness: 28, order: 2 },
  ] }, options: opts });
}
// Weekly tracking: one KPI over the comparable weeks, with its goal as a dashed reference line.
export function weeklyChart(id, labels, values, goal, { tone = 'c-active', rate = false, digits = 2 } = {}) {
  const c = palette();
  const format = value => rate ? percent(value, digits) : integer(value);
  const opts = options('', rate);
  opts.plugins.legend = { display: false };
  opts.plugins.tooltip.callbacks = { label: context => ` ${context.dataset.label}: ${context.parsed.y == null ? 'no comparable' : format(context.parsed.y)}` };
  opts.scales.x.title.display = false;
  opts.scales.y.title.display = false;
  opts.scales.y.beginAtZero = false;
  opts.scales.y.ticks.maxTicksLimit = 3;
  opts.scales.y.ticks.callback = value => rate ? percent(value, digits === 3 ? 2 : 0) : integer(value);
  const known = values.filter(v => v != null);
  const low = Math.min(goal, ...known), high = Math.max(goal, ...known), pad = (high - low || high || 1) * .25;
  opts.scales.y.suggestedMin = Math.max(0, low - pad); opts.scales.y.suggestedMax = high + pad;
  create(id, { type: 'line', data: { labels, datasets: [
    { label: 'Semana', data: values, borderColor: c[tone], backgroundColor: gradient(c[tone], .22), fill: true, borderWidth: 2.25, tension: .3, spanGaps: false,
      pointRadius: 3.5, pointHoverRadius: 6, pointBackgroundColor: c.paper, pointBorderColor: c[tone], pointBorderWidth: 2 },
    { label: 'Meta', data: labels.map(() => goal), borderColor: c.muted, borderDash: [5, 4], borderWidth: 1.5, pointRadius: 0, pointHoverRadius: 0, fill: false },
  ] }, options: opts });
}
// Generic bar chart for rankings and distributions. `tone` picks a palette variable.
export function barChart(id, labels, values, { tone = 'c-wifi', horizontal = false, unit = '', format = integer, highlight = 0 } = {}) {
  const c = palette();
  const opts = options(unit);
  opts.interaction = { mode: 'nearest', axis: horizontal ? 'y' : 'x', intersect: false };
  opts.plugins.tooltip.callbacks = { label: context => ` ${format(horizontal ? context.parsed.x : context.parsed.y)}` };
  const value = { beginAtZero: true, border: { display: false }, grid: { color: c.grid, drawTicks: false },
    ticks: { color: c.muted, font: { family: 'Inter', size: 11 }, maxTicksLimit: 5, callback: v => format(v) },
    title: { display: !!unit, text: unit, color: c.muted, font: { family: 'Inter', size: 10 } } };
  const category = { border: { display: false }, grid: { display: false }, ticks: { color: c.secondary, font: { family: 'Inter', size: 11 }, autoSkip: false } };
  opts.indexAxis = horizontal ? 'y' : 'x';
  opts.scales = horizontal ? { x: value, y: category } : { x: category, y: value };
  const color = c[tone] || c.blue;
  create(id, { type: 'bar', data: { labels, datasets: [{ label: unit, data: values,
    backgroundColor: values.map((_, i) => i < highlight ? color : alpha(color, highlight ? .4 : .8)), hoverBackgroundColor: color,
    borderRadius: 6, borderSkipped: false, maxBarThickness: horizontal ? 18 : 34 }] }, options: opts });
}

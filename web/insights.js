// Funnel, alerts, weekly tracking and action plan. Pure functions: every figure comes from the API data passed in.
import { delta, percent, integer } from './format.js';
import { KPI_KEYS } from './roles.js';

const RATES = new Set(['ctr', 'retention', 'wifi_retention', 'penetration']);
const ratio = (a, b) => b ? 100 * a / b : null;
const iso = date => date.toISOString().slice(0, 10);
const addDays = (value, days) => { const d = new Date(`${value}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return iso(d); };

// Complete Monday-to-Sunday weeks inside the comparable span: from the first Monday on or after
// `stableFrom` to the last Sunday before the partial cutoff day.
export function comparableWeeks(stableFrom, cutoff) {
  let monday = stableFrom;
  while (new Date(`${monday}T12:00:00Z`).getUTCDay() !== 1) monday = addDays(monday, 1);
  const weeks = [];
  for (; addDays(monday, 6) < cutoff; monday = addDays(monday, 7)) weeks.push({ start: monday, end: addDays(monday, 6) });
  return weeks;
}
// A week's retention compares it with the week before: if that one crosses the registry change, it is not comparable.
export function weeklySeries(weeks, stableFrom) {
  return weeks.filter(w => w.complete).map(w => {
    const comparable = addDays(w.start, -7) >= stableFrom;
    return { ...w, retention: comparable ? w.retention : null, wifi_retention: comparable ? w.wifi_retention : null };
  });
}

// Stages use different units (riders, accounts, click events): ratios compare totals, not the same people.
export function funnelStages(c, ad = false) {
  const stages = [];
  if (c.wifi_users != null) stages.push({ key: 'wifi_users', label: 'Usuarios WiFi a bordo', value: c.wifi_users, unit: 'usuarios', note: 'Se conectaron al WiFi de los coches' });
  stages.push({ key: 'active', label: 'Cuentas con acceso al portal', value: c.active, unit: 'cuentas',
    rate: c.wifi_users != null ? ratio(c.active, c.wifi_users) : null, note: 'de los usuarios WiFi' });
  stages.push({ key: 'reach', label: ad ? 'Cuentas que vieron el anuncio' : 'Cuentas que vieron anuncios', value: c.reach, unit: 'cuentas', rate: ratio(c.reach, c.active), note: 'de las cuentas con acceso' });
  stages.push({ key: 'clicks', label: 'Clics en anuncios', value: c.clicks, unit: 'clics', rate: c.ctr, note: `de las ${integer(c.views)} impresiones (CTR)`, digits: 3 });
  return stages;
}

const TONE_ORDER = { atencion: 0, oportunidad: 1, logro: 2, dato: 3 };
const pp = value => `${Number(Math.abs(value)).toLocaleString('es-AR', { maximumFractionDigits: 2, minimumFractionDigits: 2 })} pp`;
const rel = value => `${Number(Math.abs(value)).toLocaleString('es-AR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`;
/* Alert rules (documented in docs/REQUERIMIENTOS.md):
   - Atención: a KPI below `attention`% of its goal, or a comparable drop of more than 5% (volume) or 1 pp (rates).
   - Oportunidad: penetration stable (±0,5 pp) while WiFi riders grow more than 5%; WiFi retention 30 pp or more above
     portal retention; best creative CTR at least 3 times the lowest.
   - Logro: a KPI at or above its goal.
   - Dato: more than 25% of impressions without an account; goals not evaluable in the selection. */
export function buildAlerts({ current: c, previous: p, ads = [], progress, names, attention, format, comparable, adLabel }) {
  const alerts = [];
  const add = (tone, kpis, title, text, view) => alerts.push({ tone, kpis, title, text, view });
  const change = key => comparable(key) ? delta(c[key], p?.[key], RATES.has(key)) : null;
  for (const key of KPI_KEYS) {
    const value = progress[key];
    if (value != null && value < attention) add('atencion', [key], `${names[key]}: ${percent(value, 0)} de la meta`, `Valor ${format(key, c[key])} frente a una meta de ${format(key, progress.goals[key])}.`, 'objetivos');
    const moved = change(key);
    if (moved != null && (RATES.has(key) ? moved < -1 : moved < -5)) add('atencion', [key], `${names[key]} bajó ${RATES.has(key) ? pp(moved) : rel(moved)}`, `Respecto del período anterior equivalente: ${format(key, p[key])} → ${format(key, c[key])}.`, 'objetivos');
    if (value != null && value >= 100) add('logro', [key], `${names[key]}: meta alcanzada`, `Valor ${format(key, c[key])}, con una meta de ${format(key, progress.goals[key])}.`, 'objetivos');
  }
  const growth = change('wifi_users'), penetration = change('penetration');
  if (growth != null && penetration != null && growth > 5 && Math.abs(penetration) <= 0.5)
    add('oportunidad', ['penetration', 'wifi_users'], 'El portal no capta una proporción mayor', `La audiencia WiFi creció ${rel(growth)}, pero la penetración quedó en ${format('penetration', c.penetration)} (${penetration >= 0 ? '+' : '−'}${pp(penetration)}).`, 'abordo');
  if (c.wifi_retention != null && c.retention != null && c.wifi_retention - c.retention >= 30)
    add('oportunidad', ['retention', 'wifi_retention'], 'Vuelven al WiFi, no al portal', `Vuelve el ${format('wifi_retention', c.wifi_retention)} al WiFi y el ${format('retention', c.retention)} al portal.`, 'objetivos');
  const rated = ads.filter(ad => ad.ctr != null && ad.views).sort((a, b) => b.ctr - a.ctr);
  if (rated.length > 1 && rated.at(-1).ctr > 0 && rated[0].ctr / rated.at(-1).ctr >= 3)
    add('oportunidad', ['ctr'], `${adLabel(rated[0].id)} responde ${(rated[0].ctr / rated.at(-1).ctr).toLocaleString('es-AR', { maximumFractionDigits: 1 })} veces más que ${adLabel(rated.at(-1).id)}`, `CTR ${percent(rated[0].ctr, 3)} contra ${percent(rated.at(-1).ctr, 3)}: candidato a recibir más pauta.`, 'anuncios');
  const anonymous = c.views ? ratio(c.anonymous, c.views) : null;
  if (anonymous != null && anonymous > 25) add('dato', ['reach'], `El ${percent(anonymous)} de las impresiones no tiene cuenta`, 'El alcance identificado es parcial: cuenta solo las cuentas registradas.', 'calidad');
  if (KPI_KEYS.every(key => progress[key] == null)) add('dato', [...KPI_KEYS], 'Metas sin evaluar', 'Las metas son semanales: elegí una semana completa y todos los anuncios.', 'objetivos');
  return alerts.sort((a, b) => TONE_ORDER[a.tone] - TONE_ORDER[b.tone]);
}

export const STATUSES = Object.freeze(['Pendiente', 'En curso', 'Completada']);
export const PLAN_KPIS = Object.freeze([...KPI_KEYS, 'datos']);
// Proposed initiatives: the five recommendations of the report, with proposed owners and dates.
export const DEFAULT_PLAN = Object.freeze([
  { id: 'p1', title: 'Llevar al portal a la audiencia que ya viaja conectada (bienvenida, verificación y beneficios)', kpi: 'penetration', owner: 'Producto / operaciones', due: '2026-11-15', status: 'Pendiente' },
  { id: 'p2', title: 'Fidelizar el portal, no solo el WiFi: recordatorio y beneficio para volver', kpi: 'retention', owner: 'Marketing / producto', due: '2026-11-22', status: 'Pendiente' },
  { id: 'p3', title: 'Reasignar la pauta al creativo con mejor respuesta y probar variantes A/B', kpi: 'ctr', owner: 'Marketing comercial', due: '2026-11-08', status: 'Pendiente' },
  { id: 'p4', title: 'Programar la pauta donde está la audiencia: mediodía hábil y líneas con más usuarios', kpi: 'wifi_users', owner: 'Producto / operaciones', due: '2026-11-08', status: 'Pendiente' },
  { id: 'p5', title: 'Gobierno del dato: acordar cuentas de prueba a excluir y responsables', kpi: 'datos', owner: 'Dirección', due: '2026-11-01', status: 'Pendiente' },
].map(Object.freeze));
export function validInitiative(item) {
  return !!item && typeof item.title === 'string' && item.title.trim().length > 0 && item.title.length <= 160
    && typeof item.owner === 'string' && item.owner.trim().length > 0 && item.owner.length <= 60
    && PLAN_KPIS.includes(item.kpi) && STATUSES.includes(item.status)
    && /^\d{4}-\d{2}-\d{2}$/.test(item.due ?? '') && !Number.isNaN(Date.parse(item.due));
}
export const validPlan = value => Array.isArray(value) && value.length <= 50 && value.every(validInitiative) && new Set(value.map(i => i.id)).size === value.length;

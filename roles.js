// Stakeholder lenses for the overview: same KPI and formulas, different question, emphasis and decision.
import { integer, percent } from './format.js';

export const KPI_KEYS = Object.freeze(['active', 'retention', 'reach', 'ctr', 'wifi_users', 'wifi_retention', 'penetration']);
export const DEFAULT_ROLE = 'direccion';
// Roles are proposals: the dump has no organization chart.
export const ROLES = Object.freeze({
  direccion: { name: 'Dirección', icon: 'target', question: '¿Vamos hacia las metas?', kpis: KPI_KEYS, chart: 'audience',
    decision: 'En qué objetivo poner el esfuerzo de las próximas semanas, empezando por el KPI más lejos de su meta.',
    view: 'objetivos', link: 'Ver objetivos y metas' },
  marketing: { name: 'Marketing y producto', icon: 'people', question: '¿La audiencia entra al portal y vuelve?', kpis: ['active', 'retention', 'penetration'], chart: 'audience',
    decision: 'Si el esfuerzo va a captar cuentas nuevas o a que regresen las que ya accedieron: bienvenida, verificación y beneficios.',
    view: 'objetivos', link: 'Ver objetivos y metas' },
  comercial: { name: 'Comercial', icon: 'ads', question: '¿A cuántas cuentas llegan los anuncios y cuál responde mejor?', kpis: ['reach', 'ctr'], chart: 'ctr',
    decision: 'Qué creativo recibe más pauta, y cuáles conviene rediseñar o probar con variantes.',
    view: 'anuncios', link: 'Ver publicidad' },
  operaciones: { name: 'Operaciones', icon: 'bus', question: '¿Dónde y cuándo se usa el WiFi a bordo?', kpis: ['wifi_users', 'wifi_retention'], chart: 'audience',
    decision: 'En qué líneas y franjas priorizar el control del servicio y la capacidad de los routers.',
    view: 'abordo', link: 'Ver audiencia a bordo' },
});
export const validRole = key => Object.hasOwn(ROLES, key ?? '') ? key : DEFAULT_ROLE;
export const otherKpis = role => KPI_KEYS.filter(key => !ROLES[role].kpis.includes(key));

const DAY_NAMES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const list = items => items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items.at(-1)}`;

// `progress` maps each KPI to its % of the goal, or null when it cannot be evaluated.
function goalsReading({ progress, names, attention }) {
  const evaluated = KPI_KEYS.filter(key => progress[key] != null).sort((a, b) => progress[a] - progress[b]);
  if (!evaluated.length) return 'Las metas son semanales: elegí una semana completa para evaluarlas.';
  const behind = evaluated.filter(key => progress[key] < attention);
  const furthest = evaluated[0];
  if (progress[furthest] >= 100) return `Los ${evaluated.length} KPI evaluados alcanzaron su meta.`;
  const lead = !behind.length ? `Ninguno de los ${evaluated.length} KPI evaluados está por debajo del ${attention}% de su meta.`
    : `${behind.length} de ${evaluated.length} KPI evaluados ${behind.length === 1 ? 'requiere' : 'requieren'} atención: ${list(behind.map(key => names[key]))}.`;
  return `${lead} El más lejos de su meta es ${names[furthest]}, con ${percent(progress[furthest], 0)} de avance.`;
}
function portalReading({ current: c }) {
  const returning = c.retention == null ? 'La retención no es calculable en este período.'
    : `Volvieron ${integer(c.returning)} de las ${integer(c.previous_active)} cuentas del período anterior (${percent(c.retention)}).`;
  const share = c.penetration == null ? '' : ` Las ${integer(c.active)} cuentas con acceso equivalen al ${percent(c.penetration)} de los usuarios WiFi.`;
  return returning + share;
}
function adsReading({ current: c, ads, adLabel }) {
  if (!c.views) return 'No hay impresiones registradas para esta selección.';
  const ranked = ads.filter(ad => ad.ctr != null).sort((a, b) => b.ctr - a.ctr);
  const total = `${integer(c.clicks)} clics sobre ${integer(c.views)} impresiones.`;
  if (ranked.length < 2) return `${adLabel(ranked[0].id)}: ${total}`;
  const best = ranked[0], worst = ranked.at(-1);
  if (best.ctr === worst.ctr) return `${total} Los creativos responden igual.`;
  return `${total} ${adLabel(best.id)} tiene el mayor CTR (${percent(best.ctr, 3)}) y ${adLabel(worst.id)}, el menor (${percent(worst.ctr, 3)}).`;
}
function onboardReading({ current: c, onboard }) {
  if (c.wifi_users == null) return 'La base local no incluye los datos de WiFi a bordo.';
  const total = `${integer(c.wifi_users)} usuarios en ${integer(c.wifi_sessions)} sesiones.`;
  if (!onboard || !c.wifi_sessions) return total;
  const peak = onboard.heatmap.flatMap((row, day) => row.map((value, hour) => ({ value, day, hour }))).sort((a, b) => b.value - a.value)[0];
  const lines = onboard.lines.slice(0, 3).map(row => row.line);
  return `${total} El pico es el ${DAY_NAMES[peak.day]} a las ${peak.hour} h.${lines.length ? ` Más usuarios: ${lines.length === 1 ? 'línea' : 'líneas'} ${list(lines)}.` : ''}`;
}
const READINGS = { direccion: goalsReading, marketing: portalReading, comercial: adsReading, operaciones: onboardReading };
// One sentence or two derived only from the current selection; never from fixed figures.
export const roleReading = (role, context) => READINGS[role](context);

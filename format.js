export const integer = value => value == null ? '—' : new Intl.NumberFormat('es-AR').format(value);
export const percent = (value, digits = 2) => value == null ? 'No calculable' : `${Number(value).toLocaleString('es-AR', { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
export function shortDate(value, year = false) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('es-AR', { day: '2-digit', month: 'short', ...(year ? { year: 'numeric' } : {}) });
}
export const rangeLabel = (start, end) => `${shortDate(start)} – ${shortDate(end, true)}`;
export function delta(current, previous, rate = false) {
  if (current == null || previous == null || (!rate && previous === 0)) return null;
  return rate ? current - previous : (current / previous - 1) * 100;
}
export function csvCell(value) {
  let text = String(value ?? '');
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}
// Objective 3 (WiFi on board): +10% riders, +2 pp retention, portal penetration from 16% to 20%.
export const DEFAULT_GOALS = Object.freeze({ active: 2326, retention: 10.90, reach: 2312, ctr: 0.31814, wifi_users: 14537, wifi_retention: 71.54, penetration: 20 });
export function validGoals(value) {
  return value && Object.keys(DEFAULT_GOALS).every(key => Number.isFinite(value[key]) && value[key] > 0)
    && value.retention <= 100 && value.wifi_retention <= 100 && value.penetration <= 100
    && Number.isInteger(value.active) && Number.isInteger(value.reach) && Number.isInteger(value.wifi_users);
}
export function goalStatus(value, target, weekly, key, singleAd = false) {
  if (!weekly || (singleAd && (key === 'reach' || key === 'ctr'))) return { label: 'Sin evaluar', progress: null, tone: 'neutral' };
  if (value == null) return { label: 'Sin medición', progress: null, tone: 'neutral' };
  const progress = value / target * 100;
  return { label: progress >= 100 ? 'Meta alcanzada' : 'En seguimiento', progress, tone: progress >= 100 ? 'positive' : 'neutral' };
}

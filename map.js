// Offline map of boarding stops. The basemap is OpenStreetMap geometry (streets, river, parks)
// packed as integer deltas from an origin: lng = o[1] + x / f, lat = o[0] + y / f.
import { integer, escapeHtml as e } from './format.js';

let basemap = null;
let loading = null;
function loadBasemap() {
  if (basemap) return Promise.resolve(basemap);
  loading ??= fetch('./assets/basemap.json').then(r => { if (!r.ok) throw new Error('No se pudo cargar el mapa base.'); return r.json(); }).then(d => {
    const byClass = {};
    for (const w of d.w) {
      const n = (w.length - 2) / 2, xs = new Float64Array(n), ys = new Float64Array(n);
      let x = w[2], y = w[3];
      for (let i = 0; i < n; i++) {
        if (i) { x += w[2 + 2 * i]; y += w[3 + 2 * i]; }
        xs[i] = d.o[1] + x / d.f; ys[i] = d.o[0] + y / d.f;
      }
      (byClass[d.c[w[0]]] ??= []).push({ xs, ys });
    }
    basemap = { byClass, attr: d.attr || '© colaboradores de OpenStreetMap' };
    return basemap;
  });
  return loading;
}

const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

export async function stopsMap(container, stops) {
  const canvas = container.querySelector('canvas');
  const tip = container.querySelector('.map-tip');
  if (!canvas || !stops.length) return;
  let base;
  try { base = await loadBasemap(); } catch { base = null; }
  if (!canvas.isConnected) return;
  container.classList.add('ready');
  if (base) container.querySelector('.map-attr').textContent = base.attr;

  // Fit the view to the 20 busiest stops: outliers stay drawn at the edges instead of shrinking the centre.
  const core = stops.slice(0, 20);
  const lats = core.map(s => s.lat), lngs = core.map(s => s.lng);
  const pad = 0.012;
  const bb = [Math.min(...lngs) - pad, Math.min(...lats) - pad, Math.max(...lngs) + pad, Math.max(...lats) + pad];
  const kx = Math.cos(((bb[1] + bb[3]) / 2) * Math.PI / 180);
  const max = Math.max(...stops.map(s => s.sessions));
  let points = [];

  function draw() {
    const width = container.clientWidth, height = canvas.clientHeight;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio; canvas.height = height * ratio;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const scale = Math.min(width / ((bb[2] - bb[0]) * kx), height / (bb[3] - bb[1]));
    const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2;
    const X = lng => width / 2 + (lng - cx) * kx * scale;
    const Y = lat => height / 2 - (lat - cy) * scale;
    const view = [cx - width / 2 / scale / kx, cy - height / 2 / scale, cx + width / 2 / scale / kx, cy + height / 2 / scale];
    ctx.fillStyle = css('--map-land'); ctx.fillRect(0, 0, width, height);
    if (base) {
      const path = list => {
        ctx.beginPath();
        for (const w of list) {
          let inside = false;
          for (let i = 0; i < w.xs.length; i += 4) if (w.xs[i] > view[0] && w.xs[i] < view[2] && w.ys[i] > view[1] && w.ys[i] < view[3]) { inside = true; break; }
          if (!inside) continue;
          ctx.moveTo(X(w.xs[0]), Y(w.ys[0]));
          for (let i = 1; i < w.xs.length; i++) ctx.lineTo(X(w.xs[i]), Y(w.ys[i]));
        }
      };
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      for (const [cls, color] of [['park', '--map-park'], ['forest', '--map-park'], ['cemetery', '--map-park'], ['water', '--map-water']]) {
        if (!base.byClass[cls]) continue; path(base.byClass[cls]); ctx.fillStyle = css(color); ctx.fill();
      }
      const strokes = [['river', '--map-water', 2.4], ['minor', '--map-minor', .5], ['tertiary', '--map-road', .9], ['secondary', '--map-road', 1.3], ['primary', '--map-road', 1.8], ['major', '--map-major', 2.4], ['rail', '--map-rail', .8]];
      for (const [cls, color, lineWidth] of strokes) {
        if (!base.byClass[cls]) continue; path(base.byClass[cls]);
        ctx.strokeStyle = css(color); ctx.lineWidth = lineWidth; ctx.stroke();
      }
    }
    // Bubbles: area proportional to sessions, smallest drawn last so they stay visible.
    const accent = css('--c-wifi');
    points = stops.map((s, rank) => ({ ...s, rank, x: X(s.lng), y: Y(s.lat), r: 4 + Math.sqrt(s.sessions / max) * 22 }));
    for (const p of [...points].sort((a, b) => b.r - a.r)) {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = accent + (p.rank < 5 ? 'cc' : '73'); ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = css('--paper'); ctx.stroke();
    }
    ctx.font = '600 11px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const p of points.slice(0, 5)) { ctx.fillStyle = '#fff'; ctx.fillText(String(p.rank + 1), p.x, p.y); }
  }
  draw();
  const observer = new ResizeObserver(() => { if (!canvas.isConnected) { observer.disconnect(); return; } draw(); });
  observer.observe(container);

  canvas.onmousemove = event => {
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left, y = event.clientY - box.top;
    const hit = points.filter(p => Math.hypot(p.x - x, p.y - y) <= p.r + 3).sort((a, b) => a.r - b.r)[0];
    if (!hit) { tip.hidden = true; canvas.style.cursor = ''; return; }
    canvas.style.cursor = 'pointer';
    tip.innerHTML = `<strong>${e(hit.address || 'Parada sin dirección')}</strong><span>${integer(hit.sessions)} sesiones iniciadas · puesto ${hit.rank + 1}</span>`;
    tip.hidden = false;
    tip.style.left = `${Math.min(x + 14, box.width - tip.offsetWidth - 8)}px`;
    tip.style.top = `${Math.max(8, y - tip.offsetHeight - 10)}px`;
  };
  canvas.onmouseleave = () => { tip.hidden = true; };
}

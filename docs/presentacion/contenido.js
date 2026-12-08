/* ==========================================================================
   Contenido de las 12 paradas (láminas) de «El embudo a bordo».
   Cada cifra sale de window.INFI_DATOS (scripts/generar_presentacion.py).
   Contrato: { codigo, linea, tema, titulo, sub, evidencia, orador, dur, icono,
               html(), init(root, api)?, notas }
   api = { ms, later, raf, goTo, bindGoto, teclas(fn), sfx(nombre) }
   Todas las medidas internas van en em: la lámina escala con la pantalla.
   ========================================================================== */
(function () {
  'use strict';
  const D = window.INFI_DATOS;
  const K = D.kpi;
  const M = D.metas;
  const W = D.wifi;
  const S = D.snapshot;
  const C4 = D.cuatro_semanas;
  const FL = D.filtro_15f898e1;
  const CR = D.creativos;
  const svgNS = 'http://www.w3.org/2000/svg';

  /* ----------------------------------------------------------- formato */
  const int = (n) => Math.round(n).toLocaleString('es-AR');
  const dec = (n, d) => Number(n).toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pct = (n, d) => dec(n, d) + ' %';
  const fecha = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);
  const $ = (s, r) => r.querySelector(s);
  const $$ = (s, r) => Array.from(r.querySelectorAll(s));

  const LINEAS = {
    encuadre: { nombre: 'Encuadre', color: 'var(--l-encuadre)' },
    o1: { nombre: 'Objetivo 1', color: 'var(--l-o1)' },
    o2: { nombre: 'Objetivo 2', color: 'var(--l-o2)' },
    o3: { nombre: 'Objetivo 3', color: 'var(--l-o3)' },
    medicion: { nombre: 'Medición', color: 'var(--l-medicion)' },
    cierre: { nombre: 'Cierre', color: 'var(--l-cierre)' }
  };

  const ico = (d) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICONOS = {
    consigna: ico('<path d="M9 4h6l1 2h3v15H5V6h3z"/><path d="m9 13 2 2 4-4"/>'),
    empresa: ico('<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M3 12h18M7 17v2M17 17v2M6 7l1-3h10l1 3"/>'),
    balanza: ico('<path d="M12 4v16M7 20h10M5 8h14"/><path d="m5 8-3 6h6zM19 8l-3 6h6z"/>'),
    mapa: ico('<circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 6h8M18 8v8M7.5 7.5 16.5 16.5"/>'),
    cuentas: ico('<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5a3 3 0 0 1 0 6M21 20c0-2.5-1.5-4.6-3.6-5.5"/>'),
    anuncio: ico('<path d="M4 10v4h3l6 4V6L7 10z"/><path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11"/>'),
    wifi: ico('<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1"/>'),
    ficha: ico('<path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4z"/><path d="M9 6v12" stroke-dasharray="2 2"/>'),
    pipeline: ico('<rect x="3" y="4" width="6" height="6" rx="1"/><rect x="15" y="14" width="6" height="6" rx="1"/><path d="M9 7h4a2 2 0 0 1 2 2v5"/>'),
    alerta: ico('<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/>'),
    demo: ico('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="m10 8 4 2-4 2z"/>'),
    ruta: ico('<path d="M5 19c4 0 3-7 7-7s3-7 7-7"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/>'),
    check: ico('<path d="m5 12 5 5 9-10"/>'),
    candado: ico('<rect x="5" y="11" width="14" height="9" rx="2"/><path class="shackle" d="M8 11V8a4 4 0 0 1 8 0v3"/>')
  };

  /* -------------------------------------------------------- animación */
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  function anim(root, api, dur, fn) {
    return new Promise((res) => {
      const d = api.ms(dur);
      if (!d) { fn(1); res(); return; }
      const t0 = performance.now();
      const step = (now) => {
        if (!root.isConnected) { res(); return; }
        const t = Math.min(1, (now - t0) / d);
        fn(ease(t));
        if (t < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }
  /* Conteo de cifras: <span data-n="2114" data-d="0" data-suf=" %"> */
  function contar(root, api, delay) {
    $$('[data-n]', root).forEach((n) => {
      const v = Number(n.dataset.n), d = Number(n.dataset.d || 0), suf = n.dataset.suf || '';
      const pinta = (k) => { n.textContent = (d ? dec(v * k, d) : int(v * k)) + suf; };
      pinta(0);
      api.later(() => anim(root, api, 1200, pinta), api.ms(delay || 250));
    });
  }
  const cifra = (v, d, suf) => `<span data-n="${v}" data-d="${d || 0}" data-suf="${suf || ''}">${d ? dec(v, d) : int(v)}${suf || ''}</span>`;
  const rv = (i) => `data-rv style="--i:${i}"`;

  /* Barra base → meta con marcador de meta (escala 0..max). */
  const barra = (base, meta, max, etiquetaBase, etiquetaMeta, i) => `
    <div class="bm rv" style="--i:${i};--b:${(100 * base / max).toFixed(2)}%;--m:${(100 * meta / max).toFixed(2)}%">
      <div class="bm-track"><div class="bm-fill"></div><div class="bm-meta"><span>Meta ${etiquetaMeta}</span></div></div>
      <div class="bm-base">Base ${etiquetaBase}</div>
    </div>`;

  /* ====================================================== Fichas (punto D) */
  const FICHAS = [
    { n: 1, linea: 'o1', nombre: 'Cuentas con acceso semanal', pregunta: '¿Cuántas cuentas distintas están accediendo al portal?',
      descripcion: 'Cuentas con al menos un inicio de sesión registrado en el intervalo.',
      formula: "COUNT(DISTINCT userId) · user_login_histories, source = 'portal'", unidad: 'cuentas', frecuencia: 'Cierre semanal; consulta diaria',
      herramienta: 'SQL de la API local sobre logins + tablero (Resumen)', base: `${int(K.active)} cuentas`, meta: `≥ ${int(M.active)} (+10 %)`,
      decision: 'Revisar acciones de captación y detectar caídas del flujo de entrada.',
      limite: 'No es toda la audiencia WiFi; una cuenta no equivale necesariamente a una persona.' },
    { n: 2, linea: 'o1', nombre: 'Retención semanal de acceso', pregunta: '¿Qué proporción de las cuentas de la semana anterior vuelve?',
      descripcion: 'A = cuentas con acceso la semana anterior; B = las de la semana actual.',
      formula: '100 × |A ∩ B| / |A|', unidad: '%', frecuencia: 'Semanal, con ambas semanas completas',
      herramienta: 'SQL de cohortes + tablero', base: `${int(K.returning)} / ${int(K.previous_active)} = ${pct(K.retention, 5)}`, meta: `≥ ${pct(M.retention, 2)} (+2 p.p.)`,
      decision: 'Investigar la recurrencia y evaluar cambios en el acceso al portal.',
      limite: 'Si A está vacío no es calculable; no es la retención de todo el WiFi.' },
    { n: 3, linea: 'o2', nombre: 'Alcance publicitario identificado', pregunta: '¿A cuántas cuentas distintas llegan los anuncios?',
      descripcion: 'Cuentas con al menos una visualización publicitaria del portal.',
      formula: "COUNT(DISTINCT userId) · indicators, actionType = 'view', portal", unidad: 'cuentas identificadas', frecuencia: 'Cierre semanal; consulta diaria',
      herramienta: 'SQL sobre events (view) + tablero (Publicidad)', base: `${int(K.reach)} cuentas`, meta: `≥ ${int(M.reach)} (+10 %)`,
      decision: 'Distinguir más audiencia expuesta de más repetición sobre las mismas cuentas.',
      limite: `Excluye impresiones sin cuenta (${pct(C4.anon_pct, 2)} en 4 semanas). No se suman alcances.` },
    { n: 4, linea: 'o2', nombre: 'CTR del portal', pregunta: '¿Qué respuesta registrada generan las impresiones?',
      descripcion: 'Eventos click sobre eventos view, con los mismos filtros.',
      formula: '100 × COUNT(click) / COUNT(view)', unidad: '%', frecuencia: 'Cierre semanal y por creativo',
      herramienta: 'SQL click/view + tablero (Publicidad)', base: `${int(K.clicks)} / ${int(K.views)} = ${pct(K.ctr, 5)}`, meta: `≥ ${pct(M.ctr, 5)} (+15 % relativo)`,
      decision: 'Comparar creativos y revisar contenido, rotación y llamadas a la acción.',
      limite: 'No mide compras ni ingresos; con cero impresiones no es calculable.' },
    { n: 5, linea: 'o3', nombre: 'Usuarios WiFi semanales', pregunta: '¿Cuántos pasajeros distintos usan el WiFi a bordo?',
      descripcion: 'Usuarios RADIUS distintos con al menos una sesión iniciada en el período.',
      formula: 'COUNT(DISTINCT username) · radacct', unidad: 'usuarios', frecuencia: 'Cierre semanal; consulta diaria',
      herramienta: 'SQL sobre wifi_sessions + tablero (A bordo)', base: `${int(K.wifi_users)} usuarios`, meta: `≥ ${int(M.wifi_users)} (+10 %)`,
      decision: 'Dimensionar la audiencia real y priorizar líneas, horarios y paradas.',
      limite: 'Un usuario WiFi no equivale a una persona ni a una cuenta del portal.' },
    { n: 6, linea: 'o3', nombre: 'Retención WiFi semanal', pregunta: '¿Qué proporción de los conectados la semana anterior vuelve?',
      descripcion: 'A = usuarios WiFi de la semana anterior; B = los de la semana actual.',
      formula: '100 × |A ∩ B| / |A|', unidad: '%', frecuencia: 'Semanal, con ambas semanas completas',
      herramienta: 'SQL de cohortes + tablero (A bordo)', base: `${int(K.wifi_returning)} / ${int(K.wifi_previous)} = ${pct(K.wifi_retention, 2)}`, meta: `≥ ${pct(M.wifi_retention, 2)} (+2 p.p.)`,
      decision: 'Separar crecimiento por nuevos usuarios de crecimiento por hábito.',
      limite: 'Mezcla hábito de viaje y de conexión; no calculable antes del 25/09.' },
    { n: 7, linea: 'o3', nombre: 'Penetración del portal', pregunta: '¿Cuánto de la audiencia a bordo llega al portal?',
      descripcion: 'Cuentas con acceso al portal (KPI 1) sobre usuarios WiFi (KPI 5).',
      formula: '100 × cuentas con acceso / usuarios WiFi', unidad: '%', frecuencia: 'Cierre semanal',
      herramienta: 'KPI 1 / KPI 5 + tablero', base: `${int(K.active)} / ${int(K.wifi_users)} = ${pct(K.penetration, 2)}`, meta: `≥ ${pct(M.penetration, 2)}`,
      decision: 'Evaluar acciones que lleven a los conectados al portal, donde está la publicidad.',
      limite: 'Compara dos sistemas de identidad: no es conversión persona a persona.' }
  ];
  const ficha = (f) => `
    <div class="tk-head"><span class="tk-n" style="--c:${LINEAS[f.linea].color}">KPI ${f.n}</span><strong>${f.nombre}</strong></div>
    <p class="tk-q">${f.pregunta}</p>
    <dl class="tk-grid">
      <div class="tk-wide"><dt>Descripción</dt><dd>${f.descripcion}</dd></div>
      <div class="tk-wide"><dt>Indicadores y fórmula</dt><dd><code>${f.formula}</code></dd></div>
      <div><dt>Unidad</dt><dd>${f.unidad}</dd></div>
      <div><dt>Frecuencia</dt><dd>${f.frecuencia}</dd></div>
      <div class="tk-wide"><dt>Herramienta</dt><dd>${f.herramienta}</dd></div>
      <div><dt>Base</dt><dd class="tk-num">${f.base}</dd></div>
      <div><dt>Meta</dt><dd class="tk-num">${f.meta}</dd></div>
      <div class="tk-wide"><dt>Decisión</dt><dd>${f.decision}</dd></div>
      <div class="tk-wide tk-lim"><dt>Límite</dt><dd>${f.limite}</dd></div>
    </dl>`;

  /* ============================================================ Láminas */
  const SECTORES = ['Ventas', 'Línea de producción', 'Producción de software', 'Marketing Digital', 'Logística', 'Atención al cliente', 'Automatización',
    'Capital Humano', 'Compras y abastecimiento', 'Finanzas y contabilidad', 'Calidad', 'Sustentabilidad', 'Innovación', 'Seguridad'];
  const CONSIGNA = [
    ['A', 'Tablero de control estratégico con interfaz web', 'Paradas 09 y 11'],
    ['B', 'Sector elegido, con objetivos, KPI y medidas', 'Paradas 01 y 02'],
    ['C', 'Al menos 2 objetivos con 2 o más KPI', '3 objetivos · 7 KPI'],
    ['D', 'Ficha por KPI: descripción, indicadores, unidad, frecuencia, herramienta', 'Parada 08'],
    ['E', 'Grupo de 2 o 3 personas', 'Facundo y Gastón']
  ];

  const CHIPS = [
    ['Sesiones por hora', 'ind'], ['Penetración del portal', 'kpi'], ['Duración media de sesión', 'ind'], ['CTR del portal', 'kpi'],
    ['Género y edad', 'ind'], ['Retención de acceso', 'kpi'], ['Paradas con más subidas', 'ind'], ['Usuarios WiFi semanales', 'kpi']
  ];
  /* Hoja de ruta: inicio de cada semana del plazo (lunes 02/11 a domingo 27/12/2026). */
  const SEM = ['', '02/11', '09/11', '16/11', '23/11', '30/11', '07/12', '14/12', '21/12'];
  const SMART = [
    ['S', 'Específico', 'cuentas del portal / usuarios WiFi'],
    ['M', 'Medible', '100 × KPI 1 / KPI 5'],
    ['A', 'Alcanzable', `+4 p.p.: ${pct(K.penetration, 0)} → ${pct(M.penetration, 0)}`],
    ['R', 'Relevante', 'la publicidad se ve en el portal'],
    ['T', 'Temporal', 'al 27/12/2026 (8 semanas)']
  ];

  /* Venn proporcional: área de la intersección = cuentas que vuelven. */
  function lente(r1, r2, d) {
    if (d >= r1 + r2) return 0;
    if (d <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
    const a = r1 * r1 * Math.acos((d * d + r1 * r1 - r2 * r2) / (2 * d * r1));
    const b = r2 * r2 * Math.acos((d * d + r2 * r2 - r1 * r1) / (2 * d * r2));
    const c = 0.5 * Math.sqrt((-d + r1 + r2) * (d + r1 - r2) * (d - r1 + r2) * (d + r1 + r2));
    return a + b - c;
  }
  function venn() {
    const rA = 92, k = K.previous_active / (Math.PI * rA * rA);
    const rB = Math.sqrt(K.active / k / Math.PI);
    const objetivo = K.returning / k;
    let lo = Math.abs(rA - rB), hi = rA + rB;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (lente(rA, rB, m) > objetivo) lo = m; else hi = m; }
    const d = (lo + hi) / 2;
    const cx = 230, xA = cx - d / 2, xB = cx + d / 2, y = 120;
    return `<svg class="venn" viewBox="0 0 460 285" role="img" aria-label="Cohorte: ${int(K.previous_active)} cuentas la semana anterior, ${int(K.active)} en la base, ${int(K.returning)} en ambas">
      <circle class="v-a" cx="${xA.toFixed(1)}" cy="${y}" r="${rA}" data-tip="<b>A · semana 12–18/10</b>${int(K.previous_active)} cuentas con acceso; ${int(K.previous_active - K.returning)} no volvieron la semana siguiente"/>
      <circle class="v-b" cx="${xB.toFixed(1)}" cy="${y}" r="${rB.toFixed(1)}" data-tip="<b>B · semana base 19–25/10</b>${int(K.active)} cuentas con acceso; ${int(K.active - K.returning)} no estaban en A"/>
      <text x="${(xA - rA * 0.45).toFixed(0)}" y="${y - 4}" text-anchor="middle" class="v-n">${int(K.previous_active)}</text>
      <text x="${(xA - rA * 0.45).toFixed(0)}" y="${y + 20}" text-anchor="middle" class="v-k">A · 12–18/10</text>
      <text x="${(xB + rB * 0.45).toFixed(0)}" y="${y - 4}" text-anchor="middle" class="v-n">${int(K.active)}</text>
      <text x="${(xB + rB * 0.45).toFixed(0)}" y="${y + 20}" text-anchor="middle" class="v-k">B · 19–25/10</text>
      <line x1="${cx}" y1="${y}" x2="${cx}" y2="${y + rA + 26}" class="v-lead"/>
      <text x="${cx}" y="${y + rA + 44}" text-anchor="middle" class="v-i" data-tip="<b>A ∩ B</b>${int(K.returning)} cuentas estuvieron las dos semanas: ${pct(K.retention, 2)} de A (KPI 2)">A ∩ B = ${int(K.returning)} cuentas</text>
    </svg>`;
  }

  /* Medidor semicircular 0–30 % para la penetración. */
  function medidor() {
    const R = 120, cx = 150, cy = 150, max = 30;
    const pt = (v, r) => { const a = Math.PI * (1 - v / max); return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
    const arco = (v0, v1, r) => { const [x0, y0] = pt(v0, r), [x1, y1] = pt(v1, r); return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
    const [mx0, my0] = pt(M.penetration, R - 22), [mx1, my1] = pt(M.penetration, R + 14);
    const ticks = [0, 10, 20, 30].map((v) => { const [x, y] = pt(v, R + 30); return `<text x="${x.toFixed(0)}" y="${(y + 5).toFixed(0)}" text-anchor="middle" class="g-t">${v}</text>`; }).join('');
    return `<svg class="gauge" viewBox="0 0 300 190" role="img" aria-label="Penetración ${pct(K.penetration, 2)}, meta ${pct(M.penetration, 0)}">
      <path d="${arco(0, max, R)}" class="g-track"/>
      <path d="${arco(0, K.penetration, R)}" class="g-fill" pathLength="1"/>
      <line x1="${mx0.toFixed(1)}" y1="${my0.toFixed(1)}" x2="${mx1.toFixed(1)}" y2="${my1.toFixed(1)}" class="g-meta"/>
      ${ticks}
      <g class="g-needle" style="--deg:${(180 * K.penetration / max - 90).toFixed(2)}deg"><line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - R + 18}"/><circle cx="${cx}" cy="${cy}" r="7"/></g>
      <text x="${cx}" y="${cy + 34}" text-anchor="middle" class="g-v">${pct(K.penetration, 2)}</text>
    </svg>`;
  }

  /* Mapa de calor día × hora (sesiones de la semana base). */
  function calor() {
    const H = D.heatmap, max = Math.max(...H.flat());
    const cw = 22, ch = 22, x0 = 46, y0 = 8;
    const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    let cells = '';
    H.forEach((row, d) => row.forEach((v, h) => {
      const pk = v === D.pico.sesiones;
      cells += `<rect x="${x0 + h * cw}" y="${y0 + d * ch}" width="${cw - 2}" height="${ch - 2}" rx="3" data-tip="<b>${['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][d]} ${h} h</b>${int(v)} sesiones WiFi" class="hm${pk ? ' hm-pk' : ''}" style="--a:${(0.08 + 0.92 * v / max).toFixed(3)};--o:${h * 7 + d}"/>`;
    }));
    const labels = dias.map((n, d) => `<text x="${x0 - 8}" y="${y0 + d * ch + 15}" text-anchor="end" class="hm-l">${n}</text>`).join('');
    const horas = [0, 6, 12, 18, 23].map((h) => `<text x="${x0 + h * cw + 10}" y="${y0 + 7 * ch + 16}" text-anchor="middle" class="hm-l">${h} h</text>`).join('');
    return `<svg class="heat" viewBox="0 0 ${x0 + 24 * cw + 4} ${y0 + 7 * ch + 22}" role="img" aria-label="Sesiones por día y hora; pico ${D.pico.dia} ${D.pico.hora} h">${labels}${cells}${horas}</svg>`;
  }

  /* Mapa estratégico como plano de líneas de transporte. */
  function plano() {
    const destinoKpi = { 1: 4, 2: 4, 3: 5, 4: 5, 5: 6, 6: 6, 7: 6 };
    const st = (x, y, n, nombre, base, meta, col, abajo) => `
      <g class="st rv" style="--i:${n + 2}" data-goto="${destinoKpi[n]}" role="link" tabindex="0" data-tip="<b>KPI ${n} · ${FICHAS[n - 1].nombre}</b>${FICHAS[n - 1].formula}<br>Clic: ir a la parada ${String(destinoKpi[n] + 1).padStart(2, '0')}">
        <circle cx="${x}" cy="${y}" r="15" class="st-o" style="stroke:${col}"/>
        <text x="${x}" y="${y + 6}" text-anchor="middle" class="st-n">${n}</text>
        <text x="${x}" y="${y + (abajo ? 44 : -54)}" text-anchor="middle" class="st-name">${nombre}</text>
        <text x="${x}" y="${y + (abajo ? 70 : -28)}" text-anchor="middle" class="st-val">${base} → ${meta}</text>
      </g>`;
    const ln = (y, col, x1) => `<path d="M250 ${y}H${x1}" class="tl" style="stroke:${col}" pathLength="1"/>`;
    const lbl = (y, titulo, resp, col) => `<g class="rv" style="--i:1"><rect x="0" y="${y - 22}" width="12" height="44" rx="4" fill="${col}"/><text x="24" y="${y - 2}" class="tl-t">${titulo}</text><text x="24" y="${y + 22}" class="tl-r">${resp}</text></g>`;
    const o3 = 'var(--l-o3)', o1 = 'var(--l-o1)', o2 = 'var(--l-o2)';
    return `<svg class="plano" viewBox="0 0 1200 480" role="img" aria-label="Mapa estratégico: 3 objetivos y 7 KPI">
      ${ln(95, o3, 1150)}${ln(250, o1, 1150)}${ln(395, o2, 1150)}
      <path d="M900 95V250" class="tl-transfer" pathLength="1"/>
      ${lbl(95, 'O3 · Audiencia a bordo', 'producto / operaciones', o3)}
      ${lbl(250, 'O1 · Audiencia registrada', 'marketing / producto', o1)}
      ${lbl(395, 'O2 · Respuesta publicitaria', 'marketing comercial', o2)}
      ${st(380, 95, 5, 'Usuarios WiFi', int(K.wifi_users), int(M.wifi_users), o3, false)}
      ${st(640, 95, 6, 'Retención WiFi', pct(K.wifi_retention, 1), pct(M.wifi_retention, 1), o3, false)}
      ${st(900, 95, 7, 'Penetración', pct(K.penetration, 0), pct(M.penetration, 0), o3, false)}
      ${st(900, 250, 1, 'Acceso', int(K.active), int(M.active), o1, true)}
      ${st(1100, 250, 2, 'Retención', pct(K.retention, 1), pct(M.retention, 1), o1, true)}
      ${st(900, 395, 3, 'Alcance', int(K.reach), int(M.reach), o2, true)}
      ${st(1100, 395, 4, 'CTR', pct(K.ctr, 3), pct(M.ctr, 3), o2, true)}
      <text x="915" y="178" class="tl-x rv" style="--i:10">transbordo: el KPI 7 usa el KPI 1</text>
    </svg>`;
  }

  const LAMINAS = [
    /* ----------------------------------------------------------- 01 */
    {
      codigo: 'PARADA 01', linea: 'encuadre', tema: 'Consigna', icono: 'consigna', orador: 'F', dur: 35,
      titulo: 'Consigna y sector',
      sub: 'Elegimos Marketing Digital porque el negocio de BusDigital es la audiencia y la publicidad.',
      evidencia: 'TP-FInal-KPI.pdf · docs/REQUERIMIENTOS.md',
      html: () => `
        <div class="p01">
          <ol class="ruta-ae" aria-label="Consigna A a E">
            ${CONSIGNA.map(([l, t, d], i) => `<li style="--i:${i}"><span class="ae-dot">${l}</span><span class="ae-t">${t}</span><span class="ae-d">${d}</span></li>`).join('')}
          </ol>
          <div>
            <h3 class="lam-h">Sector elegido · opción 4 de 14</h3>
            <ol class="sectores">${SECTORES.map((s, i) => `<li class="${i === 3 ? 'elegido' : ''}" style="--i:${i}"><span>${i + 1}</span>${s}</li>`).join('')}</ol>
            <p class="entrega rv" style="--i:9">Entregamos: <b>requerimientos</b> · <b>anexo de KPI</b> · <b>sistema web local</b> · esta defensa</p>
          </div>
        </div>`,
      init(root, api) {
        $$('.ruta-ae li', root).forEach((li, i) => api.later(() => { li.classList.add('ok'); api.sfx('beep'); }, api.ms(350 + i * 260)));
        api.later(() => $('.elegido', root).classList.add('pulse'), api.ms(1700));
      },
      notas: 'La consigna pide un tablero de control estratégico web, elegir un sector, definir al menos 2 objetivos con 2 o más KPI, y fichar cada KPI. Elegimos Marketing Digital: BusDigital vive de la audiencia que se conecta a bordo y de la publicidad que ve en su portal. Entregamos requerimientos, el anexo de KPI y el sistema funcionando en local.'
    },
    /* ----------------------------------------------------------- 02 */
    {
      codigo: 'PARADA 02', linea: 'encuadre', tema: 'Empresa', icono: 'empresa', orador: 'F', dur: 50,
      titulo: 'La empresa y la pregunta de negocio',
      sub: 'BusDigital da WiFi en los colectivos de Córdoba; la publicidad se ve en su portal cautivo.',
      evidencia: 'README.md · metadata.validation',
      html: () => `
        <p class="pregunta" aria-label="¿Cuánto de la audiencia a bordo llega a ver la publicidad, y responde?"><span class="typed"></span><span class="caret"></span></p>
        <svg class="eco" viewBox="0 0 1200 210" role="img" aria-label="Ecosistema: colectivo con router, portal cautivo, anuncios, anunciante">
          ${[['Colectivo + router', 'WiFi a bordo · radacct', 'producto / operaciones'], ['Portal cautivo', 'cuentas · user_login_histories', 'marketing / producto'], ['Anuncios', '3 creativos · indicators', 'marketing comercial'], ['Anunciante', 'paga por la pauta', 'comercial']]
            .map(([t, s, r], i) => `<g class="eco-n" style="--i:${i}" data-tip="${['<b>Router a bordo</b>Sesiones RADIUS (radacct): KPI 5 y 6', '<b>Portal cautivo</b>Accesos con cuenta (user_login_histories): KPI 1, 2 y 7', '<b>Anuncios</b>Impresiones y clics (indicators): KPI 3 y 4', '<b>Anunciante</b>Recibe la respuesta medida; el dump no trae ventas ni ROI'][i]}"><rect x="${i * 305 + 10}" y="20" width="260" height="110" rx="16"/><text x="${i * 305 + 140}" y="68" text-anchor="middle" class="eco-t">${t}</text><text x="${i * 305 + 140}" y="98" text-anchor="middle" class="eco-s">${s}</text><text x="${i * 305 + 140}" y="170" text-anchor="middle" class="eco-r">${r}</text></g>`).join('')}
          ${[0, 1, 2].map((i) => `<path d="M${i * 305 + 274} 75h26" class="eco-a" style="--i:${i}" pathLength="1"/><path d="M${i * 305 + 292} 67l9 8-9 8" class="eco-h" style="--i:${i}"/>`).join('')}
        </svg>
        <div class="lam-cols">
          <div ${rv(5)}>
            <h3 class="lam-h">De dónde sale el dato</h3>
            <p class="dato-big">${cifra(S.filas)} <small>filas validadas en ${S.tablas} tablas</small></p>
            <p>Dump PostgreSQL de producción del ${fecha(S.corte.slice(0, 10))}/2026, leído sin ejecutar su SQL.</p>
          </div>
          <div ${rv(6)}>
            <h3 class="lam-h">Lo que el dump no tiene</h3>
            <p class="vacias">${['Ventas', 'Ingresos', 'ROI', 'Campañas', 'Canjes'].map((x) => `<s>${x}</s>`).join('')}</p>
            <p>No se inventan: medimos audiencia y respuesta, lo que el negocio puede gestionar hoy.</p>
          </div>
        </div>`,
      init(root, api) {
        const t = '¿Cuánto de la audiencia a bordo llega a ver la publicidad, y responde?';
        const out = $('.typed', root);
        if (!api.ms(1)) { out.textContent = t; } else {
          let i = 0;
          const tick = () => { if (!root.isConnected) return; out.textContent = t.slice(0, ++i); if (i < t.length) api.later(tick, 28); };
          api.later(tick, 300);
        }
        contar(root, api, 900);
      },
      notas: 'BusDigital da WiFi en los colectivos de Córdoba; para navegar, el pasajero pasa por un portal cautivo donde se exhibe publicidad. Trabajamos con el dump real de producción. Una aclaración de consultor: el dump no trae ventas ni ingresos, por eso no medimos ROI. Medimos lo que el negocio puede gestionar hoy, que es audiencia y respuesta.'
    },
    /* ----------------------------------------------------------- 03 */
    {
      codigo: 'PARADA 03', linea: 'encuadre', tema: 'Indicador y KPI', icono: 'balanza', orador: 'G', dur: 50,
      titulo: 'De indicador a KPI',
      sub: 'Un indicador mide cualquier cosa; un KPI mide un objetivo y responde una pregunta de negocio.',
      evidencia: 'TP-FInal-KPI.pdf (Objetivos y Consideraciones) · docs/REQUERIMIENTOS.md (Marco) · docs/KPI.md',
      html: () => `
        <div class="p03">
          <section class="bandeja" data-tipo="ind" aria-label="Bandeja: indicadores de apoyo">
            <h3>Indicador de apoyo</h3><p>Explica; no tiene meta propia.</p><div class="drop"></div>
          </section>
          <div class="pool" aria-label="Fichas para clasificar">
            ${CHIPS.map(([t, tipo], i) => `<button type="button" class="chip" data-tipo="${tipo}" style="--i:${i}">${t}</button>`).join('')}
            <p class="pool-hint">Arrastrá cada ficha a su bandeja, o <kbd>Enter</kbd></p>
            <div class="niveles" hidden aria-label="Niveles de un tablero de control">
              <p class="niv-t">Tablero de control: tres niveles</p>
              <div class="niv niv-on"><b>Estratégico</b><span>Dirección: objetivos, KPI y metas. <em>Este tablero</em>: Resumen y Objetivos y metas.</span></div>
              <div class="niv"><b>Táctico</b><span>Cada área sigue sus palancas: Publicidad, por creativo.</span></div>
              <div class="niv"><b>Operativo</b><span>El día a día, sin metas propias: Audiencia a bordo y Calidad de datos.</span></div>
              <p class="niv-f">Idea del Balanced Scorecard (Kaplan y Norton, 1992): traducir la estrategia en objetivos, indicadores, metas e iniciativas.</p>
            </div>
          </div>
          <section class="bandeja" data-tipo="kpi" aria-label="Bandeja: KPI">
            <h3>KPI</h3><p>Responde una pregunta; tiene meta, plazo y responsable.</p><div class="drop"></div>
          </section>
        </div>
        <div class="smart" aria-label="SMART sobre el KPI 7">
          <p class="smart-k">SMART sobre el <b>KPI 7 · Penetración</b></p>
          ${SMART.map(([l, t, d], i) => `<div class="stamp" style="--i:${i}"><b>${l}</b><span>${t}</span><small>${d}</small></div>`).join('')}
        </div>`,
      init(root, api) {
        let pendientes = CHIPS.length;
        const sellar = () => $$('.stamp', root).forEach((s, i) => api.later(() => { s.classList.add('on'); api.sfx('stamp'); }, api.ms(200 + i * 230)));
        const ubicar = (chip) => {
          if (chip.classList.contains('placed')) return;
          chip.classList.add('placed');
          $(`.bandeja[data-tipo="${chip.dataset.tipo}"] .drop`, root).appendChild(chip);
          if (--pendientes === 0) { $('.pool-hint', root).hidden = true; $('.niveles', root).hidden = false; sellar(); }
        };
        const todos = () => $$('.chip:not(.placed)', root).forEach((c, i) => api.later(() => ubicar(c), api.ms(i * 140)));
        api.teclas((k) => { if (k === 'Enter') { todos(); return true; } return false; });
        $$('.chip', root).forEach((chip) => {
          let drag = null;
          chip.addEventListener('pointerdown', (e) => {
            if (chip.classList.contains('placed')) return;
            chip.setPointerCapture(e.pointerId);
            drag = { x: e.clientX, y: e.clientY };
            chip.classList.add('dragging');
          });
          chip.addEventListener('pointermove', (e) => {
            if (!drag) return;
            chip.style.translate = `${e.clientX - drag.x}px ${e.clientY - drag.y}px`;
          });
          chip.addEventListener('pointerup', (e) => {
            if (!drag) return;
            const moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
            drag = null;
            chip.classList.remove('dragging');
            chip.style.translate = '';
            const destino = $$('.bandeja', root).find((b) => { const r = b.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
            if (moved < 6) { ubicar(chip); return; } // clic: va a su bandeja
            if (destino && destino.dataset.tipo === chip.dataset.tipo) ubicar(chip);
            else if (destino) { chip.classList.remove('nope'); void chip.offsetWidth; chip.classList.add('nope'); }
          });
        });
      },
      notas: 'Lo que pide la consigna es distinguir. El tablero muestra muchos indicadores, pero solo 7 son KPI: los que responden una pregunta de negocio y tienen meta, plazo y responsable. Los demás explican a los KPI. Enter clasifica todas las fichas y sella SMART sobre el KPI 7. Al vaciarse el centro aparecen los tres niveles de un tablero de control: el nuestro es estratégico, porque mide objetivos con KPI y metas, como propone el Balanced Scorecard de Kaplan y Norton. Publicidad funciona como vista táctica y Audiencia a bordo y Calidad como apoyo operativo.'
    },
    /* ----------------------------------------------------------- 04 */
    {
      codigo: 'PARADA 04', linea: 'encuadre', tema: 'Mapa estratégico', icono: 'mapa', orador: 'G', dur: 35,
      titulo: 'Mapa estratégico: 3 objetivos y 7 KPI',
      sub: 'La consigna pedía 2 objetivos con 2 KPI; definimos 3 objetivos y 7 KPI conectados por un embudo.',
      evidencia: 'docs/KPI.md · docs/REQUERIMIENTOS.md (Objetivos)',
      html: () => `${plano()}<p class="pie-plano rv" style="--i:11">Cada estación: base de la semana 19–25/10 → meta propuesta al <b>27/12/2026</b> (8 semanas desde el 02/11). Las metas son propuestas, no pronósticos.</p>`,
      notas: 'Ordenamos los 7 KPI como líneas de colectivo: cada objetivo es una línea y cada KPI una parada. El KPI 7 es el transbordo entre la audiencia a bordo y la audiencia registrada: usa el KPI 1 sobre el KPI 5.'
    },
    /* ----------------------------------------------------------- 05 */
    {
      codigo: 'PARADA 05', linea: 'o1', tema: 'Audiencia registrada', icono: 'cuentas', orador: 'F', dur: 50,
      titulo: 'Objetivo 1: ampliar y fidelizar la audiencia registrada',
      sub: '+10 % de acceso semanal y +2 p.p. de retención al 27/12/2026.',
      evidencia: 'docs/KPI.md · dashboard_service.py',
      html: () => `
        <div class="p05">
          <div class="kpi-col">
            <div class="kpi" ${rv(0)}>
              <p class="kpi-n">KPI 1 · Cuentas con acceso semanal</p>
              <p class="kpi-big">${cifra(K.active)} <small>cuentas</small></p>
              <p class="kpi-f"><code>COUNT(DISTINCT userId)</code> sobre los accesos al portal</p>
              ${barra(K.active, M.active, M.active * 1.08, int(K.active), '≥ ' + int(M.active), 1)}
            </div>
            <div class="kpi" ${rv(2)}>
              <p class="kpi-n">KPI 2 · Retención semanal de acceso</p>
              <p class="kpi-big">${cifra(K.retention, 2, ' %')} <small>${int(K.returning)} / ${int(K.previous_active)}</small></p>
              <p class="kpi-f"><code>100 × |A ∩ B| / |A|</code></p>
              ${barra(K.retention, M.retention, 12, pct(K.retention, 2), '≥ ' + pct(M.retention, 2), 3)}
            </div>
          </div>
          <div class="venn-col" ${rv(4)}>
            ${venn()}
            <p class="decision"><b>Decisión:</b> revisar la captación y detectar caídas del flujo de entrada.</p>
            <p class="limite"><b>Límite:</b> una cuenta no es una persona ni toda la audiencia WiFi.</p>
          </div>
        </div>`,
      init(root, api) { contar(root, api, 300); },
      notas: 'KPI 1: 2.114 cuentas accedieron al portal en la semana base; la meta propuesta es 2.326. KPI 2: de las 1.899 cuentas de la semana anterior, volvieron 169, un 8,9 %. El diagrama es proporcional: la intersección chica es el problema. La meta es sumar 2 puntos.'
    },
    /* ----------------------------------------------------------- 06 */
    {
      codigo: 'PARADA 06', linea: 'o2', tema: 'Respuesta publicitaria', icono: 'anuncio', orador: 'F', dur: 50,
      titulo: 'Objetivo 2: ampliar el alcance y mejorar la respuesta',
      sub: '+10 % de alcance identificado y +15 % relativo de CTR al 27/12/2026.',
      evidencia: 'docs/KPI.md · docs/REQUERIMIENTOS.md (Criterios de aceptación)',
      html: () => `
        <div class="p06">
          <div class="kpi-col">
            <div class="kpi" ${rv(0)}>
              <p class="kpi-n">KPI 3 · Alcance identificado</p>
              <p class="kpi-big">${cifra(K.reach)} <small>cuentas</small></p>
              ${barra(K.reach, M.reach, M.reach * 1.08, int(K.reach), '≥ ' + int(M.reach), 1)}
            </div>
            <div class="kpi" ${rv(2)}>
              <p class="kpi-n">KPI 4 · CTR del portal</p>
              <p class="kpi-big">${cifra(K.ctr, 5, ' %')} <small>${int(K.clicks)} / ${int(K.views)}</small></p>
              ${barra(K.ctr, M.ctr, 0.36, pct(K.ctr, 5), '≥ ' + pct(M.ctr, 5), 3)}
            </div>
          </div>
          <div>
            <div class="race-head" ${rv(4)}>
              <h3 class="lam-h">Creativos · semana base</h3>
              <div class="seg" role="group" aria-label="Ordenar creativos por">
                ${[['ctr', 'CTR'], ['views', 'Impresiones'], ['clicks', 'Clics'], ['reach', 'Alcance']].map(([k, t], i) => `<button type="button" data-orden="${k}" aria-pressed="${i === 0}">${t}</button>`).join('')}
              </div>
            </div>
            <div class="race">
              ${CR.map((c, i) => `<div class="race-row" data-id="${c.id}" style="--i:${i};--w:${(100 * c.ctr / CR[0].ctr).toFixed(1)}%" data-tip="<b>${c.id} · ${c.nombre}</b>${int(c.views)} impresiones · ${int(c.clicks)} clics · alcance ${int(c.reach)} cuentas · CTR ${pct(c.ctr, 3)}">
                <code>${c.id}</code><div class="race-bar"><span></span></div><b>${pct(c.ctr, 2)}</b>
                <small>${int(c.clicks)} clics / ${int(c.views)} impresiones · alcance ${int(c.reach)}</small></div>`).join('')}
            </div>
            <p class="callout" ${rv(8)}>Con el filtro <code>15f898e1</code>: el acceso <b>no cambia</b> (${int(FL.active)}); el alcance pasa a <b>${int(FL.reach)}</b> y el CTR a ${int(FL.clicks)} / ${int(FL.views)}.</p>
          </div>
        </div>
        <div class="reglas" ${rv(9)}>
          <p><b>Regla de consultor:</b> no se suman alcances. En 4 semanas son <b>${int(C4.reach)}</b> cuentas, no ${int(C4.suma_semanal_reach)}.</p>
          <p class="limite"><b>Límite:</b> excluye el ${pct(C4.anon_pct, 2)} de impresiones sin cuenta. El CTR no mide compras.</p>
        </div>`,
      init(root, api) {
        contar(root, api, 300);
        $$('.race-row', root).forEach((r, i) => api.later(() => r.classList.add('go'), api.ms(700 + i * 220)));
        /* Reordenar la carrera por otra métrica (animación FLIP: cada fila viaja a su lugar). */
        const fmtM = { ctr: (c) => pct(c.ctr, 2), views: (c) => int(c.views), clicks: (c) => int(c.clicks), reach: (c) => int(c.reach) };
        const race = $('.race', root);
        $$('.seg button', root).forEach((b) => b.addEventListener('click', () => {
          const k = b.dataset.orden;
          $$('.seg button', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          const filas = $$('.race-row', root);
          const antes = new Map(filas.map((f) => [f, f.getBoundingClientRect().top]));
          const max = Math.max(...CR.map((c) => c[k]));
          [...CR].sort((a, z) => z[k] - a[k]).forEach((c) => {
            const f = filas.find((x) => x.dataset.id === c.id);
            f.style.setProperty('--w', (100 * c[k] / max).toFixed(1) + '%');
            $('b', f).textContent = fmtM[k](c);
            race.appendChild(f);
          });
          filas.forEach((f) => {
            const dy = antes.get(f) - f.getBoundingClientRect().top;
            if (!dy || !api.ms(1)) return;
            f.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
          });
          api.sfx('tick');
        }));
      },
      notas: `El mejor creativo, 15f898e1, tiene un CTR de ${pct(CR[0].ctr, 2)}; el peor, ${pct(CR[2].ctr, 2)}: unas 9 veces menos. Si filtramos por 15f898e1, el acceso no cambia y el alcance baja a ${int(FL.reach)}. Regla: los alcances no se suman porque las cuentas se repiten entre semanas.`
    },
    /* ----------------------------------------------------------- 07 */
    {
      codigo: 'PARADA 07', linea: 'o3', tema: 'Audiencia a bordo', icono: 'wifi', orador: 'G', dur: 55,
      titulo: 'Objetivo 3: la audiencia a bordo y su paso al portal',
      sub: '+10 % de usuarios WiFi, +2 p.p. de retención y penetración del 16 % al 20 %.',
      evidencia: 'docs/KPI.md (Objetivo 3) · tabla wifi_sessions',
      html: () => `
        <div class="p07">
          <div class="kpi-row">
            <div class="kpi" ${rv(0)}><p class="kpi-n">KPI 5 · Usuarios WiFi</p><p class="kpi-big">${cifra(K.wifi_users)}</p><p class="kpi-m">meta ≥ ${int(M.wifi_users)}</p></div>
            <div class="kpi" ${rv(1)}><p class="kpi-n">KPI 6 · Retención WiFi</p><p class="kpi-big">${cifra(K.wifi_retention, 2, ' %')}</p><p class="kpi-m">${int(K.wifi_returning)} / ${int(K.wifi_previous)} · meta ≥ ${pct(M.wifi_retention, 2)}</p></div>
            <div class="kpi kpi-gauge" ${rv(2)}><p class="kpi-n">KPI 7 · Penetración del portal</p>${medidor()}<p class="kpi-m">${int(K.active)} / ${int(K.wifi_users)} · meta ≥ ${pct(M.penetration, 0)}</p></div>
          </div>
          <div class="apoyo">
            <div ${rv(3)}>
              <h3 class="lam-h">Sesiones por día y hora <small>(apoyo, sin meta)</small></h3>
              ${calor()}
              <p class="nota-pk">Pico: ${D.pico.dia.toLowerCase()} ${D.pico.hora} h · ${int(D.pico.sesiones)} sesiones</p>
            </div>
            <div ${rv(4)}>
              <h3 class="lam-h">Líneas con más usuarios</h3>
              <div class="lineas">${D.lineas_top.slice(0, 5).map((l, i) => `<div class="ln-row" data-tip="<b>Línea ${l.linea}</b>${int(l.usuarios)} usuarios · ${int(l.sesiones)} sesiones en la semana base" style="--w:${(100 * l.usuarios / D.lineas_top[0].usuarios).toFixed(1)}%;--i:${i}"><b>${l.linea}</b><div><span></span></div><small>${int(l.usuarios)}</small></div>`).join('')}</div>
              <p class="mini">${int(W.nuevos)} nuevos · ${dec(W.min_sesion, 1)} min y ${dec(W.mb_sesion, 1)} MB por sesión · ${int(W.avisos_tiempo)} avisos por tiempo</p>
            </div>
          </div>
          <p class="limite" ${rv(5)}><b>Límite:</b> cambio de registro del 24–25/09, se compara desde el 25/09. Un usuario WiFi no es una persona.</p>
        </div>`,
      init(root, api) {
        contar(root, api, 300);
        api.later(() => root.querySelector('.gauge').classList.add('go'), api.ms(500));
        api.later(() => root.querySelector('.heat').classList.add('go'), api.ms(700));
        api.later(() => $$('.ln-row', root).forEach((r) => r.classList.add('go')), api.ms(900));
      },
      notas: 'Este objetivo mide el tope del embudo: 13.215 usuarios WiFi, de los cuales el 69,5 % vuelve la semana siguiente. Pero solo el 16 % llega al portal: ahí está la oportunidad. El mapa de calor y las líneas son indicadores de apoyo: explican, no tienen meta.'
    },
    /* ----------------------------------------------------------- 08 */
    {
      codigo: 'PARADA 08', linea: 'medicion', tema: 'Punto D', icono: 'ficha', orador: 'G', dur: 70,
      titulo: 'La ficha de cada KPI (punto D)',
      sub: 'Descripción, indicadores, unidad, frecuencia y herramienta, más pregunta, meta, decisión y límite.',
      evidencia: 'docs/KPI.md (anexo completo)',
      html: () => `
        <div class="p08">
          <div class="fichas" role="listbox" aria-label="Elegí un KPI para ver su ficha">
            <div class="f-head"><span>KPI</span><span>Unidad</span><span>Frecuencia</span></div>
            ${FICHAS.map((f, i) => `<button type="button" class="f-row" role="option" data-i="${i}" style="--c:${LINEAS[f.linea].color};--i:${i}">
              <span><i>${f.n}</i>${f.nombre}</span><span>${f.unidad}</span><span>${f.frecuencia}</span></button>`).join('')}
            <p class="f-hint">Clic en un KPI, o <kbd>↑</kbd> <kbd>↓</kbd></p>
          </div>
          <div class="ticket-slot"><article class="ticket-f" aria-live="polite"></article></div>
        </div>`,
      init(root, api) {
        const rows = $$('.f-row', root);
        const tk = $('.ticket-f', root);
        let sel = -1;
        const imprimir = (i) => {
          if (i === sel || i < 0 || i >= FICHAS.length) return;
          sel = i;
          rows.forEach((r, j) => { r.classList.toggle('on', j === i); r.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
          tk.innerHTML = ficha(FICHAS[i]);
          tk.classList.remove('print'); void tk.offsetWidth; tk.classList.add('print');
          api.sfx('impresora');
        };
        rows.forEach((r) => r.addEventListener('click', () => imprimir(Number(r.dataset.i))));
        api.teclas((k) => {
          if (k === 'ArrowDown') { imprimir(Math.min(FICHAS.length - 1, sel + 1)); return true; }
          if (k === 'ArrowUp') { imprimir(Math.max(0, sel - 1)); return true; }
          if (k >= '1' && k <= '7') { imprimir(Number(k) - 1); return true; }
          return false;
        });
        api.later(() => imprimir(3), api.ms(500));
      },
      notas: 'Si el tribunal se queda con una lámina, que sea esta. Arranca mostrando la ficha del CTR; con ↑ ↓ o las teclas 1 a 7 se imprime la ficha de cada KPI. Cada una tiene lo que pide el punto D: descripción, indicadores, unidad, frecuencia y herramienta.'
    },
    /* ----------------------------------------------------------- 09 */
    {
      codigo: 'PARADA 09', linea: 'medicion', tema: 'Herramienta', icono: 'pipeline', orador: 'F', dur: 45,
      titulo: 'La herramienta: de dónde sale cada número',
      sub: 'Del dump de producción al tablero, sin ejecutar SQL ajeno y sin datos personales en el navegador.',
      evidencia: 'README.md · docs/REQUERIMIENTOS.md (Requerimientos técnicos) · tests/',
      html: () => `
        <div class="pipe">
          ${[['Dump PostgreSQL', 'custom 1.16 · zlib'], ['Lector seguro', 'prepare_dashboard.py · sin ejecutar SQL'], ['SQLite derivada', '.data/ · solo lectura'], ['API local', 'server.py · 127.0.0.1'], ['Tablero web', 'HTML/CSS/JS · Chart.js local'], ['Exportes', 'CSV · informe HTML autónomo']]
            .map(([t, s], i) => `<div class="pp ${i === 1 ? 'pp-lock' : ''}" style="--i:${i}" data-tip="${['Snapshot de producción del 27/10/2026, 96 tablas', 'Lee los bloques COPY sin ejecutar SQL; usuarios y emails pasan a una clave SHA-256 truncada', 'Tablas derivadas: logins, events, wifi_sessions, stops', 'Responde solo agregados; 404 al dump, la base y los scripts', 'Resumen, Objetivos y metas, Publicidad, A bordo, Calidad', 'CSV del período e informe HTML que funciona sin servidor'][i]}"><b>${t}</b><small>${s}</small>${i === 1 ? `<span class="lock">${ICONOS.candado}</span>` : ''}</div>`).join('')}
          <div class="packets" aria-hidden="true"><i></i><i></i><i></i></div>
        </div>
        <div class="p09">
          <div ${rv(6)}>
            <h3 class="lam-h">Privacidad</h3>
            <ul class="lam-list">
              <li>Usuarios y emails pasan a una clave SHA-256 truncada al leer el dump.</li>
              <li>Al navegador solo llegan agregados.</li>
              <li>El servidor responde 404 al dump, a la base y a los scripts.</li>
            </ul>
          </div>
          <div class="tests" ${rv(7)}>
            <p class="dato-big">${cifra(30)} <small>pruebas automatizadas</small></p>
            <p>20 en Python y 10 en JavaScript, con regresión contra las cifras verificadas. <b>En verde</b> (<code>npm test</code>, 24/11/2026).</p>
          </div>
        </div>
        <div class="cifras" ${rv(8)}>
          <div><b>${int(S.tablas)}</b><span>tablas leídas del dump</span></div>
          <div><b>${int(S.filas)}</b><span>filas validadas</span></div>
          <div><b>0</b><span>identificadores personales en el navegador</span></div>
          <div><b>${S.tz_coinciden}/${S.tz_dias}</b><span>días que coinciden con la referencia horaria</span></div>
        </div>`,
      init(root, api) {
        contar(root, api, 400);
        api.later(() => root.querySelector('.pipe').classList.add('go'), api.ms(200));
      },
      notas: 'El dump se lee sin ejecutar su SQL; las identidades se anonimizan en la lectura (el candado). El navegador solo recibe agregados. Las 30 pruebas fijan las cifras verificadas: si un cambio altera un KPI, la prueba falla. Correr npm test la noche anterior.'
    },
    /* ----------------------------------------------------------- 10 */
    {
      codigo: 'PARADA 10', linea: 'medicion', tema: 'Calidad de datos', icono: 'alerta', orador: 'F', dur: 50,
      titulo: 'Calidad de datos y límites',
      sub: 'Un buen tablero dice qué no sabe.',
      evidencia: 'docs/VERIFICACION.md · analysis/quality-checks.json · docs/KPI.md',
      html: () => `
        <svg class="timeline" viewBox="0 0 1200 130" role="img" aria-label="Línea de tiempo de los datos">
          <path d="M40 60H1160" class="tln" pathLength="1"/>
          <rect x="560" y="50" width="400" height="20" rx="4" class="tl-ok"/>
          ${[[40, '26/08', 'primer acceso registrado'], [490, '24–25/09', 'cambio de registro WiFi'], [860, '19–25/10', 'semana base'], [1160, '27/10 15:36', 'corte del dump (parcial)']]
            .map(([x, f, t], i) => `<g class="tl-p" style="--i:${i}" data-tip="${['<b>26/08</b>Primer acceso registrado en el portal: inicio del historial', '<b>24–25/09</b>Las sesiones diarias se quintuplican y el consumo medio cae de ~100 a 30 MB: cambio de registro', '<b>19–25/10</b>Semana base de todas las cifras y metas', '<b>27/10 15:36</b>Corte del dump: el día queda parcial'][i]}"><circle cx="${x}" cy="60" r="${i === 1 ? 11 : 8}" class="${i === 1 ? 'tl-cut' : ''}"/><text x="${x}" y="30" text-anchor="${i === 0 ? 'start' : i === 3 ? 'end' : 'middle'}" class="tl-f">${f}</text><text x="${x}" y="100" text-anchor="${i === 0 ? 'start' : i === 3 ? 'end' : 'middle'}" class="tl-tx">${t}</text></g>`).join('')}
          <text x="760" y="124" text-anchor="middle" class="tl-cmp">comparable desde el 25/09</text>
        </svg>
        <div class="p10">
          <div class="cober" ${rv(4)}>
            <h3 class="lam-h">Cobertura de los datos</h3>
            ${[['Impresiones con cuenta', 100 - C4.anon_pct, 'alcance identificado'], ['Sesiones con línea', W.cobertura_linea, 'atribución parcial'], ['Sesiones con parada', W.cobertura_parada, 'atribución parcial'], ['Usuarios con perfil', W.cobertura_perfil, 'muestra, no total']]
              .map(([t, v, s], i) => `<div class="cb" style="--w:${v}%;--i:${i}"><span>${t}</span><div><i></i></div><b>${pct(v, v % 1 ? 1 : 0)}</b><small>${s}</small></div>`).join('')}
          </div>
          <ul class="senales" ${rv(5)}>
            <li><b>Zona horaria verificada:</b> con −3 h coinciden ${S.tz_coinciden} de ${S.tz_dias} días; sin ajuste, ${S.tz_sin_ajuste}.</li>
            <li><b>Denominador cero</b> = «no calculable», nunca 0 %.</li>
            <li><b>Pendientes del negocio:</b> cuentas de prueba y responsables, antes del 02/11.</li>
            <li><b>Metas:</b> propuestas, no pronósticos.</li>
          </ul>
        </div>`,
      init(root, api) {
        api.later(() => root.querySelector('.timeline').classList.add('go'), api.ms(150));
        api.later(() => $$('.cb', root).forEach((c) => c.classList.add('go')), api.ms(600));
      },
      notas: 'Esta es la lámina de autocrítica. Cada límite está medido y declarado en el tablero. Lo más importante: el registro WiFi cambió el 24–25/09, por eso todas las comparaciones arrancan el 25/09.'
    },
    /* ----------------------------------------------------------- 11 */
    {
      codigo: 'PARADA 11', linea: 'cierre', tema: 'Demo en vivo', icono: 'demo', orador: 'G', dur: 150,
      titulo: 'Demo en vivo del tablero',
      sub: 'El sistema funcionando sobre los datos reales, en ambiente local.',
      evidencia: 'web/ · output/',
      html: () => `
        <div class="p11">
          <ol class="guion">
            ${[['Resumen', 'los KPI con su estado frente a la meta'], ['Objetivos y metas', 'editar una meta en vivo y restablecerla'], ['Publicidad', `filtrar 15f898e1: el acceso no cambia, el alcance baja a ${int(FL.reach)}`], ['Audiencia a bordo', 'mapa de paradas, mapa de calor y líneas'], ['Calidad de datos', 'cobertura y procedencia'], ['Guardar informe', 'HTML autónomo que funciona sin servidor']]
              .map(([t, d], i) => `<li ${rv(i)}><b>${t}</b><span>${d}</span></li>`).join('')}
          </ol>
          <div class="demo-actions" ${rv(6)}>
            <a class="btn-demo" href="http://127.0.0.1:8080" target="_blank" rel="noopener">Abrir el tablero</a>
            <button type="button" class="btn-sec" data-backup>Ver respaldo <kbd>B</kbd></button>
            <p class="lam-note">Antes de empezar: <code>npm run dev</code> corriendo, tema claro y zoom al 100 %.</p>
          </div>
        </div>`,
      notas: 'Resumen → Objetivos y metas → Publicidad (filtro 15f898e1) → Audiencia a bordo → Calidad de datos → Guardar informe. Si falla el servidor, B abre las capturas.'
    },
    /* ----------------------------------------------------------- 12 */
    {
      codigo: 'PARADA 12', linea: 'cierre', tema: 'Recomendaciones', icono: 'ruta', orador: 'F', dur: 60,
      titulo: 'Recomendaciones de consultoría',
      sub: 'Cada recomendación se ata a un KPI y a una decisión.',
      evidencia: 'docs/KPI.md (Decisión de cada KPI)',
      html: () => `
        <ol class="recos">
          ${[['o3', 'KPI 7', 'Llevar al portal a la audiencia que ya viaja conectada', `${pct(K.penetration, 0)} → ${pct(M.penetration, 0)}`],
             ['o1', 'KPI 2', 'Fidelizar el portal, no solo el WiFi', `${pct(K.retention, 1)} contra ${pct(K.wifi_retention, 1)}`],
             ['o2', 'KPI 4', 'Reasignar la pauta al creativo con mejor respuesta y probar A/B', `${pct(CR[0].ctr, 2)} contra ${pct(CR[2].ctr, 2)}`],
             ['o3', 'KPI 5', 'Programar la pauta donde está la audiencia', `mediodía hábil · líneas ${D.lineas_top.slice(0, 3).map((l) => l.linea).join(', ')}`],
             ['medicion', 'Datos', 'Gobierno del dato: cuentas de prueba y responsables', 'antes del 02/11']]
            .map(([ln, k, t, d], i) => `<li data-rv style="--i:${i};--c:${LINEAS[ln].color}" data-goto="${{ 'KPI 7': 6, 'KPI 2': 4, 'KPI 4': 5, 'KPI 5': 6, 'Datos': 9 }[k]}" role="link" tabindex="0" data-tip="Clic: ver la evidencia en la parada ${String({ 'KPI 7': 6, 'KPI 2': 4, 'KPI 4': 5, 'KPI 5': 6, 'Datos': 9 }[k] + 1).padStart(2, '0')}"><span class="rk">${k}</span><b>${t}</b><small>${d}</small></li>`).join('')}
        </ol>
        <div class="roadmap" aria-label="Hoja de ruta: 8 semanas, del 02/11 al 27/12/2026">
          ${Array.from({ length: 9 }, (_, i) => `<div class="rm${i === 0 ? ' rm0' : ''}" style="--i:${i}"><b>S${i}</b><small>${i === 0 ? 'acuerdos · 26/10' : i === 8 ? 'cierre · 27/12' : SEM[i]}</small></div>`).join('')}
        </div>`,
      init(root, api) {
        $$('.rm', root).forEach((r, i) => api.later(() => r.classList.add('go'), api.ms(900 + i * 110)));
      },
      notas: 'Cinco recomendaciones, cada una atada a un KPI. Semana 0, del 26/10 al 01/11: acuerdo de responsables y de cuentas de prueba. Semanas 1 a 8, del 02/11 al 27/12/2026: seguimiento semanal en el tablero, y el 27/12 se evalúa cada meta. Pronosticar recién cuando haya más historial comparable.'
    }
  ];

  window.INFI_CONTENIDO = { LAMINAS, LINEAS, ICONOS, FICHAS, fmt: { int, dec, pct } };
})();

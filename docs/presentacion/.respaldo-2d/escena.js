/* ==========================================================================
   «El embudo a bordo» — escena SVG sobre el mapa real (coordenadas en metros).
   Objetos: recorrido de la línea 40, paradas reales, colectivo con router,
   ondas WiFi, puntos-pasajero (1 punto = 50 usuarios), portal cautivo,
   tres carteles (los 3 creativos del dump) y la Terminal de control.
   app.js orquesta; este módulo solo dibuja y anima objetos.
   ========================================================================== */
(function () {
  'use strict';

  const svgNS = 'http://www.w3.org/2000/svg';
  const ESCALA = 50; // usuarios por punto-pasajero

  function crear({ svg, canvas, mapa: MAPA, datos: D, tween, ms, fmt }) {
    const $ = (s, r) => (r || document).querySelector(s);
    const el = (tag, attrs, parent, text) => {
      const n = document.createElementNS(svgNS, tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      if (text !== undefined) n.textContent = text;
      if (parent) parent.appendChild(n);
      return n;
    };
    const g = (cls, parent) => el('g', { class: cls }, parent || svg);

    /* Semilla fija: la escena se ve igual en cada ensayo. */
    let seed = 40;
    const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

    /* ------------------------------------------------------------ capas */
    const defs = el('defs', {}, svg);
    defs.innerHTML = `
      <radialGradient id="g-beam" cx="0" cy="0.5" r="1">
        <stop offset="0" stop-color="#fff4cf" stop-opacity="0.32"/>
        <stop offset="1" stop-color="#fff4cf" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="g-glow">
        <stop offset="0" stop-color="#48acf5" stop-opacity="0.45"/>
        <stop offset="1" stop-color="#48acf5" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="g-term">
        <stop offset="0" stop-color="#f3c64f" stop-opacity="0.35"/>
        <stop offset="1" stop-color="#f3c64f" stop-opacity="0"/>
      </radialGradient>`;

    /* Mapa base en <canvas>: miles de calles como Path2D cacheados. Redibujarlas como SVG
       en cada cuadro de cámara bajaba la escena a ~27 fps; en canvas se mantiene fluida. */
    const ESTILO = {
      forest: { fill: '#13261f' }, park: { fill: '#13261f' }, cemetery: { fill: '#13261f' }, water: { fill: '#10263d' },
      river: { stroke: '#1d4a70', w: 3 }, stream: { stroke: '#173a58', w: 1.2 }, runway: { stroke: '#2a3a50', w: 4 },
      rail: { stroke: '#33445a', w: 1, dash: [4, 3] }, tertiary: { stroke: '#1b2a3f', w: 1 }, secondary: { stroke: '#22344d', w: 1.3 },
      primary: { stroke: '#2c4462', w: 1.8 }, major: { stroke: '#3a5c84', w: 2.6 }
    };
    const ORDEN = ['forest', 'park', 'cemetery', 'water', 'river', 'stream', 'runway', 'rail', 'tertiary', 'secondary', 'primary', 'major'];
    /* Cada trazo se asigna a una celda de una grilla de 2 km por su caja; al dibujar,
       solo se recorren las celdas visibles (las vistas cercanas tocan pocas). */
    const CELDA = 2000;
    const caja = (d) => {
      const n = d.match(/-?\d+/g).map(Number);
      let x = n[0], y = n[1], x0 = x, x1 = x, y0 = y, y1 = y;
      for (let i = 2; i + 1 < n.length; i += 2) {
        x += n[i]; y += n[i + 1];
        if (x < x0) x0 = x; else if (x > x1) x1 = x;
        if (y < y0) y0 = y; else if (y > y1) y1 = y;
      }
      return [x0, y0, x1, y1];
    };
    const capas = ORDEN.filter((c) => MAPA.capas[c]).map((c) => {
      const celdas = new Map();
      for (const d of MAPA.capas[c]) {
        const [x0, y0, x1, y1] = caja(d);
        const key = Math.floor((x0 + x1) / 2 / CELDA) + ',' + Math.floor((y0 + y1) / 2 / CELDA);
        let e = celdas.get(key);
        if (!e) { e = { d: [], b: [x0, y0, x1, y1] }; celdas.set(key, e); }
        e.d.push(d);
        e.b = [Math.min(e.b[0], x0), Math.min(e.b[1], y0), Math.max(e.b[2], x1), Math.max(e.b[3], y1)];
      }
      return { c, s: ESTILO[c], celdas: Array.from(celdas.values()).map((e) => ({ p: new Path2D(e.d.join('')), b: e.b })) };
    });
    const ctx = canvas.getContext('2d', { alpha: false });
    let dpr = 1;
    function resizeCanvas() {
      dpr = 1; // líneas finas: 1× alcanza en proyector y mantiene la escena fluida
      const r = canvas.getBoundingClientRect();
      // getBoundingClientRect incluye la inclinación 3D; usamos el tamaño de layout.
      const w = canvas.offsetWidth || r.width, h = canvas.offsetHeight || r.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    /* Misma proyección que el viewBox del SVG con preserveAspectRatio="xMidYMid slice". */
    function drawBase(cam) {
      const W = canvas.width, H = canvas.height;
      if (!W || !H) return;
      const k = Math.max(W / cam.w, H / cam.h);
      const tx = (W - cam.w * k) / 2 - cam.x * k, ty = (H - cam.h * k) / 2 - cam.y * k;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#0c1422';
      ctx.fillRect(0, 0, W, H);
      ctx.setTransform(k, 0, 0, k, tx, ty);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // Rectángulo visible en metros (con margen para la inclinación 3D).
      const mx = cam.w * 0.35, my = cam.h * 0.6;
      const vx0 = -tx / k - mx, vy0 = -ty / k - my, vx1 = (W - tx) / k + mx, vy1 = (H - ty) / k + my;
      const lejos = cam.w > 12000; // vista general: las calles terciarias no se distinguen
      for (const { c, s, celdas } of capas) {
        if (lejos && c === 'tertiary') continue;
        if (s.fill) ctx.fillStyle = s.fill;
        else {
          ctx.strokeStyle = s.stroke;
          ctx.lineWidth = (s.w * dpr) / k;
          ctx.setLineDash(s.dash ? s.dash.map((d) => (d * dpr) / k) : []);
        }
        for (const { p, b } of celdas) {
          if (b[2] < vx0 || b[0] > vx1 || b[3] < vy0 || b[1] > vy1) continue;
          if (s.fill) ctx.fill(p); else ctx.stroke(p);
        }
      }
      ctx.setLineDash([]);
    }
    resizeCanvas();

    const routeG = g('map-route');
    el('path', { d: MAPA.ruta.d, class: 'route-under' }, routeG);
    const routeDone = el('path', { d: MAPA.ruta.d, class: 'route-done' }, routeG);
    const routePath = el('path', { d: MAPA.ruta.d, class: 'route-line' }, routeG);
    const routeLen = routePath.getTotalLength();
    routeDone.style.strokeDasharray = `${routeLen} ${routeLen}`;
    routeDone.style.strokeDashoffset = routeLen;

    const pointAt = (t) => routePath.getPointAtLength(Math.max(0, Math.min(1, t)) * routeLen);
    const angleAt = (t) => {
      const L = t * routeLen;
      const a = routePath.getPointAtLength(Math.max(0, L - 60));
      const b = routePath.getPointAtLength(Math.min(routeLen, L + 60));
      return Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    };

    /* Paradas reales sobre el recorrido (tamaño ∝ √sesiones de la semana base). */
    const stopsG = g('map-stops');
    const maxS = Math.max(...MAPA.paradas_linea.map((s) => s.s), 1);
    const paradas = MAPA.paradas_linea.filter((s) => s.s > 0).sort((a, b) => a.t - b.t);
    const stopEls = paradas.map((s) => el('circle', { cx: s.x, cy: s.y, r: (16 + 60 * Math.sqrt(s.s / maxS)).toFixed(0), class: 'stop' }, stopsG));
    let pasadas = 0;

    /* Rótulos del mapa (en metros: se leen a la escala de cada vista). */
    const labels = g('map-labels');
    el('circle', { cx: MAPA.punta.x, cy: MAPA.punta.y, r: 90, class: 'punta' }, labels);
    el('text', { x: MAPA.punta.x - 160, y: MAPA.punta.y + 40, class: 'lbl lbl-punta', 'text-anchor': 'end' }, labels, 'PUNTA DE LÍNEA');
    el('text', { x: MAPA.punta.x - 160, y: MAPA.punta.y + 250, class: 'lbl lbl-sub', 'text-anchor': 'end' }, labels, 'Línea 40 · ida');
    const centro = pointAt(0.5);
    el('text', { x: centro.x - 600, y: centro.y + 700, class: 'lbl lbl-zona', 'text-anchor': 'middle' }, labels, 'CENTRO');

    /* ---------------------------------------------- Terminal de control */
    const E = { x: MAPA.terminal.x, y: MAPA.terminal.y };
    const term = g('terminal');
    term.setAttribute('transform', `translate(${E.x} ${E.y - 700})`);
    term.innerHTML = `
      <circle r="1400" fill="url(#g-term)" class="term-glow"/>
      <rect x="-900" y="-380" width="1800" height="640" rx="60" class="term-roof"/>
      <g class="term-andenes">${Array.from({ length: 12 }, (_, i) => `<rect x="${-820 + i * 138}" y="-300" width="96" height="480" rx="18" class="anden" data-i="${i}"/><text x="${-772 + i * 138}" y="240" text-anchor="middle" class="anden-n">${String(i + 1).padStart(2, '0')}</text>`).join('')}</g>
      <rect x="-880" y="-660" width="1760" height="230" rx="30" class="term-board"/>
      <text x="0" y="-505" class="lbl term-lbl" text-anchor="middle">TERMINAL DE CONTROL</text>`;
    const andenes = Array.from(term.querySelectorAll('.anden'));

    /* ------------------------------------------- Destino (tramo final) */
    /* Tramo ilustrativo: la Terminal es metafórica, el destino también. */
    const DEST = { x: E.x + 1700, y: E.y - 1500 };
    const extD = `M${E.x} ${E.y}C${E.x + 700} ${E.y + 150} ${E.x + 1500} ${E.y - 500} ${DEST.x} ${DEST.y}`;
    const destG = g('destino-g');
    el('path', { d: extD, class: 'route-ext' }, destG);
    const extDone = el('path', { d: extD, class: 'route-ext-done' }, destG);
    const extLen = extDone.getTotalLength();
    extDone.style.strokeDasharray = `${extLen} ${extLen}`;
    extDone.style.strokeDashoffset = extLen;
    const flag = g('dest-flag', destG);
    flag.setAttribute('transform', `translate(${DEST.x} ${DEST.y})`);
    flag.innerHTML = `
      <circle r="120" class="df-ring"/>
      <circle r="60" class="df-dot"/>
      <line x1="0" y1="0" x2="0" y2="-560" class="df-pole"/>
      <rect x="0" y="-560" width="900" height="260" rx="30" class="df-board"/>
      <text x="80" y="-395" class="lbl df-t">DESTINO</text>`;

    /* ------------------------------------------------------- Portal */
    const PORTAL = { x: 300, y: -1350 };
    const portal = g('portal');
    portal.setAttribute('transform', `translate(${PORTAL.x} ${PORTAL.y})`);
    portal.innerHTML = `
      <rect x="-380" y="-700" width="760" height="1400" rx="120" class="ph-shell"/>
      <rect x="-320" y="-600" width="640" height="1200" rx="50" class="ph-screen"/>
      <rect x="-70" y="-660" width="140" height="26" rx="13" class="ph-speaker"/>
      <text x="-270" y="-545" class="lbl ph-status">12:47</text>
      <path d="M210 -560a70 70 0 0 1 90 0M228 -540a40 40 0 0 1 54 0" class="ph-wifi"/>
      <circle cx="255" cy="-522" r="8" class="ph-wifi-dot"/>
      <text x="0" y="-405" class="lbl ph-title" text-anchor="middle">Portal BusDigital</text>
      <text x="0" y="-300" class="lbl ph-sub" text-anchor="middle">Ingresá para navegar</text>
      <rect x="-210" y="-210" width="420" height="600" rx="24" class="ph-door-frame"/>
      <rect x="-200" y="-200" width="400" height="580" rx="20" class="ph-door"/>
      <circle cx="130" cy="100" r="18" class="ph-knob"/>
      <text x="0" y="-100" class="lbl ph-enter" text-anchor="middle">Ingresar</text>
      <text x="0" y="520" class="lbl ph-count" text-anchor="middle"></text>`;
    const portalCount = portal.querySelector('.ph-count');
    const DOOR = { x: PORTAL.x, y: PORTAL.y + 90 };

    /* ----------------------------------------------------- Carteles */
    const cartG = g('carteles');
    const ladoX = 2280;
    const maxCtr = Math.max(...D.creativos.map((c) => c.ctr));
    const CARTELES = D.creativos.map((c, i) => {
      /* Fila de vía pública junto a la línea; el mejor creativo, más cerca del recorrido. */
      const y = -3800;
      const x = ladoX - 1150 - i * 1700;
      const n = g('cartel', cartG);
      n.setAttribute('transform', `translate(${x} ${y})`);
      const w = 1500;
      n.innerHTML = `
        <line x1="-300" y1="330" x2="-300" y2="430" class="c-post"/>
        <line x1="300" y1="330" x2="300" y2="430" class="c-post"/>
        <rect x="${-w / 2}" y="-330" width="${w}" height="660" rx="40" class="c-board"/>
        <text x="${-w / 2 + 90}" y="-170" class="lbl c-id">${c.id}</text>
        <text x="${-w / 2 + 90}" y="-50" class="lbl c-name">Creativo · ${c.nombre}</text>
        <rect x="${-w / 2 + 90}" y="30" width="${w - 180}" height="60" rx="30" class="c-track"/>
        <rect x="${-w / 2 + 90}" y="30" width="0" height="60" rx="30" class="c-bar" data-w="${((w - 180) * c.ctr / maxCtr).toFixed(0)}"/>
        <text x="${-w / 2 + 90}" y="240" class="lbl c-ctr"></text>`;
      return { n, x, y, c, bar: n.querySelector('.c-bar'), ctr: n.querySelector('.c-ctr') };
    });

    /* ---------------------------------------------- Puntos-pasajero */
    const paxG = g('pax');
    const N = Math.round(D.kpi.wifi_users / ESCALA);
    const NPORTAL = Math.round(D.kpi.active / ESCALA);
    const totalS = paradas.reduce((a, s) => a + s.s, 0);
    const pick = () => { let r = rnd() * totalS; for (const s of paradas) { r -= s.s; if (r <= 0) return s; } return paradas[paradas.length - 1]; };
    const pax = Array.from({ length: N }, () => {
      const s = pick();
      const a = rnd() * Math.PI * 2;
      const d = 60 + rnd() * 160;
      const p = { x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d, t: s.t };
      p.home = { x: p.x, y: p.y };
      p.el = el('circle', { cx: p.x.toFixed(0), cy: p.y.toFixed(0), r: 46, class: 'px' }, paxG);
      return p;
    });
    // Quiénes llegan al portal: preferimos los de paradas ya recorridas, mezclados.
    const orden = pax.map((p, i) => [p.t + rnd() * 0.5, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const alPortal = new Set(orden.slice(0, NPORTAL));
    const clicsPor = D.creativos.map((c) => Math.round(c.clicks / ESCALA));

    const movePax = (p, x, y) => { p.x = x; p.y = y; p.el.setAttribute('cx', x.toFixed(0)); p.el.setAttribute('cy', y.toFixed(0)); };
    function flyPax(list, target, dur, tok, stagger) {
      return Promise.all(list.map((p, i) => {
        const from = { x: p.x, y: p.y };
        const to = typeof target === 'function' ? target(p, i) : target;
        const mid = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 600 };
        const wait = ms(stagger || 0) * i;
        return new Promise((res) => setTimeout(res, wait)).then(() => tween(ms(dur), (k) => {
          const u = 1 - k;
          movePax(p, u * u * from.x + 2 * u * k * mid.x + k * k * to.x, u * u * from.y + 2 * u * k * mid.y + k * k * to.y);
        }, tok));
      }));
    }

    /* ------------------------------------------------------- Colectivo */
    const waves = g('waves');
    waves.innerHTML = `<circle r="900" fill="url(#g-glow)" class="wv-glow"/>${[0, 1, 2].map((i) => `<circle r="60" class="wv" style="animation-delay:${i * 0.6}s"/>`).join('')}`;
    const bus = g('bus');
    bus.innerHTML = `
      <circle r="300" class="bus-hit"/>
      <polygon points="160,-40 900,-230 900,230 160,40" fill="url(#g-beam)" class="bus-beam"/>
      <g transform="scale(22)">
        <rect x="-5.5" y="-1.0" width="12" height="2.6" rx="0.7" class="bus-shadow"/>
        <!-- ruedas: asoman bajo la carrocería -->
        <rect x="-4.3" y="-1.48" width="1.3" height="0.3" rx="0.12" class="bus-wheel"/>
        <rect x="-4.3" y="1.18" width="1.3" height="0.3" rx="0.12" class="bus-wheel"/>
        <rect x="3.0" y="-1.48" width="1.3" height="0.3" rx="0.12" class="bus-wheel"/>
        <rect x="3.0" y="1.18" width="1.3" height="0.3" rx="0.12" class="bus-wheel"/>
        <!-- carrocería con frente redondeado -->
        <path d="M-6 -0.8Q-6 -1.3 -5.5 -1.3H5.3Q6.1 -1.3 6.1 -0.5V0.5Q6.1 1.3 5.3 1.3H-5.5Q-6 1.3 -6 0.8Z" class="bus-shell"/>
        <!-- techo y ventanillas laterales por paños -->
        <rect x="-5.6" y="-0.86" width="10.4" height="1.72" rx="0.3" class="bus-roof"/>
        ${Array.from({ length: 7 }, (_, i) => `<rect x="${(-5.5 + i * 1.45).toFixed(2)}" y="-1.24" width="1.3" height="0.3" rx="0.06" class="bus-win"/><rect x="${(-5.5 + i * 1.45).toFixed(2)}" y="0.94" width="1.3" height="0.3" rx="0.06" class="bus-win"/>`).join('')}
        <path d="M5.05 -1.12Q5.95 -1.1 5.95 -0.4V0.4Q5.95 1.1 5.05 1.12Z" class="bus-glass"/>
        <rect x="5.0" y="-1.55" width="0.35" height="0.22" rx="0.08" class="bus-mirror"/>
        <rect x="5.0" y="1.33" width="0.35" height="0.22" rx="0.08" class="bus-mirror"/>
        <!-- equipos de techo: dos aires y el router con su LED -->
        <rect x="-4.9" y="-0.6" width="1.9" height="1.2" rx="0.18" class="bus-ac"/>
        <path d="M-4.6 -0.3h1.3M-4.6 0h1.3M-4.6 0.3h1.3" class="bus-grill"/>
        <rect x="1.4" y="-0.6" width="1.9" height="1.2" rx="0.18" class="bus-ac"/>
        <path d="M1.7 -0.3h1.3M1.7 0h1.3M1.7 0.3h1.3" class="bus-grill"/>
        <rect x="-1.25" y="-0.5" width="2.1" height="1" rx="0.2" class="bus-router"/>
        <path d="M-0.95 -0.2h1.1M-0.95 0.05h1.1" class="bus-grill"/>
        <circle cx="0.55" cy="0.22" r="0.17" class="bus-led"/>
        <rect x="-2.6" y="-0.35" width="0.9" height="0.7" rx="0.12" class="bus-hatch"/>
        <!-- luces -->
        <circle cx="5.98" cy="-0.95" r="0.17" class="bus-light"/>
        <circle cx="5.98" cy="0.95" r="0.17" class="bus-light"/>
        <rect x="-6.02" y="-1.1" width="0.12" height="0.45" rx="0.05" class="bus-tail"/>
        <rect x="-6.02" y="0.65" width="0.12" height="0.45" rx="0.05" class="bus-tail"/>
        <text x="-5.2" y="0.35" class="bus-num" transform="rotate(90 -5.2 0)">40</text>
      </g>
      <circle cx="-4" cy="0" r="80" class="router-ring"/>`;

    let busT = 0;
    let enDestino = false;
    function placeBus(t) {
      busT = Math.max(0, Math.min(1, t));
      const p = pointAt(busT);
      bus.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${angleAt(busT).toFixed(1)})`);
      waves.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      routeDone.style.strokeDashoffset = (routeLen * (1 - busT)).toFixed(1);
      while (pasadas < paradas.length && paradas[pasadas].t <= busT) stopEls[pasadas++].classList.add('passed');
      while (pasadas > 0 && paradas[pasadas - 1].t > busT) stopEls[--pasadas].classList.remove('passed');
      return p;
    }
    const driveBus = (to, dur, tok, onFrame) => {
      const from = busT;
      return tween(ms(dur), (k) => { const p = placeBus(from + (to - from) * k); if (onFrame) onFrame(p); }, tok);
    };

    /* ------------------------------------------------------- Vistas */
    const ASP = 9 / 16;
    const at = (x, y, w, fx, fy) => ({ x: x - (fx ?? 0.5) * w, y: y - (fy ?? 0.5) * w * ASP, w, h: w * ASP });
    const [vx, vy, vw, vh] = MAPA.viewBox;
    const VIEWS = {
      portada: (fx) => at(MAPA.punta.x, MAPA.punta.y, 9000, fx ?? 0.66, 0.4),
      bus: (w, fx, fy) => { const p = pointAt(busT); return at(p.x, p.y, w, fx, fy); },
      red: () => at(-1800, -2300, 16500, 0.5, 0.52),
      portal: () => at((PORTAL.x + pointAt(0.56).x) / 2, (PORTAL.y + pointAt(0.56).y) / 2, 7000, 0.5, 0.5),
      carteles: () => at(300, -3600, 9000, 0.5, 0.5),
      terminal: () => at(E.x - 600, E.y - 300, 7000, 0.5, 0.55),
      destino: () => at(DEST.x, DEST.y, 7600, 0.76, 0.3),
      todo: () => at(-900, -3150, 14200)
    };

    /* ----------------------------------------------- Estados de escena */
    const set = (node, cls, on) => node.classList.toggle(cls, !!on);
    const api = {
      ESCALA, N, NPORTAL,
      routeLen, pointAt, placeBus, driveBus, VIEWS, drawBase, resizeCanvas,
      get busT() { return busT; },
      portalPt: DOOR, carteles: CARTELES, pax, andenes, busEl: bus, portalEl: portal,

      /* Estado instantáneo de cada etapa (para saltos, reducido y retrocesos). */
      reset() {
        set(svg, 'wifi-on', false); set(svg, 'show-pax', false); set(svg, 'show-portal', false);
        set(svg, 'show-ads', false); set(svg, 'show-term', false); set(svg, 'door-open', false);
        pax.forEach((p) => { movePax(p, p.home.x, p.home.y); p.el.setAttribute('class', 'px'); });
        CARTELES.forEach((c) => { c.bar.setAttribute('width', 0); c.ctr.textContent = ''; set(c.n, 'lit', false); });
        portalCount.textContent = '';
        andenes.forEach((a) => a.classList.remove('lit'));
      },
      wifi(on) { set(svg, 'wifi-on', on); },
      async paxIn(tok, dur) {
        set(svg, 'show-pax', true);
        const lista = pax.slice().sort((a, b) => a.t - b.t);
        const paso = Math.max(1, Math.round(lista.length / 40));
        await tween(ms(dur || 1800), (k) => {
          const n = Math.floor(k * lista.length);
          for (let i = 0; i < n; i += 1) lista[i].el.classList.add('on');
        }, tok, (t) => t);
        lista.forEach((p) => p.el.classList.add('on'));
        return paso;
      },
      async alPortal(tok, dur) {
        set(svg, 'show-portal', true);
        set(svg, 'door-open', true);
        pax.forEach((p, i) => { if (!alPortal.has(i)) p.el.classList.add('stay'); });
        const van = pax.filter((p, i) => alPortal.has(i));
        let k = 0;
        await flyPax(van, () => {
          const a = (k++ / van.length) * Math.PI * 2;
          const r = 60 + (k % 3) * 70;
          return { x: DOOR.x + Math.cos(a) * r, y: DOOR.y + Math.sin(a) * r * 1.6 };
        }, dur || 1600, tok, 18);
        van.forEach((p) => p.el.classList.add('in-portal'));
        portalCount.textContent = fmt.int(D.kpi.active) + ' cuentas';
      },
      async anuncios(tok, dur) {
        set(svg, 'show-ads', true);
        const van = pax.filter((p) => p.el.classList.contains('in-portal'));
        const porCartel = Math.ceil(van.length / CARTELES.length);
        await flyPax(van, (p, i) => {
          const c = CARTELES[Math.floor(i / porCartel)] || CARTELES[CARTELES.length - 1];
          const j = i % porCartel;
          return { x: c.x - 600 + (j % 7) * 200, y: c.y + 470 + Math.floor(j / 7) * 160 };
        }, dur || 1500, tok, 14);
        CARTELES.forEach((c, i) => {
          set(c.n, 'lit', true);
          c.ctr.textContent = 'CTR ' + fmt.pct(c.c.ctr, 2);
          tween(ms(900), (k) => c.bar.setAttribute('width', (Number(c.bar.dataset.w) * k).toFixed(0)), tok);
          van.slice(i * porCartel, i * porCartel + clicsPor[i]).forEach((p) => p.el.classList.add('click'));
        });
      },
      terminal(on) { set(svg, 'show-term', on); if (on) set(svg, 'wifi-on', false); },

      /* Cierre: el colectivo sale de la Terminal hacia la parada DESTINO. */
      destinoPt: DEST,
      async irAlDestino(tok, dur) {
        enDestino = true;
        await tween(ms(dur || 2200), (k) => {
          const L = k * extLen;
          const p = extDone.getPointAtLength(L);
          const a = extDone.getPointAtLength(Math.max(0, L - 60));
          const b = extDone.getPointAtLength(Math.min(extLen, L + 60));
          bus.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI).toFixed(1)})`);
          extDone.style.strokeDashoffset = (extLen * (1 - k)).toFixed(1);
        }, tok);
        set(svg, 'at-dest', true);
      },
      salirDestino() {
        if (!enDestino) return;
        enDestino = false;
        extDone.style.strokeDashoffset = extLen;
        set(svg, 'at-dest', false);
        placeBus(busT);
      },
      encenderAnden(i) { andenes.forEach((a, j) => a.classList.toggle('lit', j === i)); },
      /* Vista cercana de un andén: la cámara «entra» a la lámina por su andén. */
      vistaAnden(i) { return at(E.x - 772 + i * 138, E.y - 820, 2600, 0.5, 0.5); },

      /* Aplica de una vez el estado acumulado hasta la etapa `n` (0 = portada … 5 = terminal). */
      estado(n) {
        api.reset();
        if (n >= 2) { api.wifi(true); set(svg, 'show-pax', true); pax.forEach((p) => p.el.classList.add('on')); }
        if (n >= 3) {
          set(svg, 'show-portal', true); set(svg, 'door-open', true);
          let k = 0;
          pax.forEach((p, i) => {
            if (!alPortal.has(i)) { p.el.classList.add('stay'); return; }
            const a = (k++ / NPORTAL) * Math.PI * 2;
            movePax(p, DOOR.x + Math.cos(a) * 120, DOOR.y + Math.sin(a) * 190);
            p.el.classList.add('in-portal');
          });
          portalCount.textContent = fmt.int(D.kpi.active) + ' cuentas';
        }
        if (n >= 4) {
          set(svg, 'show-ads', true);
          const van = pax.filter((p) => p.el.classList.contains('in-portal'));
          const porCartel = Math.ceil(van.length / CARTELES.length);
          van.forEach((p, i) => {
            const ci = Math.min(CARTELES.length - 1, Math.floor(i / porCartel));
            const c = CARTELES[ci];
            const j = i % porCartel;
            movePax(p, c.x - 600 + (j % 7) * 200, c.y + 470 + Math.floor(j / 7) * 160);
            if (j < clicsPor[ci]) p.el.classList.add('click');
          });
          CARTELES.forEach((c) => { set(c.n, 'lit', true); c.bar.setAttribute('width', c.bar.dataset.w); c.ctr.textContent = 'CTR ' + fmt.pct(c.c.ctr, 2); });
        }
        if (n >= 5) api.terminal(true);
      }
    };
    return api;
  }

  window.INFI_ESCENA = { crear };
})();

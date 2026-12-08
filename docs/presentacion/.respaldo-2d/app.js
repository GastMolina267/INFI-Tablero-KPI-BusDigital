/* ==========================================================================
   «El embudo a bordo» — motor de la presentación.
   Estados: portada → maniobra (0..3) → terminal ⇄ lamina → destino.
   Enter siempre completa o avanza; S salta a la Terminal; Esc vuelve a ella.
   Motor portado de PEF Final: tween con promesas, runToken para cancelar,
   ms() en cero con movimiento reducido, cámara por viewBox, sfx con Web Audio.
   ========================================================================== */
(function () {
  'use strict';

  const D = window.INFI_DATOS;
  const MAPA = window.INFI_MAPA;
  const C = window.INFI_CONTENIDO;
  const LAMINAS = C.LAMINAS;
  const { int, dec, pct } = C.fmt;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const html = document.documentElement;
  const body = document.body;
  const svgNS = 'http://www.w3.org/2000/svg';
  const params = new URLSearchParams(location.search);
  if (params.get('lite') === '1') html.classList.add('lite');

  /* ------------------------------------------------------------------------
     Movimiento
     ------------------------------------------------------------------------ */
  const MOTION_KEY = 'infi-force-motion';
  try { if (sessionStorage.getItem(MOTION_KEY) === '1') html.classList.add('force-motion'); } catch (e) { /* sin almacenamiento */ }
  const reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const motionOn = () => !reduceMq.matches || html.classList.contains('force-motion');
  const ms = (x) => (motionOn() ? x : 0);
  const sleep = (t) => new Promise((res) => setTimeout(res, t));
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  let runToken = 0;
  const alive = (tok) => tok === runToken;

  function tween(dur, fn, tok, easing) {
    const e = easing || easeInOut;
    return new Promise((res) => {
      if (!dur) { fn(1); res(); return; }
      const t0 = performance.now();
      const step = (now) => {
        if (tok !== undefined && !alive(tok)) { res(); return; }
        const t = Math.min(1, Math.max(0, (now - t0) / dur));
        fn(e(t));
        if (t < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }

  /* ------------------------------------------------------------------------
     Sonido sintetizado (Web Audio). Arranca apagado salvo que se active (A).
     ------------------------------------------------------------------------ */
  const sfx = (() => {
    let ctx = null;
    let master = null;
    let on = false;
    try { on = sessionStorage.getItem('infi-sound') === '1'; } catch (e) { /* sin almacenamiento */ }
    const init = () => {
      if (ctx) return;
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.gain.value = on ? 0.45 : 0;
        master.connect(ctx.destination);
      } catch (e) { ctx = null; }
    };
    const ok = () => ctx && on && ctx.state !== 'closed';
    const tone = (f, dur, type, vol, f2) => {
      if (!ok()) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(vol || 0.15, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur + 0.02);
    };
    const noise = (dur, vol, f1, f2, q) => {
      if (!ok()) return;
      const t = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = q || 1.2;
      bp.frequency.setValueAtTime(f1, t);
      bp.frequency.exponentialRampToValueAtTime(f2 || f1, t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp); bp.connect(g); g.connect(master);
      src.start(t);
    };
    return {
      init,
      get on() { return on; },
      toggle() {
        on = !on;
        try { sessionStorage.setItem('infi-sound', on ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
        if (master) master.gain.value = on ? 0.45 : 0;
        return on;
      },
      engine() { tone(55, 0.9, 'sawtooth', 0.08, 90); noise(0.6, 0.08, 300, 900); },
      beep() { tone(1320, 0.08, 'sine', 0.1); setTimeout(() => tone(1760, 0.1, 'sine', 0.08), 80); },
      flap() { noise(0.03, 0.05, 2600, 1800, 2); },
      whoosh() { noise(0.35, 0.14, 400, 2400, 0.9); },
      chime() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.08), i * 90)); },
      stamp() { tone(55, 0.4, 'sine', 0.6, 35); noise(0.18, 0.35, 900, 200); },
      bell() { tone(988, 0.6, 'triangle', 0.12); setTimeout(() => tone(784, 0.8, 'triangle', 0.1), 160); }
    };
  })();
  ['pointerdown', 'keydown'].forEach((ev) => addEventListener(ev, () => sfx.init(), { once: true }));

  /* ------------------------------------------------------------------------
     Escena (escena.js) y cámara por viewBox, siempre 16:9
     ------------------------------------------------------------------------ */
  const scene = $('#scene');
  const X = window.INFI_ESCENA.crear({ svg: scene, canvas: $('#map-canvas'), mapa: MAPA, datos: D, tween, ms, fmt: C.fmt });
  const VIEWS = Object.assign({}, X.VIEWS, {
    /* Portada: la punta de línea queda siempre a la derecha del bloque de título,
       en cualquier ancho de pantalla. El SVG ocupa el 112 % del viewport (#tilt inset −6 %). */
    portada: () => {
      const cover = $('.cover');
      const right = cover ? Math.max(...Array.from(cover.children).map((c) => c.getBoundingClientRect().right)) : innerWidth * 0.5;
      const sx = Math.min(0.86 * innerWidth, Math.max(0.6 * innerWidth, right + 300)); // 300 px: rótulo «PUNTA DE LÍNEA»
      const sy = 0.42 * innerHeight;
      // viewBox 16:9 recortado (slice) dentro de #tilt, que mide 112 % del viewport.
      const w = 9000, h = w * 9 / 16;
      const W = innerWidth * 1.12, H = innerHeight * 1.12, L = -0.06 * innerWidth, T = -0.06 * innerHeight;
      const k = Math.max(W / w, H / h);
      const offX = (w - W / k) / 2, offY = (h - H / k) / 2;
      return { x: MAPA.punta.x - offX - (sx - L) / k, y: MAPA.punta.y - offY - (sy - T) / k, w, h };
    }
  });
  $('#map-attr').textContent = MAPA.atribucion + ' · ' + MAPA.aclaracion;
  $('#pax-legend').innerHTML = `<i></i> 1 punto = ${X.ESCALA} usuarios · escala aproximada`;

  const cam = { ...VIEWS.portada() };
  const applyCam = () => {
    scene.setAttribute('viewBox', `${cam.x.toFixed(1)} ${cam.y.toFixed(1)} ${cam.w.toFixed(1)} ${cam.h.toFixed(1)}`);
    X.drawBase(cam);
  };
  const setCam = (v) => { Object.assign(cam, v); applyCam(); };
  function tweenCam(to, dur, tok, easing) {
    const from = { ...cam };
    return tween(ms(dur), (k) => {
      cam.x = from.x + (to.x - from.x) * k;
      cam.y = from.y + (to.y - from.y) * k;
      cam.w = from.w + (to.w - from.w) * k;
      cam.h = from.h + (to.h - from.h) * k;
      applyCam();
    }, tok, easing);
  }
  /* Cámara que sigue al colectivo (lo deja en el tercio izquierdo, mirando hacia adelante). */
  const follow = (w) => () => setCam(VIEWS.bus(w, 0.4, 0.55));

  X.placeBus(0);
  setCam(VIEWS.portada());
  addEventListener('resize', () => {
    X.resizeCanvas();
    if (body.dataset.state === 'portada') setCam(VIEWS.portada()); else applyCam();
  });

  /* ------------------------------------------------------------------------
     Estado general, pasos y consola
     ------------------------------------------------------------------------ */
  let state = 'portada';
  const LAYERS = ['portada', 'maniobra', 'terminal', 'laminas', 'destino'];
  function setState(s, layer) {
    if (s !== 'maniobra' || state !== 'maniobra') soltarInteraccion();
    state = s;
    body.dataset.state = s;
    LAYERS.forEach((id) => { $('#' + id).hidden = id !== (layer || s); });
  }

  const STEP_KEYS = ['salida', 'conexion', 'portal', 'anuncio', 'terminal', 'destino'];
  function setStep(key) {
    const idx = STEP_KEYS.indexOf(key);
    $$('#steps li').forEach((li, i) => {
      li.classList.toggle('on', i === idx);
      li.classList.toggle('done', i < idx);
      if (i === idx) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }

  const consoleEl = $('#console');
  const consoleLines = $('#console-lines');
  function log(text, cls) {
    const p = document.createElement('p');
    p.className = 'c-line ' + (cls || '');
    p.innerHTML = text;
    consoleLines.appendChild(p);
    while (consoleLines.children.length > 6) consoleLines.firstChild.remove();
    sfx.beep();
  }
  async function logs(lines, tok, gap) {
    for (const [t, c] of lines) {
      if (tok !== undefined && !alive(tok)) return;
      log(t, c);
      await sleep(ms(gap || 420));
    }
  }

  /* ------------------------------------------------------------------------
     Maniobras (F2: modo automático; la interacción con mouse llega en F4)
     ------------------------------------------------------------------------ */
  const K = D.kpi;
  const W = D.wifi;
  const S = D.snapshot;
  const fecha = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4);
  const semana = `${D.semana.inicio.slice(8, 10)}–${fecha(D.semana.fin)}`;

  /* Cada maniobra: tramo del recorrido (desde → hasta), cámara de entrada y
     coreografía automática. F4 suma la interacción con mouse sobre esto. */
  const MANIOBRAS = [
    {
      step: 'salida', titulo: 'Salida', desde: 0, hasta: 0.2, orador: 'G',
      hint: 'Mantené presionado el arranque, o Enter.',
      contadores: [['Tablas', S.tablas], ['Filas validadas', S.filas]],
      texto: 'Medimos con el dump real de producción, no con datos de ejemplo.',
      fuente: 'metadata de .data/dashboard.sqlite · docs/VERIFICACION.md',
      consola: [
        [`Snapshot PRD ${fecha(S.corte.slice(0, 10))} ${S.corte.slice(11, 16)} · ${S.tablas} tablas · ${int(S.filas)} filas validadas`],
        [`Zona horaria: ${S.zona} (${S.tz_coinciden}/${S.tz_dias} días coinciden con la referencia)`, 'c-ok'],
        [`Semana base: ${semana}`, 'c-key']
      ],
      notas: 'Salimos de la punta de línea de la 40. Todo lo que van a ver sale del dump real de producción del 27/10, validado tabla por tabla.',
      vista: () => VIEWS.bus(3600, 0.42, 0.55),
      async auto(tok) {
        sfx.engine();
        await X.driveBus(this.hasta, 3600, tok, follow(3600));
      }
    },
    {
      step: 'conexion', titulo: 'Conexión', desde: 0.2, hasta: 0.45, orador: 'F',
      hint: 'Hacé clic en el router del techo del colectivo, o Enter.',
      contadores: [['Usuarios WiFi', K.wifi_users], ['Sesiones', W.sesiones], ['GB', W.gb], ['Líneas', W.lineas], ['Paradas de subida', W.paradas]],
      texto: `KPI 5: usuarios WiFi semanales · KPI 6: <b>${pct(K.wifi_retention, 2)}</b> vuelve a conectarse la semana siguiente (${int(K.wifi_returning)} / ${int(K.wifi_previous)}).`,
      fuente: 'radacct → wifi_sessions',
      consola: [
        ['router: ON · radacct escuchando', 'c-ok'],
        [`${int(K.wifi_users)} usuarios · ${int(W.sesiones)} sesiones · ${int(W.gb)} GB`],
        [`pico: ${D.pico.dia.toLowerCase()} ${D.pico.hora} h · ${int(D.pico.sesiones)} sesiones`, 'c-key']
      ],
      notas: 'Este es el tope del embudo: 13.215 usuarios conectados en la semana. Y casi 7 de cada 10 vuelven la semana siguiente.',
      vista: () => VIEWS.bus(2400, 0.45, 0.55),
      async auto(tok) {
        X.wifi(true);
        sfx.bell();
        await sleep(ms(700));
        await X.driveBus(this.hasta, 2600, tok, (p) => {
          const k = (X.busT - this.desde) / (this.hasta - this.desde);
          setCam(VIEWS.bus(2400 + k * 3600, 0.42, 0.55));
        });
        if (!alive(tok)) return;
        body.classList.add('pax-on');
        await Promise.all([tweenCam(VIEWS.red(), 1800, tok), X.paxIn(tok, 2200)]);
      }
    },
    {
      step: 'portal', titulo: 'Portal', desde: 0.45, hasta: 0.56, orador: 'G',
      hint: 'Arrastrá a los pasajeros hacia la puerta del portal, o Enter.',
      contadores: [['Usuarios WiFi', K.wifi_users], ['Cuentas con acceso', K.active]],
      texto: `Penetración <b>${pct(K.penetration, 2)}</b> (meta ${pct(D.metas.penetration, 0)}). Retención WiFi ${pct(K.wifi_retention, 2)} contra retención del portal <b>${pct(K.retention, 2)}</b> (${int(K.returning)} / ${int(K.previous_active)}): vuelven al colectivo, pero no vuelven al portal.`,
      fuente: 'user_login_histories + radacct · identidades distintas: no es conversión persona a persona',
      consola: [
        [`portal cautivo: ${int(K.active)} cuentas con acceso`],
        [`penetración ${pct(K.penetration, 2)} · meta ${pct(D.metas.penetration, 0)}`, 'c-warn'],
        [`retención WiFi ${pct(K.wifi_retention, 2)} · retención portal ${pct(K.retention, 2)}`, 'c-key']
      ],
      notas: 'Este es el hallazgo. Vuelven al colectivo, pero no vuelven al portal. Ojo: comparamos dos sistemas de identidad; no es conversión persona a persona.',
      vista: () => VIEWS.portal(),
      async auto(tok) {
        await X.driveBus(this.hasta, 1400, tok);
        if (!alive(tok)) return;
        sfx.whoosh();
        await X.alPortal(tok, 1700);
      }
    },
    {
      step: 'anuncio', titulo: 'Anuncio', desde: 0.56, hasta: 0.84, orador: 'F',
      hint: 'Tocá un cartel para responder al anuncio, o Enter.',
      contadores: [['Impresiones', K.views], ['Cuentas alcanzadas', K.reach], ['Clics', K.clicks]],
      texto: `CTR <b>${pct(K.ctr, 5)}</b>. Por creativo: ${D.creativos.map((c) => `${c.id} ${pct(c.ctr, 2)}`).join(' · ')}. De ${int(K.wifi_users)} conectados a ${int(K.clicks)} clics.`,
      fuente: 'indicators (views y clicks de la plataforma portal)',
      consola: [
        [`${int(K.views)} impresiones · ${int(K.reach)} cuentas alcanzadas`],
        [`${int(K.clicks)} clics · CTR ${pct(K.ctr, 5)}`, 'c-key'],
        ['llegando a la Terminal de control…', 'c-dim']
      ],
      notas: 'Este es el embudo completo: de 13.215 conectados a 227 clics. Ahora entramos a la Terminal, donde está la defensa formal.',
      vista: () => VIEWS.carteles(),
      async auto(tok) {
        await Promise.all([X.driveBus(this.hasta, 2400, tok), X.anuncios(tok, 1600)]);
        if (!alive(tok)) return;
        sfx.chime();
      }
    }
  ];
  const NOTAS = {
    portada: 'Portada (G, 0:20). Presentar el título y la pregunta de negocio. Enter arranca; S salta a la Terminal.',
    terminal: 'Terminal de control: cada andén es una lámina. → abre la próxima partida; P va al destino.',
    destino: 'Cierre (F y G, 0:40). El colectivo llega al destino. Invitar al tribunal a marcar la nota en el validador (teclas 1–9, 0 = 10) y picar el boleto (Enter): sale con la nota, el embudo y nuestras firmas. R vuelve a la Terminal para las preguntas.'
  };

  let maniobra = -1;
  let mDone = false;
  let mRunning = false;
  let etapa = 0; // etapa de escena ya aplicada (ver X.estado)

  /* ------------------------------------------------------------------------
     Interacción con mouse (una por maniobra). Cada una recibe una señal que
     se aborta al completar o al salir de la maniobra, y llama a `listo()`.
     Enter completa siempre lo mismo en automático.
     ------------------------------------------------------------------------ */
  let mAbort = null;
  function soltarInteraccion() {
    if (mAbort) { mAbort.abort(); mAbort = null; }
  }
  const sobre = (x, y, sel) => {
    const n = document.elementFromPoint(x, y);
    return !!(n && n.closest && n.closest(sel));
  };

  const INTERACCION = {
    /* M1: mantener presionado el arranque (palanca de un colectivo). */
    salida(sig, listo) {
      const hold = $('#hold');
      const DUR = 1100;
      let raf = 0, t0 = 0, ok = false;
      hold.hidden = false;
      hold.classList.remove('ok', 'pressing');
      hold.style.setProperty('--p', 0);
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / DUR);
        hold.style.setProperty('--p', p.toFixed(3));
        if (p >= 1) {
          ok = true;
          hold.classList.add('ok');
          listo('arranque: palanca a fondo · motor en marcha');
          return;
        }
        raf = requestAnimationFrame(tick);
      };
      const down = (e) => {
        if (ok || e.button > 0) return;
        e.preventDefault();
        hold.setPointerCapture(e.pointerId);
        hold.classList.add('pressing');
        t0 = performance.now();
        sfx.flap();
        raf = requestAnimationFrame(tick);
      };
      const up = () => {
        cancelAnimationFrame(raf);
        hold.classList.remove('pressing');
        if (!ok) hold.style.setProperty('--p', 0);
      };
      hold.addEventListener('pointerdown', down, { signal: sig });
      hold.addEventListener('pointerup', up, { signal: sig });
      hold.addEventListener('pointercancel', up, { signal: sig });
      sig.addEventListener('abort', () => {
        cancelAnimationFrame(raf);
        setTimeout(() => { hold.hidden = true; }, ok ? ms(500) : 0);
      });
    },

    /* M2: clic en el router del techo. */
    conexion(sig, listo) {
      scene.classList.add('int-router');
      X.busEl.addEventListener('click', () => listo('clic en el router del techo'), { signal: sig });
      sig.addEventListener('abort', () => scene.classList.remove('int-router'));
    },

    /* M3: arrastrar a los pasajeros (o al colectivo) hasta la puerta del portal. */
    portal(sig, listo) {
      const ghost = $('#drag-ghost');
      $('span', ghost).textContent = `${int(K.wifi_users)} usuarios WiFi`;
      let drag = false;
      scene.classList.add('int-drag');
      const mover = (e) => {
        ghost.style.setProperty('--x', e.clientX + 'px');
        ghost.style.setProperty('--y', e.clientY + 'px');
        X.portalEl.classList.toggle('hot', sobre(e.clientX, e.clientY, '.portal'));
      };
      scene.addEventListener('pointerdown', (e) => {
        if (e.button > 0 || !e.target.closest('.px, .bus')) return;
        e.preventDefault();
        drag = true;
        scene.setPointerCapture(e.pointerId);
        scene.classList.add('dragging');
        ghost.classList.remove('in', 'back');
        ghost.hidden = false;
        mover(e);
        sfx.flap();
      }, { signal: sig });
      scene.addEventListener('pointermove', (e) => { if (drag) mover(e); }, { signal: sig });
      const soltar = (e) => {
        if (!drag) return;
        drag = false;
        scene.classList.remove('dragging');
        const ok = e.type === 'pointerup' && sobre(e.clientX, e.clientY, '.portal');
        X.portalEl.classList.remove('hot');
        ghost.classList.add(ok ? 'in' : 'back');
        setTimeout(() => { ghost.hidden = true; }, ms(320) + 20);
        if (ok) listo('pasajeros en la puerta del portal cautivo');
        else log('fuera del portal: siguen viajando conectados sin entrar', 'c-dim');
      };
      scene.addEventListener('pointerup', soltar, { signal: sig });
      scene.addEventListener('pointercancel', soltar, { signal: sig });
      sig.addEventListener('abort', () => {
        scene.classList.remove('int-drag', 'dragging');
        X.portalEl.classList.remove('hot');
        if (drag) ghost.hidden = true;
      });
    },

    /* M4: tocar un cartel para responder al anuncio. */
    anuncio(sig, listo) {
      scene.classList.add('int-ads');
      X.carteles.forEach((c) => {
        c.n.addEventListener('click', () => {
          c.n.classList.add('tapped');
          listo(`clic en el creativo ${c.c.id} · CTR ${pct(c.c.ctr, 2)}`);
        }, { signal: sig });
      });
      sig.addEventListener('abort', () => scene.classList.remove('int-ads'));
    }
  };

  function armarInteraccion(i) {
    soltarInteraccion();
    mAbort = new AbortController();
    const sig = mAbort.signal;
    const m = MANIOBRAS[i];
    INTERACCION[m.step](sig, (mensaje) => {
      if (sig.aborted || mRunning || mDone || maniobra !== i) return;
      log(mensaje, 'c-ok');
      completarManiobra();
    });
  }

  /* Lleva la escena al estado acumulado de la etapa n, sin animar. */
  function escenaEn(n, t) {
    X.salirDestino();
    if (etapa !== n) { X.estado(n); etapa = n; }
    if (Math.abs(X.busT - t) > 1e-6) X.placeBus(t);
    body.classList.toggle('pax-on', n >= 2 && n <= 4);
  }

  function contadores(list) {
    $('#m-counters').innerHTML = list.map(([k]) => `<div class="cnt"><span class="cnt-v">0</span><span class="cnt-k">${k}</span></div>`).join('');
  }
  function contar(list, dur, tok) {
    const vs = $$('#m-counters .cnt-v');
    return tween(ms(dur), (k) => { list.forEach(([, v], i) => { vs[i].textContent = int(v * k); }); }, tok, easeOut);
  }

  function enterManiobra(i) {
    const tok = ++runToken;
    maniobra = i;
    mDone = false;
    mRunning = false;
    const m = MANIOBRAS[i];
    escenaEn(i, m.desde);
    setState('maniobra');
    setStep(m.step);
    consoleEl.classList.add('show');
    $('#m-panel').classList.remove('done');
    $('#m-title').textContent = m.titulo;
    contadores(m.contadores);
    $('#m-text').innerHTML = '';
    $('#m-source').textContent = '';
    $('#m-hint').textContent = m.hint;
    $('#btn-auto').innerHTML = 'Completar <kbd>Enter</kbd>';
    setNotes(m.notas, `Maniobra ${i + 1} · ${m.titulo} · ${m.orador}`, 'm' + i);
    tweenCam(m.vista(), 1300, tok);
    armarInteraccion(i);
    $('#btn-auto').focus({ preventScroll: true });
  }

  async function completarManiobra() {
    if (mRunning || mDone) return;
    mRunning = true;
    soltarInteraccion();
    const tok = ++runToken;
    const m = MANIOBRAS[maniobra];
    $('#m-hint').textContent = '';
    await Promise.all([m.auto(tok), contar(m.contadores, 2400, tok), logs(m.consola, tok, 650)]);
    if (!alive(tok)) return;
    etapa = maniobra === 0 ? 1 : maniobra + 1;
    $('#m-text').innerHTML = m.texto;
    $('#m-source').textContent = 'Fuente: ' + m.fuente;
    $('#m-panel').classList.add('done');
    $('#btn-auto').innerHTML = (maniobra === MANIOBRAS.length - 1 ? 'Entrar a la Terminal' : 'Siguiente maniobra') + ' <kbd>Enter</kbd>';
    mRunning = false;
    mDone = true;
  }

  function avanzar() {
    if (state === 'portada') { enterManiobra(0); return; }
    if (state !== 'maniobra') return;
    if (!mDone) { completarManiobra(); return; }
    if (maniobra < MANIOBRAS.length - 1) enterManiobra(maniobra + 1);
    else showTerminal(true);
  }

  /* ------------------------------------------------------------------------
     Terminal: tablero de partidas con filas split-flap
     ------------------------------------------------------------------------ */
  const seen = new Set();
  let current = -1;
  const FLAP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·';

  function flapText(node, text, delay) {
    const chars = Array.from(text);
    node.setAttribute('aria-label', text);
    node.innerHTML = chars.map((c) => `<span class="fl${c === ' ' ? ' sp' : ''}" aria-hidden="true">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
    if (!motionOn()) return;
    $$('.fl', node).forEach((s, i) => {
      const final = chars[i];
      if (final === ' ') return;
      let n = 4 + ((i * 7) % 6);
      s.textContent = FLAP[(Math.random() * FLAP.length) | 0];
      s.classList.add('flipping');
      const tick = () => {
        if (!node.isConnected) return;
        if (--n <= 0) { s.textContent = final; s.classList.remove('flipping'); return; }
        s.textContent = FLAP[(Math.random() * FLAP.length) | 0];
        setTimeout(tick, 55);
      };
      setTimeout(tick, delay + i * 18);
    });
  }

  function firstUnseen() {
    for (let i = 0; i < LAMINAS.length; i++) if (!seen.has(i)) return i;
    return -1;
  }

  function renderBoard() {
    const next = firstUnseen();
    const rows = $('#board-rows');
    rows.innerHTML = LAMINAS.map((l, i) => {
      const ln = C.LINEAS[l.linea];
      const estado = seen.has(i) ? 'PARTIÓ' : i === next ? 'EMBARCANDO' : 'A HORARIO';
      const cls = seen.has(i) ? 'is-gone' : i === next ? 'is-next' : '';
      return `<li><button type="button" class="b-row ${cls}" data-i="${i}" style="--lc:${ln.color}">
        <span class="b-anden">${String(i + 1).padStart(2, '0')}</span>
        <span class="b-dest" data-flap="${l.tema.toUpperCase()}"></span>
        <span class="b-linea"><i></i>${ln.nombre}</span>
        <span class="b-estado" data-flap="${estado}"></span>
      </button></li>`;
    }).join('');
    $$('.b-row', rows).forEach((b, i) => {
      b.addEventListener('click', () => entrarAnden(Number(b.dataset.i)));
      flapText($('.b-dest', b), $('.b-dest', b).dataset.flap, ms(80) * i);
      flapText($('.b-estado', b), $('.b-estado', b).dataset.flap, ms(80) * i + ms(200));
    });
    if (motionOn()) { for (let i = 0; i < 6; i++) setTimeout(() => sfx.flap(), i * 120); }
    $('#btn-board-next').disabled = next < 0;
  }

  function showTerminal(fromRitual) {
    const desdeLamina = state === 'lamina';
    runToken++;
    closeSlides();
    setState('terminal');
    setStep('terminal');
    consoleEl.classList.remove('show');
    $('#board-week').textContent = `Semana base ${semana} · Córdoba UTC−3`;
    body.classList.remove('pax-on');
    setNotes(NOTAS.terminal, 'Terminal', null);
    const mostrar = () => {
      body.classList.remove('arriving');
      renderBoard();
      const focusRow = $('.b-row.is-next') || $('.b-row');
      if (focusRow) focusRow.focus({ preventScroll: true });
    };
    if (fromRitual && motionOn()) {
      /* Llegada: el colectivo entra a la Terminal, se encienden los andenes y cae el tablero. */
      const tok = runToken;
      body.classList.add('arriving');
      X.terminal(true);
      etapa = 5;
      Promise.all([X.driveBus(1, 1700, tok), tweenCam(VIEWS.terminal(), 1700, tok)]).then(async () => {
        if (!alive(tok)) return;
        for (let i = 0; i < X.andenes.length; i++) { X.encenderAnden(i); await sleep(45); }
        X.encenderAnden(-1);
        if (alive(tok)) mostrar();
      });
    } else {
      escenaEn(5, 1);
      X.encenderAnden(-1);
      // Al volver de una lámina, la cámara sale del andén hacia el tablero.
      if (desdeLamina && motionOn()) tweenCam(VIEWS.terminal(), 650, runToken); else setCam(VIEWS.terminal());
      mostrar();
    }
  }

  /* Desde la Terminal, la cámara entra al andén de la lámina y recién ahí se abre. */
  let entrando = false;
  async function entrarAnden(i) {
    if (i < 0 || entrando) return;
    if (state !== 'terminal' || !motionOn()) { openSlide(i, 'up'); return; }
    entrando = true;
    const tok = ++runToken;
    body.classList.add('entrando');
    X.encenderAnden(i);
    sfx.whoosh();
    await tweenCam(X.vistaAnden(i), 650, tok);
    entrando = false;
    body.classList.remove('entrando');
    if (alive(tok)) openSlide(i, 'up');
  }

  /* ------------------------------------------------------------------------
     Láminas
     ------------------------------------------------------------------------ */
  const desk = $('#desk');
  let timers = [];
  let rafs = [];
  const api = {
    ms,
    /* later(fn, ms) o later(ms, fn): acepta los dos órdenes. */
    later(a, b) { const [fn, t] = typeof a === 'function' ? [a, b] : [b, a]; const id = setTimeout(fn, t); timers.push(id); return id; },
    raf(fn) {
      const rec = { on: true };
      const lp = (now) => { if (!rec.on) return; fn(now); requestAnimationFrame(lp); };
      requestAnimationFrame(lp);
      rafs.push(rec);
    },
    goTo(i) { openSlide(i, i > current ? 'right' : 'left'); },
    bindGoto(root) {
      $$('[data-goto]', root).forEach((n) => n.addEventListener('click', () => api.goTo(Number(n.dataset.goto))));
    },
    /* Teclas propias de la lámina (Enter, ↑, ↓…). Devolver true consume la tecla. */
    teclas(fn) { slideKeys = fn; },
    sfx: (n) => { if (sfx[n]) sfx[n](); }
  };
  let slideKeys = null;
  const chevron = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const CHEVRON_IZQ = chevron('M15 5l-7 7 7 7');
  const CHEVRON_DER = chevron('M9 5l7 7-7 7');
  function limpiar() {
    timers.forEach(clearTimeout); timers = [];
    rafs.forEach((r) => { r.on = false; }); rafs = [];
    slideKeys = null;
  }

  function openSlide(i, dir) {
    if (i < 0 || i >= LAMINAS.length) return;
    runToken++;
    limpiar();
    const l = LAMINAS[i];
    const ln = C.LINEAS[l.linea];
    const prev = desk.querySelector('.sheet:not(.leave-left):not(.leave-right)');
    if (prev) {
      prev.classList.add(dir === 'left' ? 'leave-right' : 'leave-left');
      setTimeout(() => prev.remove(), ms(420) + 20);
    }
    current = i;
    seen.add(i);
    setState('lamina', 'laminas');
    setStep('terminal');
    const sh = document.createElement('article');
    sh.className = 'sheet enter-' + (dir || 'up');
    sh.style.setProperty('--lc', ln.color);
    sh.setAttribute('aria-labelledby', 'sheet-title-' + i);
    sh.innerHTML = `
      <header class="sheet-head">
        <div class="sheet-badge" title="${ln.nombre}">
          <span class="badge-ico">${C.ICONOS[l.icono]}</span>
          <span class="badge-n">${String(i + 1).padStart(2, '0')}</span>
          <span class="badge-l">${ln.nombre}</span>
        </div>
        <div class="sheet-titles">
          <h2 id="sheet-title-${i}">${l.titulo}</h2>
          <p class="sheet-sub">${l.sub}</p>
        </div>
      </header>
      <div class="sheet-body">${l.html()}</div>
      <footer class="sheet-foot">
        <span class="sheet-ev">Evidencia: <code>${l.evidencia}</code></span>
        <span class="sheet-count">${l.codigo} · ${String(i + 1).padStart(2, '0')} / ${LAMINAS.length}</span>
        <nav class="sheet-nav" aria-label="Láminas">
          <button type="button" class="nav-btn" data-nav="prev" ${i <= 0 ? 'disabled' : ''} aria-label="Lámina anterior">${CHEVRON_IZQ}</button>
          <button type="button" class="nav-btn" data-nav="terminal">Terminal <kbd>Esc</kbd></button>
          <button type="button" class="nav-btn nav-next" data-nav="next">${i >= LAMINAS.length - 1 ? 'Destino' : 'Siguiente'} ${CHEVRON_DER}</button>
        </nav>
      </footer>`;
    desk.appendChild(sh);
    $$('[data-backup]', sh).forEach((b) => b.addEventListener('click', toggleBackup));
    $$('[data-nav]', sh).forEach((b) => b.addEventListener('click', () => {
      const n = b.dataset.nav;
      if (n === 'prev') api.goTo(current - 1);
      else if (n === 'terminal') showTerminal(false);
      else if (current >= LAMINAS.length - 1) showDestino();
      else api.goTo(current + 1);
    }));
    if (l.init) l.init(sh, api);
    setNotes(l.notas, `${l.codigo} · ${l.tema} · ${l.orador}`, 'p' + i);
  }

  function closeSlides() {
    limpiar();
    desk.innerHTML = '';
    current = -1;
  }

  /* ------------------------------------------------------------------------
     Destino: el colectivo sale de la Terminal hacia la parada final, el
     tribunal marca la nota en el validador y se pica el boleto.
     ------------------------------------------------------------------------ */
  let nota = null;
  let picado = false;
  const pads = $('#grade-pads');
  pads.innerHTML = Array.from({ length: 10 }, (_, i) => `<button type="button" data-n="${i + 1}" aria-pressed="false" aria-label="Nota ${i + 1}">${i + 1}</button>`).join('');
  function elegirNota(n) {
    if (picado) return;
    nota = n;
    const conFoco = pads.contains(document.activeElement);
    $$('button', pads).forEach((x) => {
      const on = Number(x.dataset.n) === n;
      x.classList.toggle('on', on);
      x.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on && conFoco) x.focus({ preventScroll: true }); // Enter pica la nota marcada, no la que tenía foco
    });
    const screen = $('#val-nota');
    screen.textContent = n || '–';
    screen.classList.remove('tick'); void screen.offsetWidth; screen.classList.add('tick');
    $('#btn-validate').disabled = !n;
    if (n) sfx.beep();
  }
  $$('button', pads).forEach((b) => b.addEventListener('click', () => elegirNota(Number(b.dataset.n))));
  const notaParam = Number(params.get('nota'));
  if (notaParam >= 1 && notaParam <= 10) elegirNota(Math.round(notaParam));

  const fechaHora = () => new Date().toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  function prepararDestino() {
    picado = false;
    $('.validador').classList.remove('done');
    const t = $('#ticket');
    t.hidden = true;
    t.classList.remove('printed', 'punched');
    $('#fin').hidden = true;
    $('#btn-validate').disabled = !nota;
    $('#btn-validate').innerHTML = 'Picar el boleto <kbd>Enter</kbd>';
  }

  async function showDestino() {
    const tok = ++runToken;
    closeSlides();
    setState('destino');
    setStep('destino');
    consoleEl.classList.remove('show');
    body.classList.remove('pax-on', 'arriving');
    escenaEn(5, 1);
    prepararDestino();
    setNotes(NOTAS.destino, 'Destino', 'destino');
    if (motionOn()) {
      body.classList.add('viajando');
      setCam(VIEWS.terminal());
      sfx.engine();
      await Promise.all([X.irAlDestino(tok, 2400), tweenCam(VIEWS.destino(), 2400, tok)]);
      if (!alive(tok)) return;
      body.classList.remove('viajando');
    } else {
      await X.irAlDestino(tok, 0);
      setCam(VIEWS.destino());
    }
    const first = $('button.on', pads) || $('button', pads);
    first.focus({ preventScroll: true });
  }

  async function picarBoleto() {
    if (!nota || picado || body.classList.contains('viajando')) return;
    picado = true;
    const tok = ++runToken;
    $('.validador').classList.add('done');
    $('#btn-validate').textContent = 'Boleto picado';
    $('#t-grade').textContent = nota;
    $('#t-when').textContent = fechaHora();
    const max = K.wifi_users;
    $('#t-funnel').innerHTML = [
      [K.wifi_users, 'Usuarios WiFi a bordo'], [K.active, 'Cuentas en el portal'], [K.reach, 'Cuentas alcanzadas'], [K.clicks, 'Clics en anuncios']
    ].map(([v, k], i) => `<li style="--w:${Math.max(0.8, 100 * v / max).toFixed(2)}%;--i:${i}"><span>${k}</span><b>${int(v)}</b><i></i></li>`).join('');
    const t = $('#ticket');
    t.hidden = false;
    t.classList.remove('printed', 'punched');
    void t.offsetWidth;
    t.classList.add('printed');
    if (motionOn()) for (let i = 0; i < 8; i++) setTimeout(() => sfx.flap(), i * 110);
    await sleep(ms(1250));
    if (!alive(tok)) return;
    t.classList.add('punched');
    sfx.stamp();
    await sleep(ms(650));
    if (!alive(tok)) return;
    sfx.chime();
    $('#fin').hidden = false;
    $('#btn-questions').focus({ preventScroll: true });
  }
  $('#btn-validate').addEventListener('click', picarBoleto);
  $('#btn-regrade').addEventListener('click', () => {
    runToken++;
    prepararDestino();
    ($('button.on', pads) || $('button', pads)).focus({ preventScroll: true });
  });

  /* ------------------------------------------------------------------------
     Portada
     ------------------------------------------------------------------------ */
  function showPortada() {
    runToken++;
    closeSlides();
    maniobra = -1;
    setState('portada');
    setStep('salida');
    $$('#steps li').forEach((li) => li.classList.remove('on', 'done'));
    consoleEl.classList.remove('show');
    consoleLines.innerHTML = '';
    body.classList.remove('pax-on', 'arriving');
    escenaEn(0, 0);
    tweenCam(VIEWS.portada(), 900, runToken);
    setNotes(NOTAS.portada, 'Portada', 'portada');
    $('#btn-start').focus({ preventScroll: true });
  }

  /* ------------------------------------------------------------------------
     Notas, ayuda, respaldo, cronómetro, sonido, movimiento, pantalla completa
     ------------------------------------------------------------------------ */
  /* Ritmo de ensayo: minuto objetivo de cada bloque según el guion (§7), escalado a ?min=. */
  let bloqueActual = 'portada';
  function setNotes(text, k, clave) {
    $('#notes-body').innerHTML = `<p class="notes-k">${k || ''}</p><p>${text}</p>`;
    if (clave !== undefined) bloqueActual = clave;
    pintarRitmo();
  }
  const PLAN = [['portada', 20], ['m0', 25], ['m1', 35], ['m2', 40], ['m3', 30]]
    .concat(LAMINAS.map((l, i) => ['p' + i, l.dur]), [['destino', 40]]);
  const BLOQUES = {};
  PLAN.reduce((acc, [k, d]) => { BLOQUES[k] = { desde: acc, dur: d }; return acc + d; }, 0);
  const mmss = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.round(s % 60)).padStart(2, '0');
  function pintarRitmo() {
    const out = $('#notes-ritmo');
    const b = BLOQUES[bloqueActual];
    if (!out) return;
    if (!b) { out.textContent = 'Terminal: elegí la próxima partida.'; return; }
    const k = (minutos * 60) / 900; // el guion de referencia dura 15:00
    const objetivo = b.desde * k;
    const trans = minutos * 60 - restante;
    let txt = `Objetivo: empezar en ${mmss(objetivo)} · durar ${mmss(b.dur * k)}`;
    if (trans > 0) {
      const dif = trans - objetivo;
      const cls = dif > 20 ? 'tarde' : dif < -20 ? 'antes' : 'justo';
      txt += ` · van ${mmss(trans)} <b class="${cls}">${dif >= 0 ? '+' : '−'}${mmss(Math.abs(dif))}</b>`;
    }
    out.innerHTML = txt;
  }
  const toggle = (id) => () => { const n = $('#' + id); n.hidden = !n.hidden; };
  const toggleNotes = toggle('notes');
  const toggleHelp = toggle('help');
  const toggleBackup = toggle('backup');
  $('#btn-notes').addEventListener('click', toggleNotes);
  $('#btn-help').addEventListener('click', toggleHelp);
  $$('[data-close]').forEach((b) => b.addEventListener('click', () => { $('#' + b.dataset.close).hidden = true; }));
  $('#help').addEventListener('click', (e) => { if (e.target.id === 'help') toggleHelp(); });

  const minutos = Math.max(1, Math.min(60, Number(params.get('min')) || 15));
  let restante = minutos * 60;
  let timerId = null;
  const timerBtn = $('#btn-timer');
  const pintarTimer = () => {
    const a = Math.abs(restante);
    $('#timer-display').textContent = (restante < 0 ? '−' : '') + String(Math.floor(a / 60)).padStart(2, '0') + ':' + String(a % 60).padStart(2, '0');
    timerBtn.classList.toggle('warn', restante <= 180 && restante > 0);
    timerBtn.classList.toggle('over', restante <= 0);
  };
  const toggleTimer = () => {
    if (timerId) { clearInterval(timerId); timerId = null; timerBtn.classList.remove('running'); return; }
    timerBtn.classList.add('running');
    timerId = setInterval(() => { restante -= 1; pintarTimer(); pintarRitmo(); }, 1000);
  };
  pintarTimer();
  timerBtn.addEventListener('click', toggleTimer);

  const pintarSonido = () => {
    $('#btn-sound').classList.toggle('is-off', !sfx.on);
    $('#sound-label').textContent = sfx.on ? 'Sonido' : 'Silencio';
  };
  const toggleSound = () => { sfx.init(); sfx.toggle(); pintarSonido(); };
  $('#btn-sound').addEventListener('click', toggleSound);
  pintarSonido();

  const pintarMotion = () => {
    const off = !motionOn();
    $('#btn-motion').classList.toggle('is-off', off);
    $('#motion-label').textContent = off ? 'Sin animaciones' : 'Animaciones';
  };
  const toggleMotion = () => {
    const forced = html.classList.toggle('force-motion');
    try { sessionStorage.setItem(MOTION_KEY, forced ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
    pintarMotion();
  };
  $('#btn-motion').addEventListener('click', toggleMotion);
  reduceMq.addEventListener('change', pintarMotion);
  pintarMotion();

  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else html.requestFullscreen().catch(() => {});
  };
  $('#btn-full').addEventListener('click', toggleFull);

  /* ------------------------------------------------------------------------
     Botones y teclado
     ------------------------------------------------------------------------ */
  $('#btn-start').addEventListener('click', avanzar);
  $('#btn-auto').addEventListener('click', avanzar);
  $('#btn-skip').addEventListener('click', () => showTerminal(false));
  $('#btn-board-next').addEventListener('click', () => entrarAnden(firstUnseen()));
  $('#btn-board-dest').addEventListener('click', showDestino);
  $('#btn-questions').addEventListener('click', () => showTerminal(false));
  $('[data-action="portada"]').addEventListener('click', (e) => { e.preventDefault(); showPortada(); });

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;

    if (!$('#help').hidden) { if (k === 'h' || k === '?' || k === 'Escape') toggleHelp(); return; }
    if (!$('#backup').hidden && (k === 'Escape' || k === 'b')) { toggleBackup(); return; }
    if (k === 'h' || k === '?') { toggleHelp(); return; }
    if (k === 'n') { toggleNotes(); return; }
    if (k === 't') { toggleTimer(); return; }
    if (k === 'm') { toggleMotion(); return; }
    if (k === 'a') { toggleSound(); return; }
    if (k === 'f') { toggleFull(); return; }
    if (k === 'b' && current === 10) { toggleBackup(); return; }

    if (state === 'portada' || state === 'maniobra') {
      if (k === 'Enter') {
        if (e.target.closest && e.target.closest('button') && !['btn-start', 'btn-auto', 'hold'].includes(e.target.id)) return;
        e.preventDefault(); avanzar();
      } else if (k === 's') showTerminal(false);
      else if (k === 'p') showDestino();
      return;
    }
    if (state === 'terminal') {
      if (k === 'ArrowRight' || k === ' ') { e.preventDefault(); entrarAnden(firstUnseen()); }
      else if (k === 'ArrowDown' || k === 'ArrowUp') {
        e.preventDefault();
        const rows = $$('.b-row');
        const at = rows.indexOf(document.activeElement);
        const to = Math.max(0, Math.min(rows.length - 1, at + (k === 'ArrowDown' ? 1 : -1)));
        rows[to].focus();
      } else if (k === 'p') showDestino();
      return;
    }
    if (state === 'lamina') {
      if (slideKeys && slideKeys(k, e)) { e.preventDefault(); return; }
      if (k === 'ArrowRight' || k === ' ' || k === 'PageDown') {
        e.preventDefault();
        if (current >= LAMINAS.length - 1) showDestino(); else api.goTo(current + 1);
      } else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); api.goTo(current - 1); }
      else if (k === 'Escape') showTerminal(false);
      else if (k === 'p') showDestino();
      return;
    }
    if (state === 'destino') {
      if (k >= '1' && k <= '9') elegirNota(Number(k));
      else if (k === '0') elegirNota(10);
      else if (k === 'Enter' && !picado) {
        // Enter sobre una tecla del validador: marca esa nota y pica en el mismo gesto.
        const pad = e.target.closest && e.target.closest('#grade-pads button');
        if (pad) elegirNota(Number(pad.dataset.n));
        if (nota) { e.preventDefault(); picarBoleto(); }
      }
      else if (k === 'r' || k === 'Escape') showTerminal(false);
    }
  });

  setNotes(NOTAS.portada, 'Portada', 'portada');
  setStep('salida');
  $$('#steps li').forEach((li) => li.classList.remove('on', 'done'));
})();

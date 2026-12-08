"""Genera docs/presentacion/datos.js y mapa.js a partir de la base derivada del tablero.

Solo lee: .data/dashboard.sqlite (modo lectura), web/assets/basemap.json y maqueta/rutas.json.
Escribe únicamente agregados (totales, conteos por parada/línea/hora). Ningún identificador de
persona llega a los archivos generados. Si alguna cifra atada no coincide con la verificada,
el script termina con error y no escribe nada.

Uso (desde la raíz del repo):  python scripts/generar_presentacion.py
"""
from contextlib import closing
from datetime import date, timedelta
import json
import math
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from dashboard_service import DashboardService, ratio  # noqa: E402

DB = ROOT / '.data' / 'dashboard.sqlite'
BASEMAP = ROOT / 'web' / 'assets' / 'basemap.json'
RUTAS = ROOT / 'maqueta' / 'rutas.json'
OUT = ROOT / 'docs' / 'presentacion'

START, END = '2026-10-19', '2026-10-25'          # semana base
FOUR_START, FOUR_END = '2026-09-28', '2026-10-25'  # cuatro semanas comparables
LINEA = '40'                                     # línea real que sale de la punta de línea
PUNTA = 'PUNTA DE LINEA'  # S00002217 en maqueta/stops.json; en la base, id UUID
DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

# Cifras verificadas (docs/KPI.md, docs/VERIFICACION.md, docs/REQUERIMIENTOS.md).
ESPERADO = {
    'active': 2114, 'previous_active': 1899, 'returning': 169, 'reach': 2101,
    'views': 82056, 'clicks': 227, 'wifi_users': 13215, 'wifi_previous': 11887,
    'wifi_returning': 8266, 'wifi_new': 3312, 'wifi_sessions': 76463,
    'cuatro_views': 296545, 'cuatro_clicks': 772, 'cuatro_reach': 6856, 'cuatro_anon': 93996,
    'metas': {'active': 2326, 'retention': 10.90, 'reach': 2312, 'ctr': 0.31814,
              'wifi_users': 14537, 'wifi_retention': 71.54, 'penetration': 20.0},
}


def fallar(msg):
    sys.exit(f'ERROR: {msg}. No se escribió ningún archivo.')


def check(nombre, obtenido, esperado, tol=0):
    if obtenido is None or abs(obtenido - esperado) > tol:
        fallar(f'{nombre}: se obtuvo {obtenido}, se esperaba {esperado}')


def r(x, n=5):
    return None if x is None else round(x, n)


# ---------------------------------------------------------------- datos.js
def generar_datos(svc):
    base = svc.dashboard(START, END)
    cur = base['current']
    on = svc.onboard(START, END)
    mejor = next(a['id'] for a in svc.ads if a['id'].startswith('15f898e1'))
    filtro = svc.dashboard(START, END, mejor)
    cuatro = svc.dashboard(FOUR_START, FOUR_END)['current']

    for k in ('active', 'previous_active', 'returning', 'reach', 'views', 'clicks',
              'wifi_users', 'wifi_previous', 'wifi_returning', 'wifi_new', 'wifi_sessions'):
        check(k, cur[k], ESPERADO[k])
    check('KPI 2 retención', cur['retention'], svc.meta['target_base']['retention'], 1e-9)
    check('KPI 4 CTR', cur['ctr'], svc.meta['target_base']['ctr'], 1e-9)
    check('KPI 6 retención WiFi', cur['wifi_retention'], svc.meta['wifi_base']['retention'], 1e-9)
    check('KPI 7 penetración', cur['penetration'], svc.meta['wifi_base']['penetration'], 1e-9)
    check('4 semanas impresiones', cuatro['views'], ESPERADO['cuatro_views'])
    check('4 semanas clics', cuatro['clicks'], ESPERADO['cuatro_clicks'])
    check('4 semanas alcance', cuatro['reach'], ESPERADO['cuatro_reach'])
    check('4 semanas anónimas', cuatro['anonymous'], ESPERADO['cuatro_anon'])

    metas = {
        'active': math.ceil(cur['active'] * 1.10),
        'retention': round(cur['retention'] + 2, 2),
        'reach': math.ceil(cur['reach'] * 1.10),
        'ctr': round(cur['ctr'] * 1.15, 5),
        'wifi_users': math.ceil(cur['wifi_users'] * 1.10),
        'wifi_retention': round(cur['wifi_retention'] + 2, 2),
        'penetration': 20.0,
    }
    for k, v in ESPERADO['metas'].items():
        check(f'meta {k}', metas[k], v, 1e-9)

    # Creativos: id corto (8 caracteres) + nombre tal como figura en el dump.
    creativos = sorted(({'id': a['id'][:8], 'nombre': a['name'], 'views': a['views'], 'clicks': a['clicks'],
                         'reach': a['reach'], 'ctr': r(a['ctr'])} for a in base['ads']),
                       key=lambda a: -(a['ctr'] or 0))
    f = filtro['current']
    if f['active'] != cur['active'] or f['reach'] != 2047 or (f['clicks'], f['views']) != (177, 30546):
        fallar(f'filtro 15f898e1: alcance {f["reach"]}, {f["clicks"]}/{f["views"]}')

    # Mapa de calor (weekday 0 = lunes) y pico.
    heat = on['heatmap']
    pico = max(((d, h, heat[d][h]) for d in range(7) for h in range(24)), key=lambda t: t[2])
    check('pico día×hora', pico[2], 1234)

    t = on['totals']
    with closing(svc.connect()) as db:
        avg_mb = db.execute('SELECT AVG(mb) FROM wifi_sessions WHERE day BETWEEN ? AND ?', (START, END)).fetchone()[0]
        lineas_n = db.execute('SELECT COUNT(DISTINCT line) FROM wifi_sessions WHERE day BETWEEN ? AND ? AND line IS NOT NULL',
                              (START, END)).fetchone()[0]
        paradas_n = db.execute('SELECT COUNT(DISTINCT start_stop) FROM wifi_sessions WHERE day BETWEEN ? AND ? AND start_stop IS NOT NULL',
                               (START, END)).fetchone()[0]
        semanal = []
        d0 = date.fromisoformat(svc.meta['stable_from'])
        d0 += timedelta(days=(7 - d0.weekday()) % 7)  # primer lunes completo desde el corte estable
        while d0 + timedelta(days=6) < date.fromisoformat(svc.meta['cutoff']):
            a, b = d0.isoformat(), (d0 + timedelta(days=6)).isoformat()
            m = svc.metrics(db, a, b)
            semanal.append({'inicio': a, 'fin': b, 'active': m['active'], 'reach': m['reach'], 'views': m['views'],
                            'clicks': m['clicks'], 'ctr': r(m['ctr']), 'retention': r(m['retention']),
                            'wifi_users': m['wifi_users'], 'wifi_retention': r(m['wifi_retention']),
                            'penetration': r(m['penetration'])})
            d0 += timedelta(days=7)
    warnings_time = sum(w['time'] for w in on['warnings'])

    meta = svc.meta
    tz = next(x for x in meta['quality']['timezone_reference_check'] if x['offset_hours'] == -3)
    tz0 = next(x for x in meta['quality']['timezone_reference_check'] if x['offset_hours'] == 0)
    tablas = meta['validation']['table_definitions']
    inv = {x['name']: x['rows'] for x in meta['inventory']}

    return {
        'generado': date.today().isoformat(),
        'semana': {'inicio': START, 'fin': END},
        'snapshot': {'archivo': meta['source'], 'corte': meta['cutoff_at'], 'tablas': tablas,
                     'filas': meta['validation']['rows'], 'tablas_con_datos': meta['validation']['nonempty_tables'],
                     'zona': 'Córdoba UTC−3', 'tz_coinciden': tz['exact_matching_days'], 'tz_dias': tz['compared_days'],
                     'tz_sin_ajuste': tz0['exact_matching_days'], 'estable_desde': meta['stable_from'],
                     'primer_acceso': meta['first_login'],
                     'vehiculos': inv['vehicles'], 'routers': inv['routers']},
        'kpi': {
            'active': cur['active'], 'previous_active': cur['previous_active'], 'returning': cur['returning'],
            'retention': r(cur['retention']), 'reach': cur['reach'], 'views': cur['views'], 'clicks': cur['clicks'],
            'ctr': r(cur['ctr']), 'anonymous': cur['anonymous'], 'identified': r(cur['identified'], 2),
            'wifi_users': cur['wifi_users'], 'wifi_previous': cur['wifi_previous'],
            'wifi_returning': cur['wifi_returning'], 'wifi_retention': r(cur['wifi_retention']),
            'penetration': r(cur['penetration']),
        },
        'metas': metas,
        'wifi': {'sesiones': t['sessions'], 'gb': round(t['gb']), 'lineas': lineas_n, 'paradas': paradas_n,
                 'nuevos': t['new'], 'min_sesion': round(t['minutes'], 1), 'mb_sesion': round(avg_mb, 1),
                 'avisos_tiempo': warnings_time, 'cobertura_linea': round(t['line_coverage']),
                 'cobertura_parada': round(t['stop_coverage']), 'cobertura_perfil': round(t['profile_coverage'])},
        'creativos': creativos,
        'filtro_15f898e1': {'active': f['active'], 'retention': r(f['retention']), 'reach': f['reach'],
                            'clicks': f['clicks'], 'views': f['views'], 'ctr': r(f['ctr'])},
        'cuatro_semanas': {'inicio': FOUR_START, 'fin': FOUR_END, 'views': cuatro['views'], 'clicks': cuatro['clicks'],
                           'reach': cuatro['reach'], 'active': cuatro['active'], 'anonymous': cuatro['anonymous'],
                           'anon_pct': round(100 * cuatro['anonymous'] / cuatro['views'], 2),
                           'suma_semanal_reach': sum(w['reach'] for w in semanal if FOUR_START <= w['inicio'] <= FOUR_END)},
        'heatmap': heat,
        'pico': {'dia': DIAS[pico[0]], 'hora': pico[1], 'sesiones': pico[2]},
        'lineas_top': [{'linea': x['line'], 'usuarios': x['users'], 'sesiones': x['sessions']} for x in on['lines'][:8]],
        'paradas_top': [{'direccion': s['address'], 'sesiones': s['sessions']} for s in on['boarding'][:10]],
        'semanal': semanal,
        'dias': DIAS,
    }, on['boarding']


# ---------------------------------------------------------------- mapa.js
LAT0, LNG0 = -31.41, -64.20
KX = math.cos(math.radians(LAT0))


def proj(lng, lat):
    """Equirectangular local en metros (x al este, y al sur, como SVG)."""
    return (lng - LNG0) * KX * 111320, -(lat - LAT0) * 110574


def simplificar(pts, tol):
    """Douglas–Peucker iterativo."""
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = x2 - x1, y2 - y1
        n = math.hypot(dx, dy) or 1e-9
        best, idx = -1, None
        for i in range(a + 1, b):
            d = abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / n
            if d > best:
                best, idx = d, i
        if best > tol:
            keep[idx] = True
            stack += [(a, idx), (idx, b)]
    return [p for p, k in zip(pts, keep) if k]


def path_d(pts):
    x, y = round(pts[0][0]), round(pts[0][1])
    out = [f'M{x} {y}']
    rel = []
    for px, py in pts[1:]:
        nx, ny = round(px), round(py)
        if nx == x and ny == y:
            continue
        rel.append(f'{nx - x} {ny - y}')
        x, y = nx, ny
    if not rel:
        return ''
    return out[0] + 'l' + ' '.join(rel).replace(' -', '-')


def generar_mapa(boarding):
    rutas = json.loads(RUTAS.read_text(encoding='utf-8'))
    ida = next(pts for linea, pts in rutas if linea == LINEA
               and math.hypot(pts[0][0] + 64.26906, pts[0][1] + 31.40391) < 0.001)
    ruta = [proj(lng, lat) for lng, lat in ida]
    largo = sum(math.dist(a, b) for a, b in zip(ruta, ruta[1:]))

    xs = [p[0] for p in ruta]; ys = [p[1] for p in ruta]
    # Marco: el recorrido completo + margen generoso para que la ciudad se vea alrededor.
    m = 3200
    box = [min(xs) - m, min(ys) - m, max(xs) + m, max(ys) + m]

    def dentro(x, y, pad=0):
        return box[0] - pad <= x <= box[2] + pad and box[1] - pad <= y <= box[3] + pad

    base = json.loads(BASEMAP.read_text(encoding='utf-8'))
    o, fct, clases = base['o'], base['f'], base['c']
    tol = {'major': 6, 'primary': 6, 'secondary': 8, 'tertiary': 10, 'rail': 10, 'river': 10,
           'stream': 14, 'water': 8, 'park': 12, 'cemetery': 12, 'forest': 12, 'runway': 8}
    incluir = set(tol)  # 'minor' y 'pedestrian' quedan afuera por peso
    capas = {}
    for w in base['w']:
        clase = clases[w[0]]
        if clase not in incluir:
            continue
        n = (len(w) - 2) // 2
        x, y, pts = w[2], w[3], []
        for i in range(n):
            if i:
                x += w[2 + 2 * i]; y += w[3 + 2 * i]
            pts.append(proj(o[1] + x / fct, o[0] + y / fct))
        if not any(dentro(px, py, 400) for px, py in pts):
            continue
        pts = simplificar(pts, tol[clase])
        d = path_d(pts)
        if d:
            capas.setdefault(clase, []).append(d)

    # Paradas con sesiones en la semana base (las de mayor demanda, dentro del marco).
    paradas = []
    for s in boarding:
        if s['lat'] is None:
            continue
        px, py = proj(s['lng'], s['lat'])
        if dentro(px, py):
            paradas.append({'x': round(px), 'y': round(py), 's': s['sessions'], 'n': s['address']})

    # Paradas reales sobre la línea (a menos de 150 m del trazado) para los puntos-pasajero.
    with closing(DashboardService(DB).connect()) as db:
        filas = db.execute('''SELECT s.id, s.address, s.lat, s.lng, COUNT(w.rowid) n FROM stops s
                              LEFT JOIN wifi_sessions w ON w.start_stop = s.id AND w.day BETWEEN ? AND ?
                              WHERE s.lat IS NOT NULL GROUP BY s.id''', (START, END)).fetchall()
    sobre = []
    for sid, addr, lat, lng, n in filas:
        px, py = proj(lng, lat)
        if not dentro(px, py):
            continue
        dmin, tpos = 1e9, 0.0
        acc = 0.0
        for a, b in zip(ruta, ruta[1:]):
            seg = math.dist(a, b) or 1e-9
            u = max(0, min(1, ((px - a[0]) * (b[0] - a[0]) + (py - a[1]) * (b[1] - a[1])) / seg ** 2))
            qx, qy = a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])
            d = math.hypot(px - qx, py - qy)
            if d < dmin:
                dmin, tpos = d, (acc + u * seg) / largo
            acc += seg
        if dmin < 150:
            sobre.append({'x': round(px), 'y': round(py), 's': n, 't': round(tpos, 4), 'n': addr, 'id': sid})
    sobre.sort(key=lambda s: s['t'])
    cand = [s for s in sobre if (s['n'] or '').upper() == PUNTA and s['t'] < 0.02]
    punta = max(cand, key=lambda s: s['s']) if cand else None
    if not punta:
        fallar('la parada PUNTA DE LINEA no quedó sobre el recorrido')
    for s in sobre:
        del s['id']

    return {
        'proyeccion': {'lat0': LAT0, 'lng0': LNG0, 'unidad': 'metros'},
        'viewBox': [round(box[0]), round(box[1]), round(box[2] - box[0]), round(box[3] - box[1])],
        'capas': capas,
        'ruta': {'linea': LINEA, 'largo_m': round(largo), 'd': path_d(ruta),
                 'puntos': [[round(x), round(y)] for x, y in ruta]},
        'punta': {'x': punta['x'], 'y': punta['y'], 'n': punta['n']},
        'terminal': {'x': round(ruta[-1][0]), 'y': round(ruta[-1][1])},
        'paradas_linea': sobre,
        'paradas_top': paradas[:40],
        'atribucion': base.get('attr', '© colaboradores de OpenStreetMap'),
        'aclaracion': f'Recorrido real de la línea {LINEA} (ida). La escena es ilustrativa.',
    }


def escribir(nombre, var, obj):
    txt = (f'// GENERADO por scripts/generar_presentacion.py — no editar a mano.\n'
           f'window.{var} = {json.dumps(obj, ensure_ascii=False, separators=(",", ":"))};\n')
    (OUT / nombre).write_text(txt, encoding='utf-8')
    return len(txt.encode('utf-8'))


def main():
    if not DB.exists():
        fallar(f'no existe {DB.relative_to(ROOT)}; corré primero `npm run data:import`')
    svc = DashboardService(DB)
    datos, boarding = generar_datos(svc)
    mapa = generar_mapa(boarding)
    blob = json.dumps(datos) + json.dumps(mapa)
    for prohibido in ('person', 'userId', 'username', '@'):
        if prohibido in blob:
            fallar(f'aparece «{prohibido}» en la salida')
    OUT.mkdir(parents=True, exist_ok=True)
    kb_d = escribir('datos.js', 'INFI_DATOS', datos) / 1024
    kb_m = escribir('mapa.js', 'INFI_MAPA', mapa) / 1024
    if kb_m > 300:
        print(f'AVISO: mapa.js pesa {kb_m:.0f} KB (objetivo < 300 KB)')
    k = datos['kpi']
    print(f'datos.js {kb_d:.1f} KB · mapa.js {kb_m:.0f} KB')
    print(f"KPI1 {k['active']} · KPI2 {k['retention']:.5f} % · KPI3 {k['reach']} · KPI4 {k['ctr']:.5f} % · "
          f"KPI5 {k['wifi_users']} · KPI6 {k['wifi_retention']:.2f} % · KPI7 {k['penetration']:.2f} %")
    print(f"Pico {datos['pico']} · líneas top {[(x['linea'], x['usuarios']) for x in datos['lineas_top'][:3]]}")
    print(f"WiFi {datos['wifi']}")
    print(f"Ruta línea {LINEA}: {mapa['ruta']['largo_m']} m · {len(mapa['paradas_linea'])} paradas sobre el recorrido · "
          f"capas {{{', '.join(f'{c}: {len(v)}' for c, v in mapa['capas'].items())}}}")


if __name__ == '__main__':
    main()

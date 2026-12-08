"""Build a local, minimal analytical database. No identities leave the API."""
from datetime import datetime, timedelta, timezone
import hashlib
import json
from pathlib import Path
import sqlite3
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / '.data'
DATABASE = DATA_DIR / 'dashboard.sqlite'
SOURCE_NAME = 'PRD_BUSDIGITAL_2026-10-27.dump'
LOCAL = timezone(timedelta(hours=-3))
# Bump when derived tables change: an older local database is rebuilt automatically.
SCHEMA_VERSION = 2
CUTOFF = datetime(2026, 10, 27).date()


def schema_version(path):
    try:
        with sqlite3.connect(path.as_uri()+'?mode=ro', uri=True) as db:
            row = db.execute("SELECT value FROM metadata WHERE key='schema_version'").fetchone()
            return json.loads(row[0]) if row else 1
    except sqlite3.Error:
        return 0


def cache_ready(path):
    """The cache must hold the pseudonymized WiFi columns added in schema 2."""
    if not path.exists():
        return False
    with sqlite3.connect(path) as db:
        tables = {r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if not {'radacct','radacct_locations','vehicle_line_history','vehicles','routers','lines','points','users','radusergroup'} <= tables:
            return False
        return 'username' in {r[1] for r in db.execute('PRAGMA table_info(radacct)')} and \
               'email' in {r[1] for r in db.execute('PRAGMA table_info(users)')}


def age_band(birth):
    if not birth:
        return 'sin_dato'
    try:
        born = datetime.fromisoformat(birth[:10]).date()
    except ValueError:
        return 'invalido'
    age = (CUTOFF - born).days / 365.25
    if age < 13 or age > 100:
        return 'invalido'
    for limit, label in [(18,'13-17'),(25,'18-24'),(35,'25-34'),(45,'35-44'),(55,'45-54'),(65,'55-64')]:
        if age < limit:
            return label
    return '65+'


def utc_to_local(value):
    """radacct and fleet timestamps are UTC ('...+00'); business dates use Córdoba."""
    return datetime.fromisoformat(value[:19]).replace(tzinfo=timezone.utc).astimezone(LOCAL)


def prepare(source_cache=None, force=False):
    if DATABASE.exists() and not force:
        if schema_version(DATABASE) >= SCHEMA_VERSION:
            return DATABASE
        print('La base local es de una versión anterior. Se reconstruye con los datos de WiFi a bordo...', flush=True)
    DATA_DIR.mkdir(exist_ok=True)
    dump = ROOT / SOURCE_NAME
    if not dump.exists():
        raise FileNotFoundError(f'No se encuentra el dump: {dump}')
    explicit_source_cache = source_cache is not None
    source_cache = Path(source_cache) if explicit_source_cache else DATA_DIR / 'source.sqlite'
    if explicit_source_cache and not cache_ready(source_cache):
        raise ValueError(f'La caché {source_cache} no contiene las tablas de WiFi. Ejecutá la importación sin --source-cache.')
    if not cache_ready(source_cache) or (force and not explicit_source_cache):
        print('Leyendo el dump original. Esta preparación se realiza una sola vez...', flush=True)
        subprocess.run([sys.executable, str(ROOT/'scripts/profile_dump.py'), str(dump),
                        '--output', str(ROOT/'analysis/dump-profile.json'), '--cache', str(source_cache)],
                       check=True, stdout=subprocess.DEVNULL)
    source = sqlite3.connect(source_cache)
    source.row_factory = sqlite3.Row
    working = DATA_DIR/'dashboard.pending.sqlite'
    if working.exists():
        working.unlink()
    db = sqlite3.connect(working)
    db.executescript('''
      CREATE TABLE events(day TEXT NOT NULL, ad TEXT, person TEXT, action TEXT NOT NULL, platform TEXT NOT NULL);
      CREATE TABLE logins(day TEXT NOT NULL, person TEXT NOT NULL, source TEXT NOT NULL, PRIMARY KEY(day,person,source));
      CREATE TABLE ads(id TEXT PRIMARY KEY, name TEXT NOT NULL, duration INTEGER);
      CREATE TABLE metadata(key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE wifi_sessions(day TEXT NOT NULL, hour INTEGER NOT NULL, weekday INTEGER NOT NULL, person TEXT NOT NULL,
        line TEXT, start_stop TEXT, stop_stop TEXT, duration INTEGER, mb REAL, cause TEXT);
      CREATE TABLE wifi_people(person TEXT PRIMARY KEY, first_day TEXT NOT NULL, gender TEXT, age_band TEXT, pending INTEGER NOT NULL);
      CREATE TABLE wifi_warnings(day TEXT NOT NULL, type TEXT NOT NULL);
      CREATE TABLE stops(id TEXT PRIMARY KEY, address TEXT, lat REAL, lng REAL);
    ''')
    build_wifi(source, db)
    cursor = source.execute('SELECT createdAt,advertisementId,userId,actionType,platform FROM indicators')
    for rows in iter(lambda: cursor.fetchmany(10000), []):
        values = [((datetime.fromisoformat(r[0])-timedelta(hours=3)).date().isoformat(), *r[1:]) for r in rows]
        db.executemany('INSERT INTO events VALUES (?,?,?,?,?)', values)
    cursor = source.execute('SELECT loginAt,userId,source FROM user_login_histories WHERE userId IS NOT NULL')
    for rows in iter(lambda: cursor.fetchmany(10000), []):
        values = [(datetime.fromisoformat(r[0]).astimezone(LOCAL).date().isoformat(),r[1],r[2]) for r in rows]
        db.executemany('INSERT OR IGNORE INTO logins VALUES (?,?,?)',values)
    db.executemany('INSERT INTO ads VALUES (?,?,?)', source.execute('SELECT id,name,CAST(duration AS INTEGER) FROM advertisements'))
    db.executescript('''
      CREATE INDEX event_period ON events(day,platform,ad,action);
      CREATE INDEX event_person ON events(person,day);
      CREATE INDEX login_period ON logins(day,source,person);
      CREATE INDEX login_person ON logins(person,day,source);
      CREATE INDEX wifi_period ON wifi_sessions(day,person);
      CREATE INDEX wifi_person ON wifi_sessions(person,day);
      CREATE INDEX wifi_warning_day ON wifi_warnings(day,type);
    ''')
    profile = json.loads((ROOT/'analysis/dump-profile.json').read_text(encoding='utf-8'))
    # Pin provenance to the actual input file, never to the reference mockup.
    with dump.open('rb') as stream:
        actual_hash = hashlib.file_digest(stream,'sha256').hexdigest()
    if profile['sha256'] != actual_hash:
        raise ValueError('El perfil y el dump no coinciden. Volvé a ejecutar la importación del dump.')
    metadata = dict(source=SOURCE_NAME,sha256=actual_hash,timezone='America/Argentina/Cordoba',
                    timezone_offset='UTC−3',cutoff='2026-10-27',cutoff_at='2026-10-27T15:36:55-03:00',
                    stable_from='2026-09-25',first_login='2026-08-26',
                    default_start='2026-10-19',default_end='2026-10-25',
                    inventory=[dict(name=t['name'],rows=t['rows']) for t in profile['tables']],
                    validation=profile['validation'],
                    quality=json.loads((ROOT/'analysis/quality-checks.json').read_text(encoding='utf-8')),
                    schema_version=SCHEMA_VERSION,
                    wifi_base=dict(start='2026-10-19',end='2026-10-25',users=13215,retention=8266/11887*100,penetration=2114/13215*100),
                    target_base=dict(start='2026-10-19',end='2026-10-25',active=2114,retention=169/1899*100,reach=2101,ctr=227/82056*100))
    db.executemany('INSERT INTO metadata VALUES (?,?)', [(k,json.dumps(v,ensure_ascii=False)) for k,v in metadata.items()])
    db.commit()
    db.execute('PRAGMA optimize')
    db.close()
    source.close()
    working.replace(DATABASE)
    print('Base analítica local preparada.',flush=True)
    return DATABASE


def build_wifi(source, db):
    """WiFi sessions on board, attributed to a line through router -> vehicle -> line history."""
    source.executescript('''
      DROP TABLE IF EXISTS temp.vl;
      CREATE TEMP TABLE vl AS SELECT r.code router, h.line_id line, substr(h.entry_time,1,19) e,
        COALESCE(substr(h.exit_time,1,19),'9999-12-31') x
        FROM vehicle_line_history h JOIN vehicles v ON v.id=h.vehicle_id JOIN routers r ON r.id=v.routerId;
      CREATE INDEX temp.vl_router ON vl(router,e);
    ''')
    lines = {r[0]: r[1] for r in source.execute('SELECT id,name FROM lines')}
    cursor = source.execute('''
      SELECT r.radacctid, r.username, substr(r.acctstarttime,1,19) t0, r.acctsessiontime, r.acctinputoctets, r.acctoutputoctets,
        r.acctterminatecause, l.start_point_id, l.stop_point_id,
        (SELECT vl.line FROM vl WHERE vl.router=r.nasidentifier AND vl.e<=substr(r.acctstarttime,1,19) AND substr(r.acctstarttime,1,19)<vl.x
         ORDER BY vl.e DESC LIMIT 1) line
      FROM radacct r LEFT JOIN radacct_locations l ON l.radacct_id=r.radacctid
      WHERE r.acctstarttime IS NOT NULL AND r.username IS NOT NULL''')
    first = {}
    for rows in iter(lambda: cursor.fetchmany(20000), []):
        values = []
        for _, person, t0, duration, octets_in, octets_out, cause, start_stop, stop_stop, line in rows:
            local = utc_to_local(t0)
            day = local.date().isoformat()
            octets = int(octets_in or 0) + int(octets_out or 0)
            values.append((day, local.hour, local.weekday(), person, lines.get(line), start_stop, stop_stop,
                           int(duration) if duration is not None else None, octets/1048576, cause))
            if person not in first or day < first[person]:
                first[person] = day
        db.executemany('INSERT INTO wifi_sessions VALUES (?,?,?,?,?,?,?,?,?,?)', values)
    profile = {r[0]: (r[1], age_band(r[2])) for r in source.execute('SELECT email,gender,birthDate FROM users WHERE email IS NOT NULL')}
    pending = {r[0] for r in source.execute("SELECT username FROM radusergroup WHERE groupname='pasajeros_verificacion_pendiente'")}
    db.executemany('INSERT INTO wifi_people VALUES (?,?,?,?,?)',
                   [(p, day, *(profile.get(p) or (None, None)), int(p in pending)) for p, day in first.items()])
    db.executemany('INSERT INTO wifi_warnings VALUES (?,?)',
                   [(utc_to_local(r[0]).date().isoformat(), r[1]) for r in source.execute('SELECT createdAt,warningType FROM basic_group_warning_logs WHERE createdAt IS NOT NULL')])
    db.executemany('INSERT INTO stops VALUES (?,?,?,?)',
                   [(r[0], (r[1] or '').strip(), float(r[2]), float(r[3])) for r in source.execute('SELECT id,address,lat,lng FROM points WHERE lat IS NOT NULL AND lng IS NOT NULL')])


if __name__ == '__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('--source-cache',type=Path)
    parser.add_argument('--force',action='store_true')
    args=parser.parse_args()
    prepare(args.source_cache,args.force)

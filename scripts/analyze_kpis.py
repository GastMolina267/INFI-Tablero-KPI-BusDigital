"""Reproduce aggregate checks and proposed portal KPI baselines.

Run after profile_dump.py, pointing --cache to its local SQLite cache.
No email addresses, MACs, or row-level identifiers are exported.
"""
from datetime import datetime, timedelta, timezone
from pathlib import Path
import argparse
import json
import sqlite3


def analyze(cache, output, reference):
    db = sqlite3.connect(cache)
    db.row_factory = sqlite3.Row
    local_tz = timezone(timedelta(hours=-3))
    def login_day(value):
        return datetime.fromisoformat(value).astimezone(local_tz).date().isoformat() if value else None
    db.create_function('localday', 1, login_day)
    db.execute('DROP TABLE IF EXISTS login_days')
    db.execute('CREATE TABLE login_days AS SELECT DISTINCT userId,localday(loginAt) day,source FROM user_login_histories')
    db.execute('CREATE INDEX login_days_period ON login_days(day,userId)')
    db.execute('CREATE INDEX IF NOT EXISTS indicators_user_match ON indicators(userId,advertisementId,platform,actionType,createdAt)')
    db.commit()
    def query(sql, parameters=()):
        return [dict(row) for row in db.execute(sql, parameters)]
    results = dict(timezone='UTC-3', analysis_start='2026-09-28', analysis_end_inclusive='2026-10-25',
                   raw_cutoff='2026-10-27', source='PRD_BUSDIGITAL_2026-10-27.dump',
                   population='Portal: usuarios con login registrado y eventos publicitarios; no representa toda la audiencia WiFi.',
                   filters='source/platform = portal; anuncios no nulos para publicidad; userId no nulo para alcance; semanas lunes-domingo; sin exclusiones adicionales de test no documentadas.')
    results['login_sources'] = query('SELECT source,count(*) events,count(DISTINCT userId) users,sum(userId IS NULL) null_users FROM user_login_histories GROUP BY source')
    results['login_months'] = query('SELECT substr(day,1,7) month,count(DISTINCT userId) users,count(*) user_source_days FROM login_days GROUP BY 1')
    results['login_daily'] = query("SELECT day,count(DISTINCT userId) users FROM login_days WHERE source='portal' GROUP BY 1")
    results['indicator_months'] = query("SELECT substr(datetime(createdAt,'-3 hours'),1,7) month,actionType,count(*) events FROM indicators GROUP BY 1,2 ORDER BY 1,2")
    results['indicator_daily'] = query("SELECT date(createdAt,'-3 hours') day,sum(actionType='view') views,sum(actionType='click') clicks FROM indicators WHERE platform='portal' AND createdAt>='2026-09-01' GROUP BY 1 ORDER BY 1")
    results['advertising_identity'] = query("SELECT actionType,platform,count(*) events,sum(userId IS NULL) anonymous_events,sum(retentionTime IS NULL) missing_retention FROM indicators GROUP BY 1,2")
    results['event_ids'] = query('SELECT (SELECT count(*)-count(DISTINCT id) FROM indicators) indicator_duplicate_ids,(SELECT count(*)-count(DISTINCT id) FROM user_login_histories) login_duplicate_ids')
    results['login_repetitions'] = query('SELECT count(*) groups,sum(n-1) additional_records,max(n) max_records_per_key FROM (SELECT count(*) n FROM user_login_histories GROUP BY userId,loginAt,source HAVING count(*)>1)')
    results['login_repetition_dates'] = query('SELECT substr(loginAt,1,10) day,count(*) groups,sum(n-1) additional_records FROM (SELECT loginAt,count(*) n FROM user_login_histories GROUP BY userId,loginAt,source HAVING count(*)>1) GROUP BY 1')
    results['event_repetitions'] = query('SELECT count(*) groups,coalesce(sum(n-1),0) additional_records FROM (SELECT count(*) n FROM indicators GROUP BY userId,advertisementId,actionType,platform,createdAt HAVING count(*)>1)')
    results['orphans'] = query('''SELECT
      (SELECT count(*) FROM indicators i LEFT JOIN users u ON u.id=i.userId WHERE i.userId IS NOT NULL AND u.id IS NULL) indicator_user,
      (SELECT count(*) FROM indicators i LEFT JOIN advertisements a ON a.id=i.advertisementId WHERE i.advertisementId IS NOT NULL AND a.id IS NULL) indicator_ad,
      (SELECT count(*) FROM user_login_histories l LEFT JOIN users u ON u.id=l.userId WHERE l.userId IS NOT NULL AND u.id IS NULL) login_user''')
    results['weeks'] = []
    for start in ['2026-09-28','2026-10-05','2026-10-12','2026-10-19']:
        dt = datetime.fromisoformat(start)
        end = (dt+timedelta(days=7)).date().isoformat()
        previous = (dt-timedelta(days=7)).date().isoformat()
        current_users = {r[0] for r in db.execute("SELECT DISTINCT userId FROM login_days WHERE source='portal' AND day>=? AND day<?", (start,end))}
        previous_users = {r[0] for r in db.execute("SELECT DISTINCT userId FROM login_days WHERE source='portal' AND day>=? AND day<?", (previous,start))}
        # Stored naive indicator timestamps are treated as UTC. This convention
        # is checked against every overlapping complete day in the reference.
        begin_utc = start+' 03:00:00'
        end_utc = end+' 03:00:00'
        ev = query('''SELECT sum(actionType='view') views,sum(actionType='click') clicks,
          count(DISTINCT CASE WHEN actionType='view' THEN userId END) known_reach,
          sum(actionType='view' AND userId IS NULL) anonymous_views,
          count(DISTINCT CASE WHEN actionType='click' THEN userId END) click_users
          FROM indicators WHERE platform='portal' AND advertisementId IS NOT NULL AND createdAt>=? AND createdAt<?''', (begin_utc,end_utc))[0]
        results['weeks'].append(dict(start=start,end_exclusive=end,previous_start=previous,
            active=len(current_users),previous_active=len(previous_users),returning=len(current_users & previous_users),
            retention_pct=100*len(current_users & previous_users)/len(previous_users),
            ctr_pct=100*ev['clicks']/ev['views'],identified_view_pct=100*(ev['views']-ev['anonymous_views'])/ev['views'],**ev))
    results['period_indicators'] = query('''SELECT actionType,platform,count(*) events,count(DISTINCT userId) users,sum(userId IS NULL) anonymous_events
      FROM indicators WHERE createdAt>='2026-09-28 03:00:00' AND createdAt<'2026-10-26 03:00:00' GROUP BY 1,2''')
    results['period_click_linkage'] = query('''SELECT count(*) clicks,
      sum(NOT EXISTS(SELECT 1 FROM indicators v WHERE v.actionType='view' AND v.platform=i.platform
        AND v.advertisementId=i.advertisementId AND v.userId=i.userId AND v.createdAt<=i.createdAt
        AND v.createdAt>=datetime(i.createdAt,'-1 day'))) without_same_user_ad_view_in_prior_24h
      FROM indicators i WHERE actionType='click' AND platform='portal'
        AND createdAt>='2026-09-28 03:00:00' AND createdAt<'2026-10-26 03:00:00' ''')
    results['period_repetitions'] = query('''SELECT count(*) groups,coalesce(sum(n-1),0) additional_records
      FROM(SELECT count(*) n FROM indicators WHERE platform='portal' AND createdAt>='2026-09-28 03:00:00'
        AND createdAt<'2026-10-26 03:00:00' GROUP BY userId,advertisementId,actionType,platform,createdAt HAVING count(*)>1)''')
    results['by_ad'] = query('''SELECT substr(advertisementId,1,8) ad_code,sum(actionType='view') views,
      sum(actionType='click') clicks,count(DISTINCT CASE WHEN actionType='view' THEN userId END) known_reach
      FROM indicators WHERE platform='portal' AND advertisementId IS NOT NULL
        AND createdAt>='2026-09-28 03:00:00' AND createdAt<'2026-10-26 03:00:00' GROUP BY 1''')
    if reference.exists():
        ref = json.loads(reference.read_text(encoding='utf-8'))
        expected = {r[0]:r[1] for r in ref['ads']['dias'] if '2026-09-28'<=r[0]<'2026-10-27'}
        comparisons = []
        for offset in [0,-3]:
            observed = dict(db.execute("SELECT date(createdAt,? || ' hours'),count(*) FROM indicators WHERE actionType='view' GROUP BY 1",(str(offset),)))
            differences = [abs(observed.get(day,0)-count) for day,count in expected.items()]
            comparisons.append(dict(offset_hours=offset,compared_days=len(differences),exact_matching_days=sum(d==0 for d in differences),absolute_count_difference=sum(differences)))
        results['timezone_reference_check'] = comparisons
        results['reference_snapshot'] = ref['snapshot']
        assert comparisons[1]['exact_matching_days'] == comparisons[1]['compared_days'] == 29
    assert results['orphans'] == [dict(indicator_user=0,indicator_ad=0,login_user=0)]
    assert results['event_ids'] == [dict(indicator_duplicate_ids=0,login_duplicate_ids=0)]
    assert results['period_click_linkage'][0]['without_same_user_ad_view_in_prior_24h'] == 0
    results['interpretation'] = [
        'Las impresiones tienen un salto de registro el 25/09; la maqueta documenta ese cambio. No comparar CTR anteriores.',
        'El 27/10 está incompleto. Se usan cuatro semanas completas del 28/09 al 25/10.',
        'El alcance cuenta cuentas identificadas con view; no es una estimación de todas las personas.',
        'Retención = usuarios con login en dos semanas consecutivas / usuarios con login en la semana anterior. No es retención de todas las sesiones WiFi.',
        'El CTR usa eventos click/view. Hay una view anterior del mismo usuario y anuncio en las 24 h previas para cada clic del período; esto no demuestra atribución causal ni unicidad por impresión.',
        'Las cuentas de prueba no tienen una lista de exclusión documentada en los archivos; las bases se consideran preliminares hasta acordarla.',
        'La referencia contiene otra extracción, de noviembre. Solo se usan sus notas y el cotejo de fechas históricas; sus totales no se incorporan al dump.',
    ]
    output.mkdir(parents=True,exist_ok=True)
    (output/'kpi-baselines.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
    quality_keys=['timezone_reference_check','advertising_identity','event_ids','login_repetitions','login_repetition_dates','event_repetitions','orphans','period_click_linkage','period_repetitions']
    (output/'quality-checks.json').write_text(json.dumps({k:results[k] for k in quality_keys},ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({k:results[k] for k in ['weeks','period_indicators','by_ad','timezone_reference_check']},ensure_ascii=False,indent=2))
    db.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--cache',type=Path,required=True)
    parser.add_argument('--output',type=Path,default=Path('analysis'))
    parser.add_argument('--reference',type=Path,default=Path('maqueta/comercial.json'))
    args=parser.parse_args()
    analyze(args.cache,args.output,args.reference)

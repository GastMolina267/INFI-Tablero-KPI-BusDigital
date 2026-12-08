"""Read-only aggregate queries for the agreed KPI and on-board WiFi audience. Standard library only."""
from contextlib import closing
from datetime import date, timedelta
from functools import lru_cache
import json
from pathlib import Path
import sqlite3


def ratio(numerator, denominator):
    return 100*numerator/denominator if denominator else None


class DashboardService:
    def __init__(self, database):
        self.database=Path(database).resolve()
        with closing(self.connect()) as db:
            self.meta={row[0]:json.loads(row[1]) for row in db.execute('SELECT key,value FROM metadata')}
            self.ads=[dict(r) for r in db.execute('SELECT id,name,duration FROM ads ORDER BY id')]
            tables={r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        # Older local databases (or minimal fixtures) may lack the WiFi tables; their KPI stay null.
        self.has_wifi={'wifi_sessions','wifi_people'}<=tables
        self.ad_ids={ad['id'] for ad in self.ads}

    def connect(self):
        db=sqlite3.connect(self.database.as_uri()+'?mode=ro',uri=True)
        db.row_factory=sqlite3.Row
        return db

    def validate(self,start,end,ad):
        try:
            first,last=date.fromisoformat(start),date.fromisoformat(end)
        except (ValueError,TypeError):
            raise ValueError('Las fechas deben tener formato AAAA-MM-DD.') from None
        if first>last:
            raise ValueError('La fecha inicial debe ser anterior o igual a la final.')
        if start<self.meta['stable_from'] or end>self.meta['cutoff']:
            raise ValueError(f"Elegí fechas entre {self.meta['stable_from']} y {self.meta['cutoff']}.")
        if ad and ad not in self.ad_ids:
            raise ValueError('El anuncio seleccionado no existe en este dump.')
        return first,last

    @staticmethod
    def people(db,start,end):
        return {row[0] for row in db.execute("SELECT DISTINCT person FROM logins WHERE source='portal' AND day BETWEEN ? AND ?",(start,end))}

    @staticmethod
    def riders(db,start,end):
        return {row[0] for row in db.execute('SELECT DISTINCT person FROM wifi_sessions WHERE day BETWEEN ? AND ?',(start,end))}

    def wifi_metrics(self,db,start,end,previous_start,previous_end,portal_active):
        empty=dict(wifi_users=None,wifi_previous=None,wifi_returning=None,wifi_retention=None,wifi_new=None,
                   wifi_sessions=None,wifi_gb=None,penetration=None)
        if not self.has_wifi:return empty
        current=self.riders(db,start,end);previous=self.riders(db,previous_start,previous_end)
        row=db.execute('SELECT COUNT(*),COALESCE(SUM(mb),0) FROM wifi_sessions WHERE day BETWEEN ? AND ?',(start,end)).fetchone()
        new=db.execute('SELECT COUNT(*) FROM wifi_people WHERE first_day BETWEEN ? AND ?',(start,end)).fetchone()[0]
        # Sessions are comparable only after the 24-25/09 instrumentation change.
        comparable=previous_start>=self.meta['stable_from']
        return dict(wifi_users=len(current),wifi_previous=len(previous),wifi_returning=len(current&previous),
                    wifi_retention=ratio(len(current&previous),len(previous)) if comparable else None,
                    wifi_new=new,wifi_sessions=row[0],wifi_gb=row[1]/1024,penetration=ratio(portal_active,len(current)))

    def metrics(self,db,start,end,ad=None):
        begin=date.fromisoformat(start);finish=date.fromisoformat(end)
        days=(finish-begin).days+1
        previous_start=(begin-timedelta(days=days)).isoformat()
        previous_end=(begin-timedelta(days=1)).isoformat()
        current=self.people(db,start,end)
        previous=self.people(db,previous_start,previous_end)
        where="platform='portal' AND ad IS NOT NULL AND day BETWEEN ? AND ?"
        args=[start,end]
        if ad:
            where+=' AND ad=?';args.append(ad)
        row=dict(db.execute(f'''SELECT
          COALESCE(SUM(action='view'),0) views,COALESCE(SUM(action='click'),0) clicks,
          COUNT(DISTINCT CASE WHEN action='view' THEN person END) reach,
          COALESCE(SUM(action='view' AND person IS NULL),0) anonymous
          FROM events WHERE {where}''',args).fetchone())
        complete_cohort=previous_start>=self.meta.get('first_login','0001-01-01')
        return dict(active=len(current),previous_active=len(previous),returning=len(current&previous),
                    retention=ratio(len(current&previous),len(previous)) if complete_cohort else None,ctr=ratio(row['clicks'],row['views']),
                    identified=ratio(row['views']-row['anonymous'],row['views']),**row,
                    **self.wifi_metrics(db,start,end,previous_start,previous_end,len(current)))

    @lru_cache(maxsize=256)
    def dashboard(self,start,end,ad=None):
        first,last=self.validate(start,end,ad)
        days=(last-first).days+1
        prev_first=first-timedelta(days=days);prev_last=first-timedelta(days=1)
        with closing(self.connect()) as db:
            current=self.metrics(db,start,end,ad)
            previous=self.metrics(db,prev_first.isoformat(),prev_last.isoformat(),ad)
            args=[start,end];ad_clause=''
            if ad:ad_clause=' AND ad=?';args.append(ad)
            advertising={r['day']:dict(r) for r in db.execute(f'''SELECT day,
              SUM(action='view') views,SUM(action='click') clicks,
              COUNT(DISTINCT CASE WHEN action='view' THEN person END) reach,
              SUM(action='view' AND person IS NULL) anonymous
              FROM events WHERE platform='portal' AND ad IS NOT NULL AND day BETWEEN ? AND ? {ad_clause} GROUP BY day''',args)}
            audience={r['day']:r['active'] for r in db.execute("SELECT day,COUNT(DISTINCT person) active FROM logins WHERE source='portal' AND day BETWEEN ? AND ? GROUP BY day",(start,end))}
            onboard={r[0]:(r[1],r[2]) for r in db.execute('SELECT day,COUNT(DISTINCT person),COUNT(*) FROM wifi_sessions WHERE day BETWEEN ? AND ? GROUP BY day',(start,end))} if self.has_wifi else {}
            daily=[]
            for offset in range(days):
                day=(first+timedelta(days=offset)).isoformat()
                values=advertising.get(day,dict(views=0,clicks=0,reach=0,anonymous=0))
                riders,sessions=onboard.get(day,(0,0)) if self.has_wifi else (None,None)
                daily.append(dict(day=day,active=audience.get(day,0),views=values['views'],clicks=values['clicks'],
                                  reach=values['reach'],anonymous=values['anonymous'],ctr=ratio(values['clicks'],values['views']),
                                  wifi_users=riders,wifi_sessions=sessions))
            by_ad=[]
            for advertisement in self.ads:
                if ad and advertisement['id']!=ad:continue
                rows=dict(db.execute('''SELECT COALESCE(SUM(action='view'),0) views,
                  COALESCE(SUM(action='click'),0) clicks,
                  COUNT(DISTINCT CASE WHEN action='view' THEN person END) reach
                  FROM events WHERE platform='portal' AND ad=? AND day BETWEEN ? AND ?''',(advertisement['id'],start,end)).fetchone())
                by_ad.append(dict(**advertisement,**rows,ctr=ratio(rows['clicks'],rows['views'])))
            weekly=[]
            monday=first-timedelta(days=first.weekday())
            while monday<=last:
                sunday=monday+timedelta(days=6)
                complete=monday>=first and sunday<=last and sunday<date.fromisoformat(self.meta['cutoff'])
                a=max(monday,first);b=min(sunday,last)
                observed=self.metrics(db,a.isoformat(),b.isoformat(),ad)
                weekly.append(dict(start=a.isoformat(),end=b.isoformat(),complete=complete,**observed))
                monday+=timedelta(days=7)
        notes=[]
        if end==self.meta['cutoff']:notes.append('El 27/10 es parcial: datos hasta las 15:36 de Córdoba.')
        if prev_first.isoformat()<self.meta['stable_from']:notes.append('El período anterior atraviesa el cambio de registro del 25/09; la publicidad no se compara y la cohorte de retención requiere cautela.')
        if prev_first.isoformat()<self.meta.get('first_login','0001-01-01'):notes.append('La cohorte anterior comienza antes del historial de accesos disponible. La retención no es calculable para este intervalo.')
        if first.weekday()!=0 or days!=7:notes.append('Período personalizado: acceso y alcance son únicos del intervalo; las metas de volumen son semanales.')
        if ad:notes.append('El filtro de anuncio afecta publicidad. Acceso, retención y audiencia WiFi conservan todo el portal.')
        return dict(period=dict(start=start,end=end,days=days,previous_start=prev_first.isoformat(),previous_end=prev_last.isoformat(),
                                full_week=first.weekday()==0 and days==7 and end<self.meta['cutoff'],
                                partial=end==self.meta['cutoff'],advertising_comparable=prev_first.isoformat()>=self.meta['stable_from'],
                                retention_comparable=(prev_first-timedelta(days=days)).isoformat()>=self.meta['stable_from'],
                                cohort_comparable=prev_first.isoformat()>=self.meta['stable_from']),
                    ad=ad,current=current,previous=previous,daily=daily,weekly=weekly,ads=by_ad,notes=notes)

    @lru_cache(maxsize=128)
    def onboard(self,start,end):
        """Descriptive WiFi aggregates for the selected period: when, where and how riders connect."""
        self.validate(start,end,None)
        if not self.has_wifi:raise ValueError('La base local no incluye los datos de WiFi. Reimportá el dump.')
        period=(start,end)
        with closing(self.connect()) as db:
            q=lambda sql,args=period:db.execute(sql,args).fetchall()
            totals=dict(q('''SELECT COUNT(*) sessions,COUNT(DISTINCT person) users,SUM(line IS NOT NULL) with_line,
              SUM(start_stop IS NOT NULL) with_stop,COALESCE(SUM(mb),0)/1024 gb,AVG(duration)/60.0 minutes
              FROM wifi_sessions WHERE day BETWEEN ? AND ?''')[0])
            heatmap=[[0]*24 for _ in range(7)]
            for weekday,hour,sessions in q('SELECT weekday,hour,COUNT(*) FROM wifi_sessions WHERE day BETWEEN ? AND ? GROUP BY weekday,hour'):
                heatmap[weekday][hour]=sessions
            lines=[dict(line=r[0],sessions=r[1],users=r[2],minutes=r[3]/60 if r[3] is not None else None) for r in q('''
              SELECT line,COUNT(*),COUNT(DISTINCT person),AVG(duration) FROM wifi_sessions
              WHERE day BETWEEN ? AND ? AND line IS NOT NULL GROUP BY line ORDER BY 3 DESC''')]
            def stops(column,limit):
                return [dict(address=r[0],lat=r[1],lng=r[2],sessions=r[3]) for r in q(f'''
                  SELECT s.address,s.lat,s.lng,COUNT(*) FROM wifi_sessions w JOIN stops s ON s.id=w.{column}
                  WHERE w.day BETWEEN ? AND ? GROUP BY s.id ORDER BY 4 DESC LIMIT {limit}''')]
            frequency=dict(q('''SELECT CASE WHEN d=1 THEN '1' WHEN d=2 THEN '2' WHEN d<=4 THEN '3-4' WHEN d<=7 THEN '5-7' ELSE '8+' END b,COUNT(*)
              FROM (SELECT person,COUNT(DISTINCT day) d FROM wifi_sessions WHERE day BETWEEN ? AND ? GROUP BY person) GROUP BY b'''))
            duration=dict(q('''SELECT CASE WHEN duration<60 THEN '<1' WHEN duration<300 THEN '1-5' WHEN duration<900 THEN '5-15'
              WHEN duration<1800 THEN '15-30' WHEN duration<3600 THEN '30-60' ELSE '60+' END b,COUNT(*)
              FROM wifi_sessions WHERE day BETWEEN ? AND ? AND duration IS NOT NULL GROUP BY b'''))
            data=dict(q('''SELECT CASE WHEN mb<1 THEN '<1' WHEN mb<10 THEN '1-10' WHEN mb<50 THEN '10-50' WHEN mb<200 THEN '50-200' ELSE '200+' END b,COUNT(*)
              FROM wifi_sessions WHERE day BETWEEN ? AND ? GROUP BY b'''))
            causes=dict(q("SELECT COALESCE(cause,'Sin dato'),COUNT(*) FROM wifi_sessions WHERE day BETWEEN ? AND ? GROUP BY 1"))
            people='SELECT DISTINCT person FROM wifi_sessions WHERE day BETWEEN ? AND ?'
            profile=q(f'''SELECT CASE WHEN age_band IS NULL THEN 'sin_vincular' ELSE COALESCE(gender,'sin_dato') END g,
              COALESCE(age_band,'sin_vincular') a,SUM(pending),COUNT(*)
              FROM wifi_people WHERE person IN ({people}) GROUP BY g,a''')
            gender,age={},{};pending=linked=0
            for g,a,p,n in profile:
                pending+=p
                if g=='sin_vincular' and a=='sin_vincular':continue
                linked+=n;gender[g]=gender.get(g,0)+n;age[a]=age.get(a,0)+n
            warnings={}
            for day,kind,n in q('SELECT day,type,COUNT(*) FROM wifi_warnings WHERE day BETWEEN ? AND ? GROUP BY day,type'):
                warnings.setdefault(day,{})[kind]=n
            new=db.execute('SELECT COUNT(*) FROM wifi_people WHERE first_day BETWEEN ? AND ?',period).fetchone()[0]
            boarding=stops('start_stop',40);alighting=stops('stop_stop',10)
        users=totals['users']
        return dict(period=dict(start=start,end=end),totals=dict(**totals,new=new,returning=users-new,pending=pending,linked=linked,
                    line_coverage=ratio(totals['with_line'],totals['sessions']),stop_coverage=ratio(totals['with_stop'],totals['sessions']),
                    profile_coverage=ratio(linked,users),pending_share=ratio(pending,users)),
                    heatmap=heatmap,lines=lines,boarding=boarding,alighting=alighting,
                    frequency=frequency,duration=duration,data=data,causes=causes,gender=gender,age=age,
                    warnings=[dict(day=d,time=v.get('time',0),consumption=v.get('consumption',0)) for d,v in sorted(warnings.items())])

    def metadata(self):
        return {**self.meta,'ads':self.ads}

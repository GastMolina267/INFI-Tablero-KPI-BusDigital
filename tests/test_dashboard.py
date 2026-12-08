from pathlib import Path
import json
import sqlite3
import tempfile
import unittest
from dashboard_service import DashboardService


class CalculationTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.path=Path(self.temp.name)/'fixture.sqlite'
        db=sqlite3.connect(self.path)
        db.executescript('''CREATE TABLE events(day TEXT,ad TEXT,person TEXT,action TEXT,platform TEXT);
        CREATE TABLE logins(day TEXT,person TEXT,source TEXT);CREATE TABLE ads(id TEXT,name TEXT,duration INTEGER);
        CREATE TABLE metadata(key TEXT,value TEXT);''')
        db.executemany('INSERT INTO metadata VALUES (?,?)',[(k,json.dumps(v)) for k,v in {'stable_from':'2026-09-25','cutoff':'2026-10-27','first_login':'2026-08-26'}.items()])
        db.executemany('INSERT INTO ads VALUES (?,?,?)',[('ad-a','Anuncio A',5),('ad-b','Anuncio B',7)])
        db.executemany('INSERT INTO logins VALUES (?,?,?)',[
            ('2026-10-12','returning','portal'),('2026-10-18','previous-only','portal'),
            ('2026-10-19','returning','portal'),('2026-10-20','returning','portal'),
            ('2026-10-25','new','portal'),('2026-10-25','new','portal'),
            ('2026-10-25','app-only','app'),('2026-10-26','outside','portal')])
        db.executemany('INSERT INTO events VALUES (?,?,?,?,?)',[
            ('2026-10-19','ad-a','returning','view','portal'),('2026-10-20','ad-a','returning','view','portal'),
            ('2026-10-20','ad-a',None,'view','portal'),('2026-10-20','ad-a','returning','click','portal'),
            ('2026-10-25','ad-b','returning','view','portal'),('2026-10-25','ad-b','new','view','portal'),
            ('2026-10-25','ad-b','app-only','view','app'),('2026-10-26','ad-b','outside','view','portal')])
        db.executescript('''CREATE TABLE wifi_sessions(day TEXT,hour INTEGER,weekday INTEGER,person TEXT,line TEXT,start_stop TEXT,stop_stop TEXT,duration INTEGER,mb REAL,cause TEXT);
        CREATE TABLE wifi_people(person TEXT,first_day TEXT,gender TEXT,age_band TEXT,pending INTEGER);
        CREATE TABLE wifi_warnings(day TEXT,type TEXT);CREATE TABLE stops(id TEXT,address TEXT,lat REAL,lng REAL);''')
        db.executemany('INSERT INTO wifi_sessions VALUES (?,?,?,?,?,?,?,?,?,?)',[
            ('2026-10-13',8,1,'rider-1','12','stop-a',None,600,10.0,'Lost-Service'),
            ('2026-10-14',9,2,'rider-2','40',None,None,300,2.0,'Session-Timeout'),
            ('2026-10-19',8,0,'rider-1','12','stop-a','stop-b',400,1.0,'Lost-Service'),
            ('2026-10-20',13,1,'rider-1',None,'stop-b',None,1200,60.0,'Lost-Service'),
            ('2026-10-21',13,2,'rider-3','12','stop-a',None,30,.5,'Session-Timeout'),
            ('2026-10-21',18,2,'rider-3','40',None,None,4000,250.0,None),
            ('2026-10-26',8,0,'outside',None,None,None,60,1.0,'Lost-Service')])
        db.executemany('INSERT INTO wifi_people VALUES (?,?,?,?,?)',[
            ('rider-1','2026-10-13','female','18-24',0),('rider-2','2026-10-14',None,None,1),
            ('rider-3','2026-10-21',None,'sin_dato',1),('outside','2026-10-26',None,None,0)])
        db.executemany('INSERT INTO wifi_warnings VALUES (?,?)',[('2026-10-21','time'),('2026-10-21','time'),('2026-10-22','consumption')])
        db.executemany('INSERT INTO stops VALUES (?,?,?,?)',[('stop-a','Av. Colón 100',-31.41,-64.18),('stop-b','Patio Olmos',-31.42,-64.19)])
        db.commit();db.close();self.service=DashboardService(self.path)

    def tearDown(self):self.temp.cleanup()

    def test_distinct_period_people_are_not_sum_of_days(self):
        data=self.service.dashboard('2026-10-19','2026-10-25')
        self.assertEqual(data['current']['active'],2)
        self.assertEqual(sum(r['active'] for r in data['daily']),3)
        self.assertEqual(data['current']['reach'],2)

    def test_retention_uses_previous_cohort(self):
        c=self.service.dashboard('2026-10-19','2026-10-25')['current']
        self.assertEqual((c['returning'],c['previous_active'],c['retention']),(1,2,50))

    def test_filter_ad_does_not_change_audience(self):
        data=self.service.dashboard('2026-10-19','2026-10-25','ad-a')['current']
        self.assertEqual((data['active'],data['retention'],data['reach'],data['views']),(2,50,1,3))
        self.assertAlmostEqual(data['ctr'],100/3)

    def test_anonymous_views_are_in_ctr_but_not_reach(self):
        c=self.service.dashboard('2026-10-19','2026-10-25')['current']
        self.assertEqual((c['views'],c['clicks'],c['anonymous'],c['reach']),(5,1,1,2))
        self.assertEqual(c['ctr'],20)

    def test_zero_denominators_stay_null(self):
        c=self.service.dashboard('2026-10-01','2026-10-07')['current']
        self.assertIsNone(c['ctr']);self.assertIsNone(c['retention']);self.assertIsNone(c['identified'])

    def test_partial_cutoff_is_flagged(self):
        data=self.service.dashboard('2026-10-21','2026-10-27')
        self.assertTrue(data['period']['partial']);self.assertFalse(data['period']['full_week'])

    def test_comparisons_crossing_instrumentation_are_flagged(self):
        p=self.service.dashboard('2026-09-28','2026-10-04')['period']
        self.assertFalse(p['advertising_comparable']);self.assertFalse(p['cohort_comparable'])

    def test_invalid_inputs_do_not_query_unknown_ads(self):
        for start,end,ad in [('2026-10-25','2026-10-19',None),('2026-09-01','2026-09-07',None),('2026-10-19','2026-10-25',"' OR 1=1")]:
            with self.assertRaises(ValueError):self.service.dashboard(start,end,ad)

    def test_incomplete_history_does_not_create_false_retention(self):
        db=sqlite3.connect(self.path)
        db.execute('INSERT INTO logins VALUES (?,?,?)',('2026-09-10','previous','portal'))
        db.commit();db.close()
        data=self.service.dashboard('2026-09-25','2026-10-27')
        self.assertEqual(data['current']['previous_active'],1)
        self.assertIsNone(data['current']['retention'])

    def test_wifi_riders_are_distinct_and_retention_uses_previous_cohort(self):
        data=self.service.dashboard('2026-10-19','2026-10-25')
        c=data['current']
        self.assertEqual((c['wifi_users'],c['wifi_previous'],c['wifi_returning'],c['wifi_new'],c['wifi_sessions']),(2,2,1,1,4))
        self.assertEqual(c['wifi_retention'],50)
        self.assertEqual(sum(r['wifi_users'] for r in data['daily']),3)

    def test_penetration_compares_portal_accounts_with_riders(self):
        c=self.service.dashboard('2026-10-19','2026-10-25')['current']
        self.assertEqual(c['penetration'],100*c['active']/c['wifi_users'])

    def test_ad_filter_does_not_change_wifi_audience(self):
        everyone=self.service.dashboard('2026-10-19','2026-10-25')['current']
        filtered=self.service.dashboard('2026-10-19','2026-10-25','ad-a')['current']
        for key in ['wifi_users','wifi_retention','penetration']:self.assertEqual(everyone[key],filtered[key])

    def test_wifi_retention_is_not_compared_across_instrumentation(self):
        self.assertIsNone(self.service.dashboard('2026-09-25','2026-10-01')['current']['wifi_retention'])

    def test_onboard_aggregates_cover_every_session_once(self):
        o=self.service.onboard('2026-10-19','2026-10-25')
        self.assertEqual(sum(map(sum,o['heatmap'])),4)
        self.assertEqual(o['heatmap'][2][13],1)
        self.assertEqual({l['line']:l['users'] for l in o['lines']},{'12':2,'40':1})
        self.assertEqual(o['boarding'][0]['address'],'Av. Colón 100')
        self.assertEqual((o['totals']['new'],o['totals']['returning'],o['totals']['pending'],o['totals']['linked']),(1,1,1,2))
        self.assertEqual(o['gender'],{'female':1,'sin_dato':1})
        self.assertEqual(sum(o['duration'].values()),4);self.assertEqual(o['data']['200+'],1)
        self.assertEqual(o['warnings'],[dict(day='2026-10-21',time=2,consumption=0),dict(day='2026-10-22',time=0,consumption=1)])

    def test_onboard_contains_no_rider_identifiers(self):
        encoded=json.dumps(self.service.onboard('2026-10-19','2026-10-25'))
        for token in ['rider-','person','username','email']:self.assertNotIn(token,encoded)

    def test_database_without_wifi_tables_keeps_original_kpi(self):
        db=sqlite3.connect(self.path);db.executescript('DROP TABLE wifi_sessions;DROP TABLE wifi_people;');db.commit();db.close()
        c=DashboardService(self.path).dashboard('2026-10-19','2026-10-25')['current']
        self.assertEqual(c['active'],2);self.assertIsNone(c['wifi_users']);self.assertIsNone(c['penetration'])


class RealDumpRegression(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        database=Path(__file__).resolve().parents[1]/'.data/dashboard.sqlite'
        if not database.exists():raise unittest.SkipTest('Importá el dump para verificar la regresión de datos reales.')
        cls.service=DashboardService(database)

    def test_four_kpi_match_verified_baseline(self):
        c=self.service.dashboard('2026-10-19','2026-10-25')['current']
        self.assertEqual((c['active'],c['returning'],c['previous_active'],c['reach'],c['clicks'],c['views']),(2114,169,1899,2101,227,82056))
        self.assertAlmostEqual(c['retention'],169/1899*100)
        self.assertAlmostEqual(c['ctr'],227/82056*100)

    def test_four_week_union_matches_analytical_report(self):
        c=self.service.dashboard('2026-09-28','2026-10-25')['current']
        self.assertEqual((c['views'],c['clicks'],c['reach'],c['anonymous']),(296545,772,6856,93996))

    def test_wifi_kpi_match_verified_baseline(self):
        c=self.service.dashboard('2026-10-19','2026-10-25')['current']
        self.assertEqual((c['wifi_users'],c['wifi_returning'],c['wifi_previous'],c['wifi_new'],c['wifi_sessions']),(13215,8266,11887,3312,76463))
        self.assertAlmostEqual(c['wifi_retention'],8266/11887*100)
        self.assertAlmostEqual(c['penetration'],2114/13215*100)

    def test_api_contains_aggregates_without_person_identifiers(self):
        data=self.service.dashboard('2026-10-19','2026-10-25')
        encoded=json.dumps(data)
        self.assertNotIn('userId',encoded);self.assertNotIn('person',encoded)
        self.assertNotIn('email',encoded);self.assertNotIn('password',encoded)


if __name__=='__main__':unittest.main()

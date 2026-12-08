"""Read this PostgreSQL 17 custom archive without executing its SQL.

The reader is deliberately limited to archive v1.16 and zlib compression.
Format references: PostgreSQL REL_17_STABLE, pg_backup_archiver.c and
pg_backup_custom.c. No row-level personal data is written to the report.
"""
from __future__ import annotations

import argparse
from collections import Counter
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import re
import sqlite3
import zlib


class Archive:
    def __init__(self, path: Path):
        self.path = path
        self.f = path.open('rb')
        assert self.f.read(5) == b'PGDMP'
        self.version = tuple(self.f.read(3))
        assert self.version == (1, 16, 0), self.version
        self.int_size, self.off_size, self.fmt, self.compression = self.f.read(4)
        assert (self.int_size, self.off_size, self.fmt, self.compression) == (4, 8, 1, 1)
        second, minute, hour, day, month, year, dst = [self.integer() for _ in range(7)]
        self.header = dict(archive_version='1.16.0', database=self.string(),
                           server_version=self.string(), dump_version=self.string(),
                           created_at_source_timezone_unspecified=f'{year+1900:04}-{month+1:02}-{day:02}T{hour:02}:{minute:02}:{second:02}')
        self.entries = []
        for _ in range(self.integer()):
            entry = dict(id=self.integer(), had_dumper=self.integer())
            for key in ['tableoid', 'oid', 'tag', 'desc']:
                entry[key] = self.string()
            entry['section'] = self.integer()
            for key in ['definition', 'drop', 'copy', 'namespace', 'tablespace', 'tableam']:
                entry[key] = self.string()
            entry['relkind'] = self.integer()
            entry['owner'] = self.string()
            entry['with_oids'] = self.string()
            deps = []
            while (dep := self.string()) is not None:
                deps.append(int(dep))
            entry['deps'] = deps
            entry['offset_flag'] = self.f.read(1)[0]
            entry['offset'] = int.from_bytes(self.f.read(self.off_size), 'little')
            self.entries.append(entry)
        self.data_start = self.f.tell()

    def integer(self):
        sign = self.f.read(1)
        assert len(sign) == 1
        value = int.from_bytes(self.f.read(self.int_size), 'little')
        return -value if sign == b'\x01' else value

    def string(self):
        length = self.integer()
        if length == -1:
            return None
        assert 0 <= length < 10_000_000, (self.f.tell(), length)
        return self.f.read(length).decode('utf-8')

    def rows(self, entry):
        self.f.seek(entry['offset'])
        assert self.f.read(1) == b'\x01'
        assert self.integer() == entry['id']
        decoder = zlib.decompressobj()
        pending = b''
        ended = False
        while (length := self.integer()) != 0:
            assert 0 < length <= 10_000_000
            chunk = self.f.read(length)
            assert len(chunk) == length
            lines = (pending + decoder.decompress(chunk)).split(b'\n')
            pending = lines.pop()
            for line in lines:
                if ended and line == b'':
                    continue
                if line == b'\\.':
                    assert not ended
                    ended = True
                    continue
                assert not ended
                yield line.decode('utf-8').split('\t')
        pending += decoder.flush()
        assert decoder.eof and not decoder.unused_data
        assert ended, entry['tag']
        assert not pending, (entry['tag'], pending[:30])


SELECT = {
    'indicators': ['id','actionType','platform','createdAt','retentionTime','userId','advertisementId','shopId','zoneId','promotionId'],
    'advertisements': ['id','name','isActive','start','end','timesShown','duration','companyId','campaignId','adGroupId','createdAt'],
    'campaigns': ['id','name','status','startDate','endDate','isTrial','totalPrice','companyId','planId','createdAt'],
    'ad_groups': ['id','name','status','budget','campaignId','createdAt'],
    'promotions': ['id','name','status','promotionType','benefitType','capacity','startDate','endDate','amount','createdAt','deletedAt'],
    'redemptions': ['id','userId','promotionId','companyId','createdAt'],
    'notification_logs': ['id','clicked','sentAt','notificationId','userId'],
    'notifications': ['id','advertisementId','typeNotificationId','scheduledDate','isSent','createdAt','isActive'],
    'users': ['id','email','createdAt','isActive','gender','hasExtendedProfile','isAppInstalled','uninstalledAt','birthDate'],
    'user_analytics_events': ['id','eventType','timestamp','createdAt','userId'],
    'user_login_histories': ['id','userId','source','loginAt'],
    'user_radacct_sessions': ['id','radacctid','createdAt','userId'],
    'radacct': ['radacctid','username','nasidentifier','acctstarttime','acctstoptime','acctupdatetime','acctsessiontime','acctinputoctets','acctoutputoctets','acctterminatecause'],
    'radacct_locations': ['radacct_id','start_point_id','stop_point_id'],
    'radusergroup': ['username','groupname'],
    'basic_group_warning_logs': ['radacctid','warningType','createdAt'],
    'vehicle_line_history': ['entry_time','exit_time','vehicle_id','line_id'],
    'vehicles': ['id','routerId'],
    'routers': ['id','code'],
    'lines': ['id','name'],
    'points': ['id','isBusStop','lat','lng','address'],
    'companies': ['id','createdAt','deletedAt'],
    'shops': ['id','companyId'],
    'zones': ['id','name','isActive','type'],
    'user_survey_response': ['id','userId','surveyId','surveyQuestionId','defaultPossibleAnswerId','createdAt'],
}

# Account identifiers are reduced to a one-way key at read time so emails never reach the cache.
# The same key joins WiFi usernames, account emails and service groups.
PSEUDONYMIZED = {'username','email'}
def pseudonym(value):
    return None if value is None else hashlib.sha256(value.strip().lower().encode('utf-8')).hexdigest()[:20]

CATEGORIES = {'actionType','platform','eventType','source','status','promotionType','benefitType','isActive','isTrial','clicked','isSent','acctterminatecause','hasExtendedProfile','isAppInstalled'}
ESCAPES = {'t':'\t','n':'\n','r':'\r','b':'\b','f':'\f','v':'\v','\\':'\\'}
def unescape(value):
    if value == r'\N':
        return None
    return re.sub(r'\\([0-7]{1,3}|x[0-9a-fA-F]{1,2}|.)', lambda m: chr(int(m[1],16)) if m[1].startswith('x') and len(m[1])>1 else chr(int(m[1],8)) if m[1][0].isdigit() else ESCAPES.get(m[1],m[1]), value)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('dump', type=Path)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--cache', type=Path, required=True)
    args = parser.parse_args()
    archive = Archive(args.dump)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.cache.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(args.cache)
    db.execute('PRAGMA journal_mode=OFF')
    tables = {e['tag']: e for e in archive.entries if e['desc'] == 'TABLE'}
    report = dict(source=args.dump.name, size_bytes=args.dump.stat().st_size,
                  sha256=hashlib.file_digest(args.dump.open('rb'),'sha256').hexdigest(),
                  header=archive.header, tables=[])
    for entry in (e for e in archive.entries if e['desc'] == 'TABLE DATA'):
        name = entry['tag']
        definition = tables[name]['definition']
        types = {}
        for line in definition.splitlines()[1:-1]:
            match = re.match(r'\s+("[^"]+"|[\w]+)\s+(.+)', line)
            if match:
                types[match[1].strip('"')] = match[2]
        columns = [c.strip().strip('"') for c in entry['copy'].split('(',1)[1].rsplit(')',1)[0].split(',')]
        dates = [c for c in columns if re.match(r'(timestamp|date\b)', types.get(c,''))]
        cats = [c for c in columns if c in CATEGORIES]
        date_stats = {c:dict(min=None,max=None,non_null=0,daily=Counter()) for c in dates}
        counts = {c:Counter() for c in cats}
        nulls = Counter()
        selected = [c for c in SELECT.get(name,[]) if c in columns]
        if selected:
            db.execute(f'DROP TABLE IF EXISTS "{name}"')
            db.execute(f'CREATE TABLE "{name}" ('+', '.join(f'"{c}" TEXT' for c in selected)+')')
        indexes = {c:columns.index(c) for c in columns}
        batch = []
        n = 0
        for raw in archive.rows(entry):
            assert len(raw) == len(columns), (name,n,len(raw),len(columns))
            n += 1
            for c, value in zip(columns, raw):
                if value == r'\N':
                    nulls[c] += 1
            for c in dates:
                value = raw[indexes[c]]
                if value == r'\N':
                    continue
                stats = date_stats[c]
                stats['non_null'] += 1
                stats['min'] = min(stats['min'],value) if stats['min'] else value
                stats['max'] = max(stats['max'],value) if stats['max'] else value
                stats['daily'][value[:10]] += 1
            for c in cats:
                counts[c][raw[indexes[c]]] += 1
            if selected:
                batch.append(tuple(pseudonym(unescape(raw[indexes[c]])) if c in PSEUDONYMIZED else unescape(raw[indexes[c]]) for c in selected))
                if len(batch) >= 5000:
                    db.executemany(f'INSERT INTO "{name}" VALUES ('+','.join('?' for _ in selected)+')',batch)
                    batch.clear()
        if batch:
            db.executemany(f'INSERT INTO "{name}" VALUES ('+','.join('?' for _ in selected)+')',batch)
        db.commit()
        report['tables'].append(dict(name=name, rows=n, columns=columns,
                                     nulls=dict(nulls), dates=date_stats,
                                     categories={c:dict(v) for c,v in counts.items()}))
        print(json.dumps(dict(table=name,rows=n,dates={c:{k:v for k,v in st.items() if k!='daily'} for c,st in date_stats.items()})),flush=True)
    report['validation'] = dict(table_definitions=len(tables),table_data_blocks=len(report['tables']),
                                rows=sum(t['rows'] for t in report['tables']),
                                nonempty_tables=sum(t['rows']>0 for t in report['tables']),
                                all_copy_column_counts_valid=True,all_zlib_streams_complete=True)
    args.output.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    db.close()
    print(json.dumps(report['validation']))


if __name__ == '__main__':
    main()

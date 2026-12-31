import importlib.util
import json
import sqlite3
import tempfile
from pathlib import Path
from unittest.mock import patch

import deploy as d

ROOT=Path(__file__).resolve().parent
OLD_APP=b'// Original app fixture'
OLD_SERVER=b'// function operate allClubs saveClub BEGIN IMMEDIATE auth(init) DatabaseSync SELECT data FROM clubs'
OLD_MODEL=b'// Original model fixture'
NEW={k:(ROOT/k).read_bytes() for k in d.FILES}
assert all(d.digest(v)==d.FILES[k] for k,v in NEW.items())
BASE_SCHEMA="""
CREATE TABLE users(id TEXT PRIMARY KEY,state TEXT NOT NULL);
CREATE TABLE clubs(id TEXT PRIMARY KEY,data TEXT NOT NULL);
CREATE TABLE files(id TEXT PRIMARY KEY,club TEXT,type TEXT,data BLOB);
CREATE TABLE people(id TEXT PRIMARY KEY,name TEXT,handle TEXT,joined INTEGER,ads INTEGER,changed INTEGER);
CREATE TABLE forms(id TEXT PRIMARY KEY,data TEXT);
CREATE TABLE messages(id INTEGER PRIMARY KEY,uid TEXT,name TEXT,body TEXT,created INTEGER);
CREATE TABLE previews(uid TEXT,author TEXT,expires INTEGER,PRIMARY KEY(uid,author));
CREATE TABLE sales(ref TEXT PRIMARY KEY,author TEXT,uid TEXT,gross INTEGER,net INTEGER,paid INTEGER,created INTEGER);
CREATE TABLE withdrawals(id TEXT PRIMARY KEY,author TEXT,amount INTEGER,status TEXT,created INTEGER,ref TEXT UNIQUE);
CREATE TABLE config(id INTEGER PRIMARY KEY,fee INTEGER,percent INTEGER);
CREATE TABLE audit(uid TEXT,action TEXT,target TEXT,created INTEGER);
"""

def fixture(root, extra=False):
    app=root/'app'; app.mkdir()
    for k,b in [('app.js',OLD_APP),('server.mjs',OLD_SERVER),('model.js',OLD_MODEL),('style.css',b'old'),('platform.html',b'old')]:
        (app/k).write_bytes(b)
    db=root/'clubs.sqlite'
    with sqlite3.connect(db) as con:
        con.executescript(BASE_SCHEMA)
        con.execute('INSERT INTO people VALUES(?,?,?,?,?,?)',('5','Test','test',1,0,1))
        con.execute('INSERT INTO clubs VALUES(?,?)',('club',json.dumps({'v':3,'owner':'5','members':{'5':999},'posts':[]})))
        if extra:
            con.executescript('CREATE TABLE unsupported(id INTEGER); INSERT INTO unsupported VALUES(1);')
    return app,db

def exercise(rollback=False,unknown=False):
    with tempfile.TemporaryDirectory(prefix='ct-test-') as tmp:
        root=Path(tmp)
        app,db=fixture(root,unknown)
        original={p.name:p.read_bytes() for p in app.iterdir()}
        calls=[]
        def run(cmd,data=None,timeout=90,required=True):
            if cmd[0]=='node':
                return actual(cmd,data,timeout,required)
            calls.append(cmd[0]);return ''
        def request(url,limit=2000000):
            return OLD_APP if url.startswith(d.DOMAIN) else NEW[url.split('/')[-1]]
        def health(h,version=None,tries=6):
            if rollback and version:return False
            return True
        actual=d.run
        original_mkdtemp=tempfile.mkdtemp
        actual_disk=d.shutil.disk_usage
        def mkdtemp(prefix='',dir=None):return original_mkdtemp(prefix=prefix,dir=root)
        with patch.object(d,'KNOWN_APP',{d.digest(OLD_APP)}),patch.object(d.shutil,'disk_usage',lambda _:actual_disk(root)),patch.object(d,'discover',lambda:[(app,db,{'BOT_TOKEN':'fixture','ADMIN_ID':'5'},['node'],['stop'],['start'])]),patch.object(d,'request',request),patch.object(d,'health',health),patch.object(d,'run',run),patch.object(d.os,'geteuid',lambda:0),patch.object(d.tempfile,'mkdtemp',mkdtemp):
            try:
                d.main()
                assert not rollback and not unknown
                assert (app/'app.js').read_bytes()==NEW['app.js']
                assert (app/'features.mjs').read_bytes()==NEW['features.mjs']
                assert calls==['stop','start']
                assert len(list(root.glob('continental-safe-backup-*/database.sqlite')))==1
            except d.Blocked as e:
                assert rollback or unknown, str(e)
                assert {p.name:p.read_bytes() for p in app.iterdir()}==original
                assert calls==(['stop','start','stop','start'] if rollback else []),calls
        assert d.inspect_database(db)['people']==1 if not unknown else True

exercise()
exercise(rollback=True)
exercise(unknown=True)
def exercise_fallback():
    legacy=b'legacy app'
    script=b'legacy patch'
    called=[]
    def digest(raw):
        if raw==legacy:return "59c9e1afcb57b8172c7ea2a7997c34b8614e432c1184daa186b56b3c4f0037d1"
        if raw==script:return "1c9dd59d33e5d2d7e81e5e7bfc190dc0a7790fa843102ed7d3ab7d80d9da6c49"
        return actual(raw)
    def request(url):
        return legacy if url.startswith(d.DOMAIN) else script
    def run_path(path):
        assert Path(path).read_bytes()==script
        return {'main':lambda:called.append('patch')}
    actual=d.digest
    with patch.object(d,'digest',digest),patch.object(d,'request',request),patch.object(d.runpy,'run_path',run_path):
        assert d.safe_fallback('legacy schema')
    assert called==['patch']
    with patch.object(d,'request',lambda _: b'unknown version'):
        assert not d.safe_fallback('unknown schema')
    with patch.object(d,'digest',digest),patch.object(d,'request',lambda url: legacy if url.startswith(d.DOMAIN) else b'tampered patch'),patch.object(d.runpy,'run_path',run_path):
        try:
            d.safe_fallback('legacy schema')
        except d.Blocked:
            pass
        else:
            raise AssertionError('tampered patch accepted')
    assert called==['patch']

exercise_fallback()
print('Deployment preflight, backup, rollback, schema refusal and guarded fallback passed.')

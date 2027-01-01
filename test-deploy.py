import hashlib
import hmac
import os
import socket
import subprocess
import time
import urllib.request
import urllib.parse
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

LEGACY_SCHEMA="""
ALTER TABLE withdrawals ADD COLUMN wallet TEXT;
CREATE TABLE channel_settings(club TEXT PRIMARY KEY,reactions INTEGER);
CREATE TABLE channel_votes(club TEXT,post TEXT,uid TEXT,vote INTEGER,PRIMARY KEY(club,post,uid));
CREATE TABLE chat_edits(mid INTEGER PRIMARY KEY,edited INTEGER);
CREATE TABLE chat_mutes(uid TEXT PRIMARY KEY,until INTEGER);
CREATE TABLE chat_pins(mid INTEGER PRIMARY KEY);
CREATE TABLE club_chat_mutes(club TEXT,uid TEXT,until INTEGER,PRIMARY KEY(club,uid));
CREATE TABLE club_chat_pins(club TEXT,mid INTEGER,PRIMARY KEY(club,mid));
CREATE TABLE club_message_meta(club TEXT,mid INTEGER,reply INTEGER,edited INTEGER,PRIMARY KEY(club,mid));
CREATE TABLE club_messages(id INTEGER PRIMARY KEY,club TEXT,uid TEXT,name TEXT,body TEXT,created INTEGER);
CREATE TABLE club_reactions(club TEXT,mid INTEGER,uid TEXT,emoji TEXT,PRIMARY KEY(club,mid,uid,emoji));
CREATE TABLE test_subscriptions(uid TEXT,club TEXT,created INTEGER,expires INTEGER,amount INTEGER,PRIMARY KEY(uid,club));
"""

def add_legacy(db):
    now=int(time.time()*1000)
    with sqlite3.connect(db) as con:
        con.executescript(LEGACY_SCHEMA)
        for u in ["6","7","8"]:
            con.execute("INSERT INTO people VALUES(?,?,?,?,?,?)",(u,"User"+u,"",now,0,now))
        # One active and one revoked trial. Copying history must not re-enable the latter.
        club={"v":3,"id":"club","owner":"5","name":"Test","visible":True,"price":1234,"members":{"5":now+86400000*90,"6":now+86400000*30},"posts":[{"id":"p","type":"info","title":"Original","body":"Preserve","date":now,"file":{"url":"/file/file","type":"image/png"}}],"chat":[]}
        con.execute("UPDATE clubs SET data=? WHERE id='club'",(json.dumps(club),))
        for u in ["5","6","7"]:
            con.execute("INSERT INTO users VALUES(?,?)",(u,json.dumps({"existing":True})))
        con.execute("INSERT INTO config VALUES(1,100,10)")
        con.execute("INSERT INTO forms VALUES(?,?)",("5",json.dumps({"id":"5","name":"Test","status":"approved"})))
        con.execute("INSERT INTO files VALUES(?,?,?,?)",("file","club","image/png",b"original-attachment"))
        con.execute("INSERT INTO previews VALUES(?,?,?)",("7","5",now-1))
        con.execute("INSERT INTO audit VALUES(?,?,?,?)",("5","grant","club",now))
        con.executemany("INSERT INTO channel_votes VALUES(?,?,?,?)",[("club","p","6",1),("club","p","7",-1)])
        con.executemany("INSERT INTO test_subscriptions VALUES(?,?,?,?,?)",[("6","club",now,now+86400000*30,1234),("7","club",now,now+86400000*30,1234)])

def snapshot(db,legacy_only=True):
    with sqlite3.connect(db) as con:
        names=[r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")]
        return {name:con.execute("SELECT * FROM "+name).fetchall() for name in names if not legacy_only or not name.startswith("ct_")}

def fixture(root, extra=False,legacy=False):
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
    if legacy:add_legacy(db)
    return app,db

def exercise(rollback=False,unknown=False,legacy=False):
    with tempfile.TemporaryDirectory(prefix='ct-test-') as tmp:
        root=Path(tmp)
        app,db=fixture(root,unknown,legacy)
        before=snapshot(db)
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
        assert snapshot(db)==before, "Existing table content changed"
        if not unknown:
            assert d.inspect_database(db)['people']==(4 if legacy else 1)
        if legacy:
            with sqlite3.connect(db) as con:
                assert con.execute("SELECT club,post,uid,vote FROM ct_votes ORDER BY uid").fetchall()==[("club","p","6",1),("club","p","7",-1)]
                result=con.execute("SELECT uid,club,created,expires FROM ct_test_orders ORDER BY uid").fetchall()
                assert result==[r[:4] for r in before["test_subscriptions"]]
                assert con.execute("SELECT count(*) FROM sales").fetchone()==(0,)
                assert con.execute("SELECT count(*) FROM ct_test_orders WHERE mode='test'").fetchone()==(2,)
            backup=next(root.glob("continental-safe-backup-*/database.sqlite"))
            assert snapshot(backup)==before
            first=snapshot(db,False)
            d.migrate_legacy(db)
            assert snapshot(db,False)==first, "Retry duplicated data"
            if not rollback:
                test_migrated_api(app,db)

def test_migrated_api(app,db):
    # Real new backend, migrated data, locally signed synthetic Telegram users.
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0));port=sock.getsockname()[1]
    base="http://127.0.0.1:"+str(port)
    token="migration-fixture-only"
    proc=subprocess.Popen(["node","server.mjs"],cwd=app,env={**os.environ,"DB":str(db),"PORT":str(port),"BOT_TOKEN":token,"ADMIN_ID":"5"},stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
    def call(u,action):
        vals={"auth_date":str(int(time.time())),"user":json.dumps({"id":int(u),"first_name":"User"+u})}
        key=hmac.new(b"WebAppData",token.encode(),hashlib.sha256).digest()
        vals["hash"]=hmac.new(key,"\n".join(k+"="+v for k,v in sorted(vals.items())).encode(),hashlib.sha256).hexdigest()
        body=json.dumps({"init":urllib.parse.urlencode(vals),"action":action}).encode()
        with urllib.request.urlopen(urllib.request.Request(base+"/api",body,{"Content-Type":"application/json"}),timeout=3) as res:
            return json.loads(res.read())
    try:
        for i in range(50):
            try:
                with urllib.request.urlopen(base+"/health",timeout=1) as r:assert r.read()==b"ok"
                break
            except OSError:
                if proc.poll() is not None:raise AssertionError("Migrated backend failed to start")
                time.sleep(.1)
        else:raise AssertionError("Migrated backend didn't become healthy")
        a=call("6",{"op":"load"})
        assert a["clubs"][0]["posts"][0]["id"]=="p"
        assert a["user"]["state"]["existing"]
        assert a["trialOrders"][0]["club"]=="club" and len(a["trialOrders"])==1
        assert a["directory"][0]["sales"]==0
        stats=call("6",{"op":"channelStats","club":"club"})
        assert stats["posts"]==[{"id":"p","likes":1,"dislikes":1,"vote":1}]
        b=call("7",{"op":"load"})
        assert len(b["trialOrders"])==1 and not b["clubs"] and not b["directory"][0]["sub"]
        print("Migrated API: stored post, profile, original reactions, subscription history and revoked access verified.")
    finally:
        proc.terminate()
        try:proc.wait(timeout=5)
        except subprocess.TimeoutExpired:proc.kill();proc.wait()
        proc.stderr.close()

exercise()
exercise(rollback=True)
exercise(unknown=True)
exercise(legacy=True)
exercise(rollback=True,legacy=True)
def reject_invalid_legacy():
    with tempfile.TemporaryDirectory(prefix="ct-invalid-") as tmp:
        _,db=fixture(Path(tmp),legacy=True)
        with sqlite3.connect(db) as con:con.execute("UPDATE channel_votes SET vote=2")
        before=snapshot(db,False)
        try:d.inspect_database(db)
        except d.MigrationRequired:pass
        else:raise AssertionError("Invalid vote was accepted")
        assert snapshot(db,False)==before
        with sqlite3.connect(db) as con:con.execute("UPDATE channel_votes SET vote=1")
        d.migrate_legacy(db)
        with sqlite3.connect(db) as con:con.execute("UPDATE channel_votes SET vote=-1 WHERE uid='6'")
        before=snapshot(db,False)
        try:d.migrate_legacy(db)
        except d.MigrationRequired:pass
        else:raise AssertionError("Conflicting vote was accepted")
        assert snapshot(db,False)==before
reject_invalid_legacy()

def exercise_modern_settings():
    with tempfile.TemporaryDirectory(prefix="ct-modern-") as tmp:
        _,db=fixture(Path(tmp),legacy=True)
        d.migrate_legacy(db)
        # The pilot can have legitimately changed a reaction since migration.
        with sqlite3.connect(db) as con:
            con.execute("UPDATE ct_votes SET vote=-1 WHERE uid='6'")
            c=json.loads(con.execute("SELECT data FROM clubs WHERE id='club'").fetchone()[0])
            c["visible"]=False
            con.execute("UPDATE clubs SET data=? WHERE id='club'",(json.dumps(c),))
            con.execute("UPDATE forms SET data=? WHERE id='5'",(json.dumps({"id":"5","name":"Test","status":"suspended"}),))
            con.execute("INSERT INTO forms VALUES(?,?)",("8",json.dumps({"id":"8","status":"pending"})))
            con.execute("INSERT INTO clubs VALUES(?,?)",("pending",json.dumps({"v":3,"id":"pending","owner":"8","visible":False,"members":{},"posts":[]})))
        d.inspect_database(db,modern=True)
        wallet="TJRabPrwbZy45sbavfcjinPJC18kjpRTv8"
        assert d.wallet_valid(wallet)
        d.configure(db,wallet,True)
        with sqlite3.connect(db) as con:
            assert json.loads(con.execute("SELECT data FROM clubs WHERE id='club'").fetchone()[0])["visible"] is True
            assert json.loads(con.execute("SELECT data FROM clubs WHERE id='pending'").fetchone()[0])["visible"] is False
            assert con.execute("SELECT wallet,enabled,trial FROM ct_pay_settings").fetchone()==(wallet,0,1)
            assert con.execute("SELECT vote FROM ct_votes WHERE uid='6'").fetchone()==(-1,)
        frozen=snapshot(db,False)
        d.configure(db,wallet,True)
        assert snapshot(db,False)==frozen
        print("Modern update preserved changed reactions, reopened only approved authors, and configured wallet without activating live transfers.")
exercise_modern_settings()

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

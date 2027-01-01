#!/usr/bin/env python3
"""Authorized one-time installation of CONTINENTAL on its existing Linux host.

The script does not change firewall, SSH configuration, Docker Compose, domain,
credentials, n8n or any other service. It supports one verified running instance.
It refuses an unknown database layout and makes a private backup before changing
application source. It never sends server data, secrets or logs elsewhere.
"""
import argparse
import fcntl
import hashlib
import json
import os
import re
import runpy
import shutil
import sqlite3
import subprocess
import tempfile
import time
import urllib.request
import uuid
from pathlib import Path, PurePosixPath

DOMAIN = "https://continental-app.duckdns.org/"
REPO = "https://raw.githubusercontent.com/svatoysims-oss/crypto-mini-app/"
VERSION = 'continental-2026-12-31-r2'
PILOT_APP = '04c7f1ee64918111cd8dd3858816b7d237bbcbe9e651289450a266f2a99a2b79'
REV = "b56a2d99a4fc241d7f5784bf4e08d7869bd25530"
FILES = {
    "app.js": "58ef902e92fd18c508019a0fee8f4bbb992dc7a016d23344e4dbce4fdc314ec2",
    "model.js": "8734ec8929384fc735c9fe6391aa16c1deb093b8a62fa1b670ec70564a7cd8af",
    "server.mjs": "78f8fb751187857b832eba22cfb64940f140f01152555566f95171a961db6c30",
    "features.mjs": "ae76b049315fb3df41b4822ecbe0a2b75deb306baccd492a9ed3401385954534",
    "support.mjs": "287939e0e18681c5a41fb2ce3fee5a29f49a96a433b5a6919d147513f512a65c",
    "payments.mjs": "7b30e7234c6cb0063a19a4d0f658b67b4d4e0b658cb6387e3920a466b6088b2e",
    "web-auth.mjs": "889424db7a70a81ed1fdc6d0f8302f063825d59f0be0accb83ec6d6702cf2b3a",
    "web-client.js": "76bbb05703246cfb2c08d8eb12362fafc68daa87c89e4a78f65134db1056e2ff",
    "style.css": "b13a9538986235fc89e60a9688bfac38f6d24bfacb948f65eed2ae73da803855",
    "platform.html": "81ce8dc9ecdee8336192b052fdadb2cbd16b899c3caf571338849a4b9e6ad50b",
}

KNOWN_APP = {
    PILOT_APP,
    "59c9e1afcb57b8172c7ea2a7997c34b8614e432c1184daa186b56b3c4f0037d1",
    "c04fa60b7e75141358d222a0e11d50f4f6a0a1bd0289894524d34e3ffb614d11",
}
SCHEMA = {
    "users": "id state",
    "clubs": "id data",
    "files": "id club type data",
    "people": "id name handle joined ads changed",
    "forms": "id data",
    "messages": "id uid name body created",
    "previews": "uid author expires",
    "sales": "ref author uid gross net paid created",
    "withdrawals": "id author amount status created ref",
    "config": "id fee percent",
    "audit": "uid action target created",
    "ct_chat": "id club uid name body created edited pinned",
    "ct_chat_reactions": "mid uid emoji",
    "ct_mutes": "club uid until",
    "ct_votes": "club post uid vote",
    "ct_test_orders": "id club uid created expires mode",
    "ct_payout_wallets": "id wallet",
    "ct_lesson_position": "club post uid seconds",
    "ct_general_meta":"mid edited pinned",
    "ct_general_mutes":"uid until",
    "ct_support_threads":"id uid club subject status created updated",
    "ct_support_messages":"id thread uid staff body created",
    "ct_pay_settings":"id wallet enabled trial",
    "ct_pay_orders":"id uid kind club author cents units wallet percent created expires status txid paid access_until",
    "ct_author_periods":"uid until",
}

# Legacy schema reported by the live server, without any row contents.
# The first two have records and a verified mapping. All other legacy tables
# currently have no records. Refuse silently ignoring them if that changes.
LEGACY = {
    "channel_votes": "club post uid vote",
    "test_subscriptions": "uid club created expires amount",
    "channel_settings": "club reactions",
    "chat_edits": "mid edited",
    "chat_mutes": "uid until",
    "chat_pins": "mid",
    "club_chat_mutes": "club uid until",
    "club_chat_pins": "club mid",
    "club_message_meta": "club mid reply edited",
    "club_messages": "id club uid name body created",
    "club_reactions": "club mid uid emoji",
}
MIGRATED = {"channel_votes", "test_subscriptions"}
MIGRATION_SCHEMA = (
    "CREATE TABLE IF NOT EXISTS ct_votes(club TEXT NOT NULL,post TEXT NOT NULL,uid TEXT NOT NULL,vote INTEGER NOT NULL,PRIMARY KEY(club,post,uid))",
    "CREATE TABLE IF NOT EXISTS ct_test_orders(id TEXT PRIMARY KEY,club TEXT NOT NULL,uid TEXT NOT NULL,created INTEGER NOT NULL,expires INTEGER NOT NULL,mode TEXT NOT NULL)",
)

class Blocked(Exception):
    pass

class MigrationRequired(Blocked):
    pass

def migrate_required(cond, reason):
    if not cond:
        raise MigrationRequired(reason)

def require(cond, reason):
    if not cond:
        raise Blocked(reason)

def digest(data):
    return hashlib.sha256(data).hexdigest()

def run(argv, data=None, timeout=90, required=True):
    result = subprocess.run(argv, input=data, stdout=subprocess.PIPE,
                            stderr=subprocess.PIPE, timeout=timeout, check=False)
    if required:
        require(result.returncode == 0, f"Команда {argv[0]} не выполнена (код {result.returncode}).")
    return result.stdout.decode("utf-8", "replace").strip() if result.returncode == 0 else None

def request(url, limit=2_000_000):
    req = urllib.request.Request(url, headers={"Cache-Control": "no-cache", "User-Agent": "CONTINENTAL-deploy/1"})
    with urllib.request.urlopen(req, timeout=15) as response:
        require(response.status == 200, "HTTP-проверка не прошла.")
        raw = response.read(limit + 1)
    require(len(raw) <= limit, "Неожиданно большой файл.")
    return raw

def health(app_hash, version=None, tries=6):
    for _ in range(tries):
        try:
            if request(DOMAIN + "health", 128).strip() == b"ok" and digest(request(DOMAIN + "app.js")) == app_hash:
                if version is None or json.loads(request(DOMAIN + "version", 2048))["version"] == version:
                    return True
        except Exception:
            pass
        time.sleep(2)
    return False

def process_env(pid):
    # Never print or upload the process environment.
    raw = Path(f"/proc/{pid}/environ").read_bytes()
    return dict(line.decode("utf-8", "replace").split("=", 1)
                for line in raw.split(b"\0") if b"=" in line)

def db_path_in_docker(workdir, env, mounts):
    db = PurePosixPath(env.get("DB", "./clubs.sqlite"))
    db = db if db.is_absolute() else PurePosixPath(workdir) / db
    matches = []
    for mount in mounts or []:
        try:
            relative = db.relative_to(PurePosixPath(mount["Destination"]))
            matches.append((len(PurePosixPath(mount["Destination"]).parts),
                            Path(mount["Source"]) / str(relative)))
        except ValueError:
            continue
    return max(matches, key=lambda x: x[0])[1].resolve() if matches else None

def discover():
    used = set()
    if shutil.which("docker"):
        for cid in (run(["docker", "ps", "-q"], required=False) or "").split():
            wd = run(["docker","inspect","--format","{{.Config.WorkingDir}}",cid], required=False)
            args = run(["docker","inspect","--format","{{json .Args}}",cid], required=False)
            if not wd or not args or not any(Path(x).name == "server.mjs" for x in json.loads(args) or []):
                continue
            mounts = json.loads(run(["docker","inspect","--format","{{json .Mounts}}",cid]))
            for m in mounts:
                if m["Destination"] != wd or m["Type"] != "bind":
                    continue
                path = Path(m["Source"]).resolve()
                if not (path / "app.js").is_file() or not (path / "server.mjs").is_file():
                    continue
                pid = int(run(["docker","inspect","--format","{{.State.Pid}}",cid]))
                env = process_env(pid)
                db = db_path_in_docker(wd, env, mounts)
                if not db:
                    continue
                used.add(path)
                yield path, db, env, ["docker","exec","-i",cid,"node"], ["docker","stop","-t","15",cid], ["docker","start",cid]
    for p in Path("/proc").glob("[0-9]*"):
        try:
            if (p/"comm").read_text().strip() not in ("node","nodejs"):
                continue
            if not any(v.split(b"/")[-1] == b"server.mjs" for v in (p/"cmdline").read_bytes().split(b"\0")):
                continue
            path = (p/"cwd").resolve(strict=True)
            if path in used or not (path/"app.js").is_file() or not (path/"server.mjs").is_file():
                continue
            unit = re.search(r"/system\.slice/([\w@.-]+\.service)(?:\n|$)", (p/"cgroup").read_text())
            if not unit or "continental" not in unit[1].lower():
                continue
            env = process_env(p.name)
            db = (path/Path(env.get("DB","./clubs.sqlite"))).resolve()
            used.add(path)
            yield path, db, env, [str((p/"exe").resolve(strict=True))], ["systemctl","stop",unit[1]], ["systemctl","start",unit[1]]
        except (OSError, ValueError):
            continue
    if shutil.which("pm2") and Path("/root/.pm2/rpc.sock").exists():
        for item in json.loads(run(["pm2","jlist"], required=False) or "[]"):
            meta = item.get("pm2_env", {})
            script = Path(meta.get("pm_exec_path",""))
            if not item.get("pid") or script.name != "server.mjs":
                continue
            path = Path(meta.get("pm_cwd",str(script.parent))).resolve()
            if path in used or not (path/"app.js").is_file():
                continue
            env = process_env(item["pid"])
            db = (path/Path(env.get("DB","./clubs.sqlite"))).resolve()
            yield path, db, env, [str((Path("/proc")/str(item["pid"])/"exe").resolve(strict=True))], ["pm2","stop",str(item["pm_id"])], ["pm2","restart",str(item["pm_id"])]

def legacy_plan(con, tables):
    """Create a lossless plan for the currently populated old tables.
    Never recalculate subscription entitlement from history or credit sales."""
    votes, orders = {}, {}
    def ident(v):
        migrate_required(isinstance(v,(str,int)) and not isinstance(v,bool) and 0<len(str(v))<=256,
                         "Несовместимый идентификатор в старых записях.")
        return str(v)
    def uid(v):
        value=ident(v)
        migrate_required(value.isascii() and value.isdigit(), "Неизвестный формат Telegram ID в базе.")
        return value
    def timestamp(v):
        if isinstance(v,str) and v.isascii() and v.isdigit() and len(v)<=16:
            v=int(v)
        migrate_required(type(v) is int and 0<=v<=9007199254740991, "Неизвестный формат времени подписки.")
        return v
    if "channel_votes" in tables:
        for club,post,user,vote in con.execute("SELECT club,post,uid,vote FROM channel_votes"):
            k=(ident(club),ident(post),uid(user))
            if isinstance(vote,str) and vote in ("-1","0","1"):
                vote=int(vote)
            migrate_required(type(vote) is int and vote in (-1,0,1), "Неизвестный формат реакции.")
            migrate_required(k not in votes, "В старых реакциях есть повторяющиеся записи.")
            votes[k]=vote
    if "test_subscriptions" in tables:
        for user,club,created,expires in con.execute("SELECT uid,club,created,expires FROM test_subscriptions"):
            user,club,created,expires=uid(user),ident(club),timestamp(created),timestamp(expires)
            migrate_required(expires>=created,"Неизвестный период тестовой подписки.")
            # Deterministic and retry-safe ID. Amount intentionally remains in
            # the original table and is never used as a payment or to grant access.
            ref=str(uuid.uuid5(uuid.NAMESPACE_URL,json.dumps(["continental-legacy-test",user,club,created,expires],separators=(",",":"))))
            row=(club,user,created,expires,"test")
            migrate_required(ref not in orders,"В истории тестовых подписок есть повторяющиеся записи.")
            orders[ref]=row
            migrate_required(not con.execute("SELECT 1 FROM sales WHERE ref=?",(ref,)).fetchone(),"Конфликт идентификатора тестовой записи с продажей.")
    if "ct_votes" in tables:
        for k,v in votes.items():
            prior=con.execute("SELECT vote FROM ct_votes WHERE club=? AND post=? AND uid=?",k).fetchone()
            migrate_required(prior is None or prior==(v,), "Конфликт исторической реакции с новой.")
    if "ct_test_orders" in tables:
        for k,v in orders.items():
            prior=con.execute("SELECT club,uid,created,expires,mode FROM ct_test_orders WHERE id=?",(k,)).fetchone()
            migrate_required(prior is None or prior==v, "Конфликт исторической тестовой подписки с новой.")
    return votes,orders

def inspect_database(db, modern=False):
    require(db.is_file(), "Не найден используемый файл SQLite.")
    with sqlite3.connect(db.resolve().as_uri() + "?mode=ro", uri=True, timeout=20) as con:
        require(con.execute("PRAGMA quick_check").fetchone() == ("ok",), "SQLite: проверка целостности не пройдена.")
        tables = {row[0] for row in con.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")}
        def report():
            for name in sorted(tables):
                ident='"'+name.replace('"','""')+'"'
                columns=[v[1] for v in con.execute("PRAGMA table_info("+ident+")")]
                count=con.execute("SELECT count(*) FROM "+ident).fetchone()[0]
                print("SCHEMA",name,"|",",".join(columns),"|",count,flush=True)
        report()
        required = {k for k in SCHEMA if not k.startswith("ct_")}
        migrate_required(required <= tables, "Отсутствуют базовые таблицы: " + ", ".join(sorted(required-tables)))
        for name in sorted(tables & (SCHEMA.keys() | LEGACY.keys())):
            cols = [v[1] for v in con.execute("PRAGMA table_info(" + json.dumps(name) + ")")]
            expected = set((SCHEMA.get(name) or LEGACY[name]).split())
            extras = set(cols)-expected
            allowed = {"wallet"} if name=="withdrawals" else {"id"} if name=="audit" else set()
            migrate_required(expected<=set(cols) and extras<=allowed, "Другая схема таблицы " + name + ": " + ", ".join(cols))
        unknown = []
        for name in sorted(tables - SCHEMA.keys() - (LEGACY.keys() if modern else MIGRATED)):
            quoted = '"' + name.replace('"','""') + '"'
            if con.execute("SELECT 1 FROM " + quoted + " LIMIT 1").fetchone():
                unknown.append(name)
        migrate_required(not unknown, "Нужна миграция заполненных таблиц: " + ", ".join(unknown))
        for (row,) in con.execute("SELECT data FROM clubs"):
            c = json.loads(row)
            require(isinstance(c,dict) and c.get("v")==3 and isinstance(c.get("members"),dict) and isinstance(c.get("posts"),list),
                    "Найден несовместимый формат клуба.")
            migrate_required(not c.get("chat"), "В клубе хранится старый встроенный чат, нужна миграция.")
        for (row,) in con.execute("SELECT state FROM users"):
            require(isinstance(json.loads(row),dict), "Найден несовместимый профиль.")
        if not modern:legacy_plan(con,tables)
        return {k: con.execute("SELECT count(*) FROM " + k).fetchone()[0] for k in ("people","clubs","files","sales","withdrawals")}

def migrate_legacy(db):
    """Only inserts into new feature tables; keep the entire old DB intact.
    One SQLite transaction, idempotent on a retry after failed health check.
    Called while the matched service is stopped, after a verified backup."""
    with sqlite3.connect(db,timeout=30) as con:
        con.execute("BEGIN IMMEDIATE")
        tables={r[0] for r in con.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        votes,orders=legacy_plan(con,tables)
        for statement in MIGRATION_SCHEMA:
            con.execute(statement)
        for k,v in votes.items():
            if not con.execute("SELECT 1 FROM ct_votes WHERE club=? AND post=? AND uid=?",k).fetchone():
                con.execute("INSERT INTO ct_votes(club,post,uid,vote) VALUES(?,?,?,?)",(*k,v))
            require(con.execute("SELECT vote FROM ct_votes WHERE club=? AND post=? AND uid=?",k).fetchone()==(v,),"Не удалось перенести реакцию.")
        for k,v in orders.items():
            if not con.execute("SELECT 1 FROM ct_test_orders WHERE id=?",(k,)).fetchone():
                con.execute("INSERT INTO ct_test_orders(id,club,uid,created,expires,mode) VALUES(?,?,?,?,?,?)",(k,*v))
            require(con.execute("SELECT club,uid,created,expires,mode FROM ct_test_orders WHERE id=?",(k,)).fetchone()==v,"Не удалось перенести историю подписки.")
        require(con.execute("PRAGMA quick_check").fetchone()==("ok",),"Миграция не прошла проверку SQLite.")
    print(f"МИГРАЦИЯ: реакции={len(votes)}, тестовые подписки={len(orders)}. Старые записи сохранены, оплаты и доступ не изменены.",flush=True)


def backup_database(db, dst):
    with sqlite3.connect(db.resolve().as_uri()+"?mode=ro",uri=True,timeout=30) as source, sqlite3.connect(dst) as target:
        source.backup(target)
        require(target.execute("PRAGMA quick_check").fetchone() == ("ok",),"Копия базы не прошла проверку.")
    os.chmod(dst,0o600)

def put(path, raw, template):
    require(not path.is_symlink(),"Символьная ссылка в каталоге приложения.")
    meta=(path if path.exists() else template).stat()
    fd,name=tempfile.mkstemp(prefix=".continental-",dir=path.parent)
    try:
        with os.fdopen(fd,"wb") as file:
            file.write(raw)
            file.flush()
            os.fchown(file.fileno(),meta.st_uid,meta.st_gid)
            os.fchmod(file.fileno(),meta.st_mode&0o777)
            os.fsync(file.fileno())
        os.replace(name,path)
    finally:
        if os.path.exists(name):
            os.unlink(name)

def wallet_valid(address):
    if not re.fullmatch(r'T[1-9A-HJ-NP-Za-km-z]{33}',address or ''):
        return False
    n=0
    for c in address:n=n*58+'123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'.index(c)
    b=n.to_bytes((n.bit_length()+7)//8,'big')
    return len(b)==25 and b[0]==65 and hashlib.sha256(hashlib.sha256(b[:21]).digest()).digest()[:4]==b[21:]

def configure(db,wallet='',resume=False):
    require(not wallet or wallet_valid(wallet),"Некорректный публичный адрес USDT TRC20.")
    if not wallet and not resume:return
    reopened=0
    with sqlite3.connect(db,timeout=30) as con:
        con.execute("BEGIN IMMEDIATE")
        if wallet:
            con.execute("CREATE TABLE IF NOT EXISTS ct_pay_settings(id INTEGER PRIMARY KEY,wallet TEXT NOT NULL,enabled INTEGER NOT NULL,trial INTEGER NOT NULL)")
            row=con.execute("SELECT wallet FROM ct_pay_settings WHERE id=1").fetchone()
            require(not row or not row[0] or row[0]==wallet,"Уже настроен другой адрес приёма. Измени его через админ-панель.")
            if not row:con.execute("INSERT INTO ct_pay_settings(id,wallet,enabled,trial) VALUES(1,?,0,1)",(wallet,))
            elif not row[0]:con.execute("UPDATE ct_pay_settings SET wallet=?,enabled=0 WHERE id=1",(wallet,))
        if resume:
            for club_id,raw in con.execute("SELECT id,data FROM clubs").fetchall():
                c=json.loads(raw)
                row=con.execute("SELECT data FROM forms WHERE id=?",(c.get("owner"),)).fetchone()
                if not row:continue
                form=json.loads(row[0])
                if form.get("status") not in ("approved","suspended"):continue
                if c.get("visible") is True and form.get("status")=="approved":continue
                c["visible"]=True
                form["status"]="approved"
                con.execute("UPDATE clubs SET data=? WHERE id=?",(json.dumps(c,ensure_ascii=False,separators=(",",":")),club_id))
                con.execute("UPDATE forms SET data=? WHERE id=?",(json.dumps(form,ensure_ascii=False,separators=(",",":")),c["owner"]))
                con.execute("INSERT INTO audit(uid,action,target,created) VALUES(?,?,?,?)",("deployment","resumeAuthor",club_id,int(time.time()*1000)))
                reopened+=1
    if resume:print(f"ВОЗОБНОВЛЕНО ранее допущенных авторов: {reopened}. Новые заявки не одобрены автоматически.")
    if wallet:print("КОШЕЛЁК TRC20 настроен. Реальный приём включается администратором после проверки самостоятельного сайта.")

def main(wallet='',resume=False):
    require(os.geteuid()==0,"Запусти команду от root или через sudo.")
    require(not wallet or wallet_valid(wallet),"Некорректный публичный адрес USDT TRC20.")
    print("CONTINENTAL: поиск действующего приложения",flush=True)
    live = digest(request(DOMAIN+"app.js"))
    require(live in KNOWN_APP or live == FILES["app.js"],"Опубликована другая версия app.js. Без изменений.")
    candidates = []
    for path,db,env,node,stop,start in discover():
        if digest((path/"app.js").read_bytes()) == live:
            candidates.append((path,db,env,node,stop,start))
    require(len(candidates)==1,f"Найдено подходящих запущенных экземпляров: {len(candidates)}. Без изменений.")
    path,db,env,node,stop,start = candidates[0]
    require(bool(env.get("BOT_TOKEN")) and re.fullmatch(r"\d+",env.get("ADMIN_ID","")),"В текущем процессе другой формат настроек Telegram.")
    require(health(live,tries=2),"Домен и локальные файлы не прошли сверку.")
    if live == FILES["app.js"] and health(live,VERSION,2):
        if wallet or resume:
            inspect_database(db,modern=True)
            backup=Path(tempfile.mkdtemp(prefix="continental-config-backup-",dir="/root"))
            backup_database(db,backup/"database.sqlite")
            configure(db,wallet,resume)
        print("Новая версия уже установлена.",flush=True)
        return
    new={}
    for name,sha in FILES.items():
        raw=request(REPO+REV+"/"+name)
        require(digest(raw)==sha,"Проверка SHA256 не пройдена для "+name)
        new[name]=raw
    old={}
    for name in FILES:
        p=path/name
        require(not p.is_symlink() and (not p.exists() or p.is_file()),"Некорректный тип файла "+name)
        old[name]=p.read_bytes() if p.exists() else None
    require(old["app.js"] and old["server.mjs"] and old["model.js"],"Исходники не найдены.")
    require(digest(old["app.js"])==live,"Код изменился при проверке.")
    src=old["server.mjs"].decode()
    require(all(key in src for key in ("function operate","allClubs","saveClub","BEGIN IMMEDIATE","auth(init)","DatabaseSync","SELECT data FROM clubs")),"Другая архитектура сервера. Без изменений.")
    # Guard against dropping extra operations exposed by a locally modified backend.
    pattern=r"\bop\s*===\s*['\"]([A-Za-z][A-Za-z0-9]+)['\"]"
    missing=set(re.findall(pattern,src))-set(re.findall(pattern,(new["server.mjs"]+new["features.mjs"]).decode()))
    missing-= {"chatAudit","chatDelete","chatEdit","chatMute","chatPin","chatPins","chatUnmute","chatUnpin","testSubscription","continentalTestAccess","clubChatLoad","clubChatSend","clubChatReact","clubChatEdit","clubChatDelete","clubChatPin","clubChatUnpin","clubChatMute","clubChatUnmute","channelVote","channelStats"}
    migrate_required(not missing,"Есть неизвестные операции старого сервера: "+", ".join(sorted(missing)))
    modern=live==PILOT_APP
    if modern:require(health(live,"pilot-2026-12-31",2),"Предыдущая версия не прошла HTTPS-проверку.")
    counts=inspect_database(db,modern=modern)
    size=db.stat().st_size+sum(p.stat().st_size for p in [Path(str(db)+"-wal")] if p.is_file())
    require(shutil.disk_usage("/root").free>max(100*1024*1024,size*2), "Недостаточно места для резервной копии.")
    print("Проверка состава базы пройдена:",json.dumps(counts,ensure_ascii=False),flush=True)
    for name in (p for p in FILES if p.endswith((".js",".mjs"))):
        mode="module" if name.endswith(".mjs") else "commonjs"
        run([*node,"--check","--input-type="+mode],data=new[name])
    backup=Path(tempfile.mkdtemp(prefix="continental-safe-backup-",dir="/root"))
    for name,raw in old.items():
        if raw is not None:
            (backup/name).write_bytes(raw)
    print("Резервная папка: "+str(backup),flush=True)
    stopped=False
    changed=False
    stop_attempted=False
    try:
        stop_attempted=True
        run(stop)
        stopped=True
        # Source checks repeated with service stopped, so concurrent edits fail closed.
        require(all((path/name).read_bytes()==raw if raw is not None else not (path/name).exists() for name,raw in old.items()),
                "Исходники изменились во время проверки.")
        inspect_database(db,modern=modern)
        backup_database(db,backup/"database.sqlite")
        if not modern:migrate_legacy(db)
        changed=True
        template=path/"app.js"
        for name,raw in new.items():
            put(path/name,raw,template)
        run(start)
        stopped=False
        require(health(FILES["app.js"],VERSION,10),"Новая версия не прошла проверку по HTTPS.")
    except BaseException:
        if changed:
            run(stop,required=False)
            for name,raw in old.items():
                p=path/name
                if raw is None:
                    p.unlink(missing_ok=True)
                else:
                    put(p,raw,path/"app.js")
        if stop_attempted:
            run(start,required=False)
            print("Исходный код восстановлен. Старые таблицы базы не заменялись; резервная копия сохранена.",flush=True)
            if not health(live,tries=3):
                print("Проверка старой версии не прошла; проверь статус сервиса.",flush=True)
        raise
    try:configure(db,wallet,resume)
    except Exception:
        print("КОД ОБНОВЛЁН. Настройка кошелька/возобновления не завершилась; повторный запуск безопасен.",flush=True)
        raise
    print("ПАРОЛЬ администратора: "+("настроен" if env.get("ADMIN_HASH") else "не настроен"),flush=True)
    print("CONTINENTAL ОБНОВЛЁН. Проверены /health, /version, app.js.",flush=True)
    print("Сайт для самостоятельной оплаты: "+DOMAIN+"web. Проверь вход через Telegram перед включением приёма.",flush=True)

def safe_fallback(reason):
    print("ПОЛНОЕ ОБНОВЛЕНИЕ ОТЛОЖЕНО: "+reason,flush=True)
    live=digest(request(DOMAIN+"app.js"))
    if live!="59c9e1afcb57b8172c7ea2a7997c34b8614e432c1184daa186b56b3c4f0037d1":
        print("Действующая версия сохранена; нужна дополнительная миграция.",flush=True)
        return False
    print("Пробуем точечное обновление редактора и тестового доступа с сохранением старого сервера и таблиц.",flush=True)
    raw=request(REPO+"d48869612684548b9d40da4f590ebf091cbf9415/duckdns/install.py")
    require(digest(raw)=="1c9dd59d33e5d2d7e81e5e7bfc190dc0a7790fa843102ed7d3ab7d80d9da6c49","Не пройдена проверка резервного установщика.")
    with tempfile.TemporaryDirectory(prefix="continental-patch-") as folder:
        file=Path(folder)/"legacy_patch.py"
        file.write_bytes(raw)
        # The old helper's main() uses our already-held deployment lock.
        module=runpy.run_path(str(file))
        module["main"]()
    print("ЧАСТИЧНОЕ ОБНОВЛЕНИЕ: редактор и тестовый доступ установлены. Остальные функции старого сервера сохранены. Для полной сборки нужна миграция базы.",flush=True)
    return True

if __name__=="__main__":
    try:
        parser=argparse.ArgumentParser()
        parser.add_argument('--wallet',default='')
        parser.add_argument('--resume-approved',action='store_true')
        args=parser.parse_args()
        require(os.geteuid()==0,"Запусти от root или через sudo.")
        with open("/root/.continental-update.lock","a") as lock:
            fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            try:
                main(args.wallet,args.resume_approved)
            except MigrationRequired as exc:
                if not safe_fallback(str(exc)):
                    raise SystemExit(1)
    except Blocked as exc:
        print("ОСТАНОВЛЕНО: "+str(exc),flush=True)
        raise SystemExit(1)
    except Exception as exc:
        # Do not dump environment/database payloads in a trace.
        print("ОСТАНОВЛЕНО: "+type(exc).__name__+". Скопируй только этот результат.",flush=True)
        raise SystemExit(1)

import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Требуется Live 11 · '+a[:50])
    return s.replace(a,b)
def client(s):
    s=once(s,'async function obs10(){',"""// OBS DIRECT 12
async function obs10(){
 if(document.querySelector('#key10'))return""")
    s=once(s,'<option value="screen">Захват экрана', '<option value="obs">OBS · Сервер и ключ</option><option value="screen">Захват экрана')
    s=once(s,"stage.hidden=mode==='external'", """stage.hidden=mode==='external'||mode==='obs'
  if(form){
   const obs=mode==='obs'
   preview.hidden=obs
   for(const k of ['cameraId','micId','quality','fps','position','mic','url'])if(form.elements[k])form.elements[k].closest('label').hidden=obs
   for(const k of ['studio-preview','studio-devices'])$('#'+k).hidden=obs
   form.querySelector('button.primary').textContent=obs?'Получить сервер и ключ OBS':'Начать трансляцию'
  }""")
    s=once(s,'async function broadcast(a){',"async function broadcast(a){\n if(a.mode==='obs')return obs10()")
    s=once(s,"'Внешняя программа · OBS'","'OBS · Сервер и ключ'")
    s=once(s,"const title=$('form[data-op=start] [name=title]')?.value||mine().name","const title=$('form[data-op=start] [name=title]')?.value.trim()||mine().name")
    s=once(s,"   if(b.dataset.do10==='key'){","""   if(b.dataset.do10==='key'){
    if(b.dataset.done&&!confirm('Заменить ключ? Прежний ключ перестанет работать.'))return""")
    s=once(s,"op:'tenOBS',club,title:body","op:'tenOBS',club,replace:!!b.dataset.done,title:body")
    s=once(s,"field('Сервер','rtmps://continental-app.duckdns.org:1936/live')","field('Сервер',r.server)")
    s=once(s,"    b.hidden=true\n   }\n\n  }catch(ex){err.textContent", """    b.dataset.done='1';b.textContent='Заменить ключ'
    body.querySelector('[name=title]').readOnly=true
   }

  }catch(ex){err.textContent""")
    s=once(s,' await show()\n}\nlet player10',""" try{
  await show()
  if(!data.directory.find(x=>x.id===club)?.live)body.querySelector('[data-do10=key]')?.click()
 }catch(ex){err.textContent=ex.message}
}
let player10""")
    return s
def server(s):
    s=once(s,'function prepare10(c,a){',"""// OBS DIRECT 12
function prepare10(c,a){
 const server='rtmps://continental-app.duckdns.org:1936/live'""")
    s=once(s,' for(const [k,v] of pending10)if(v.until<now()||c.id===v.club)pending10.delete(k)',""" for(const [k,v] of pending10){
  if(v.until<=now())pending10.delete(k)
  else if(c.id===v.club){
   if(!a.replace&&v.owner===c.owner&&v.title===a.title&&v.until>now()+60000)return {server,key:k,until:v.until}
   pending10.delete(k)
  }
 }""")
    s=once(s,'pending10.set(key,{club:c.id,title:', 'pending10.set(key,{club:c.id,owner:c.owner,title:')
    s=once(s,' return {key}\n}\nfunction publish10',' return {server,key,until:pending10.get(key).until}\n}\nfunction publish10')
    return once(s,"check(c?.visible&&!blocked5('account',c.owner)&&!blocked5('club',c.id)&&!(onAir", "check(c?.visible&&c.owner===p.owner&&!blocked5('account',c.owner)&&!blocked5('club',c.id)&&!(onAir")
import os,sys,subprocess as sp,sqlite3,time,tempfile,shutil,urllib.request,json,fcntl
from pathlib import Path
def require(ok,msg):
    if not ok:raise ValueError(msg)
def get(url,timeout=5):
    with urllib.request.urlopen(url,timeout=timeout) as r:return r.read(3000000)
def deploy():
    require(os.geteuid()==0,'Запусти в root-консоли DigitalOcean')
    lock=open('/run/lock/continental-multi-clubs.lock','w');fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
    service='continental.service'
    pid=sp.check_output(['systemctl','show','-p','MainPID','--value',service],text=True).strip()
    require(pid.isdigit() and int(pid)>0,'Служба CONTINENTAL не работает')
    proc=Path('/proc')/pid;root=(proc/'cwd').resolve()
    require(root==Path('/opt/continental/app'),'Неизвестная папка проекта')
    env=dict(x.split(b'=',1) for x in (proc/'environ').read_bytes().split(b'\0') if b'=' in x)
    dbpath=(root/Path(env.get(b'DB',b'./clubs.sqlite').decode())).resolve()
    base='http://127.0.0.1:'+env.get(b'PORT',b'8080').decode()
    require(dbpath.is_file() and get(base+'/health')==b'ok','Служба или база недоступна')
    source=(root/'server.mjs').read_text();client_source=(root/'app.js').read_text()
    require('CONTINENTAL STAFF 5' in source and 'CONTINENTAL STAFF 5' in client_source,'Текущая версия не STAFF 5. Обновление не применяется.')
    require((root/'multi-clubs.mjs').is_file(),'Не найден multi-clubs.mjs')
    with sqlite3.connect(dbpath.as_uri()+'?mode=ro',uri=True) as src:
        tables={r[0] for r in src.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        require({'ct_staff_money5','ct_orbit','sales','ct_author_periods','ct_pay_orders','people','clubs','forms'}<=tables,'Проверь структуру базы данных')
    new={'server.mjs':server(source),'app.js':client(client_source)}
    for n in ['platform.html','index.html']:
        if (root/n).is_file():
            old=(root/n).read_text()
            new[n]=re.sub(r'(app\.js|style\.css)(?:\?[^"\s]*)?(?=")',r'\1?v=obs12',old)
    with tempfile.TemporaryDirectory() as tmp:
        t=Path(tmp)
        for n,b in new.items():(t/n).write_text(b)
        for n in ['server.mjs','app.js']:sp.run(['node','--check',str(t/n)],check=True)
    backup=Path('/opt/continental/multi-club-backups')/str(time.time_ns());backup.mkdir(mode=0o700,parents=True)
    with sqlite3.connect(dbpath.as_uri()+'?mode=ro',uri=True,timeout=15) as src,sqlite3.connect(backup/'continental.sqlite') as dst:
        src.backup(dst)
        require(dst.execute('PRAGMA quick_check').fetchone()[0]=='ok','Ошибка резервной копии')
    for n in new:
        if (root/n).exists():shutil.copy2(root/n,backup/n)
    print('Резервная копия:',backup,flush=True)
    def restart():
        sp.run(['systemctl','restart',service],check=True)
        for _ in range(20):
            time.sleep(1)
            try:
                if get(base+'/health',2)==b'ok':return
            except OSError:pass
        raise ValueError('Сервер не отвечает')
    try:
        for n,body in new.items():
            with tempfile.NamedTemporaryFile(dir=root,delete=False,mode='w') as output:output.write(body)
            p=Path(output.name)
            shutil.copymode(root/n,p);st=(root/n).stat();os.chown(p,st.st_uid,st.st_gid)
            p.replace(root/n)
        restart()
        require(b'OBS DIRECT 12' in get(base+'/app.js'),'Новый интерфейс не выдаётся')
        with sqlite3.connect(dbpath,timeout=10) as c:
            require(c.execute('PRAGMA quick_check').fetchone()[0]=='ok','Ошибка проверки SQLite')
            require(c.execute("SELECT count(*) FROM sqlite_master WHERE name='ct_skin10'").fetchone()[0]==1,'Модуль не запущен')
        req=urllib.request.Request(base+'/api',data=b'{"action":{"op":"orbitQueue"}}',headers={'Content-Type':'application/json'})
        try:
            with urllib.request.urlopen(req,timeout=5) as r:require(r.status>=400,'Запрос без авторизации не отклонён')
        except urllib.error.HTTPError as e:require(e.code in (400,401,403),'Unexpected API status '+str(e.code))
        print('OK — обновление установлено. Проверены /health, SQLite, app.js и отказ без авторизации.')
    except BaseException:
        print('Ошибка запуска. Восстанавливаю код; новые данные не удаляются.',flush=True)
        for n in new:
            if (backup/n).exists():shutil.copy2(backup/n,root/n)
            else:(root/n).unlink(missing_ok=True)
        restart()
        raise

OBS='bridge="\'use strict\'\\nconst tls=require(\'node:tls\'),net=require(\'node:net\'),fs=require(\'node:fs\')\\nconst dir=process.env.CREDENTIALS_DIRECTORY\\nconst server=tls.createServer({key:fs.readFileSync(dir+\'/key\'),cert:fs.readFileSync(dir+\'/cert\'),minVersion:\'TLSv1.2\',handshakeTimeout:8000},s=>{\\n const peer=net.connect(19350,\'127.0.0.1\')\\n const close=()=>{s.destroy();peer.destroy()}\\n for(const stream of [s,peer]){\\n  stream.on(\'error\',close).on(\'close\',close).setTimeout(45000,close)\\n }\\n s.pipe(peer).pipe(s)\\n})\\nserver.maxConnections=100\\nconst p=require(\'node:child_process\').spawn(\'./nginx\',[\'-p\',process.cwd()+\'/\',\'-c\',\'nginx.conf\',\'-e\',\'stderr\',\'-g\',\'daemon off;\'],{stdio:\'inherit\'})\\np.on(\'exit\',()=>process.exit(1))\\nprocess.on(\'SIGTERM\',()=>{p.kill();process.exit()})\\nsetTimeout(()=>server.listen(1936,()=>fs.writeFileSync(\'/var/lib/continental-obs/ready\',\'1\')),600)\\n"\nconf=\'load_module modules/ngx_rtmp_module.so;\\nworker_processes 1;\\nerror_log stderr error;\\npid /var/lib/continental-obs/nginx.pid;\\nevents { worker_connections 256; }\\nrtmp {\\n access_log off;\\n server {\\n  listen 127.0.0.1:19350;\\n  chunk_size 4096;\\n  application live {\\n   live on;\\n   record off;\\n   deny play all;\\n   on_publish http://127.0.0.1:19351/publish;\\n   on_update http://127.0.0.1:19351/update;\\n   notify_update_timeout 10s;\\n   notify_update_strict on;\\n   on_publish_done http://127.0.0.1:19351/end;\\n   hls on;\\n   hls_path /var/lib/continental-obs;\\n   hls_fragment 2s;\\n   hls_playlist_length 12s;\\n   hls_cleanup on;\\n  }\\n }\\n}\\nhttp { access_log off; client_body_temp_path /var/lib/continental-obs/client; proxy_temp_path /var/lib/continental-obs/proxy; fastcgi_temp_path /var/lib/continental-obs/fastcgi; uwsgi_temp_path /var/lib/continental-obs/uwsgi; scgi_temp_path /var/lib/continental-obs/scgi; }\\n\'\nimport os,subprocess as sp,tempfile,hashlib,shutil,pwd,grp,socket,time,ssl\nfrom pathlib import Path\ndef call(*args):\n    return sp.check_output(args,text=True).strip()\nassert os.getuid()==0,\'Запустите от root\'\nhost=\'continental-app.duckdns.org\'\nroot=Path(\'/opt/continental/obs\')\nspool=Path(\'/var/lib/continental-obs\')\nservice=\'continental-obs.service\'\nunit=Path(\'/etc/systemd/system\')/service\nassert \'CONTINENTAL STUDIO 10\' in Path(\'/opt/continental/app/server.mjs\').read_text(),\'Сначала запустите install.py\'\nassert not unit.exists() and not root.exists() and not spool.exists(),\'OBS уже установлен или путь занят\'\ncerts=[Path(\'/etc/letsencrypt/live\')/host/\'fullchain.pem\']\nfor path in [\'/var/lib/caddy/.local/share/caddy/certificates\',\'/root/.local/share/caddy/certificates\']:\n    certs+=list(Path(path).glob(\'*/\'+host+\'/\'+host+\'.crt\'))\ncerts+=list(Path(\'/var/lib/docker/volumes\').glob(\'*/_data/caddy/certificates/*/\'+host+\'/\'+host+\'.crt\'))\nfor cert in certs:\n    key=cert.with_name(\'privkey.pem\') if cert.name==\'fullchain.pem\' else cert.with_suffix(\'.key\')\n    if cert.exists() and key.exists() and \'does match\' in call(\'openssl\',\'x509\',\'-in\',cert,\'-noout\',\'-checkhost\',host) and sp.run([\'openssl\',\'x509\',\'-in\',cert,\'-noout\',\'-checkend\',\'3600\']).returncode==0:\n        ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER).load_cert_chain(cert,key)\n        break\nelse:raise SystemExit(\'Не найден действующий сертификат Caddy или Let’s Encrypt для \'+host)\nfor port in [1936,19350,19351]:\n    with socket.socket() as sock:sock.bind((\'0.0.0.0\',port))\nnode=os.path.realpath(\'/proc/\'+call(\'systemctl\',\'show\',\'continental.service\',\'-p\',\'MainPID\',\'--value\')+\'/exe\')\nassert Path(node).is_file(),\'Node недоступен\'\npid=call(\'systemctl\',\'show\',\'continental.service\',\'-p\',\'MainPID\',\'--value\')\ngroup=grp.getgrgid(Path(\'/proc\',pid).stat().st_gid).gr_name\nwith tempfile.TemporaryDirectory() as tmp:\n    os.chdir(tmp)\n    try:call(\'apt-get\',\'download\',\'nginx\',\'libnginx-mod-rtmp\')\n    except sp.CalledProcessError:\n        call(\'apt-get\',\'update\');call(\'apt-get\',\'download\',\'nginx\',\'libnginx-mod-rtmp\')\n    for f in Path(tmp).glob(\'*.deb\'):call(\'dpkg-deb\',\'-x\',f,tmp)\n    data=sp.check_output([\'curl\',\'-fsSL\',\'--max-time\',\'40\',\'https://cdn.jsdelivr.net/npm/hls.js@1.6.13/dist/hls.min.js\'])\n    assert hashlib.sha256(data).hexdigest()==\'7c47cd97d7a6e7b98d9623dd8ed9a6d45af4be4085e0c2001cd7175c2b4cfb07\',\'Неверная версия HLS\'\n    try:pwd.getpwnam(\'continental-obs\')\n    except KeyError:call(\'useradd\',\'--system\',\'--no-create-home\',\'--shell\',\'/usr/sbin/nologin\',\'continental-obs\')\n    root.mkdir(mode=0o755)\n    spool.mkdir(mode=0o750)\n    try:\n        shutil.chown(spool,\'continental-obs\',group);spool.chmod(0o2750)\n        shutil.copy2(node,root/\'node\');(root/\'node\').chmod(0o755)\n        (root/\'modules\').mkdir()\n        shutil.copy2(\'usr/sbin/nginx\',root/\'nginx\')\n        shutil.copy2(\'usr/lib/nginx/modules/ngx_rtmp_module.so\',root/\'modules\')\n        (root/\'bridge.cjs\').write_text(bridge)\n        (root/\'nginx.conf\').write_text(conf)\n        (spool/\'hls.js\').write_bytes(data)\n        call(root/\'nginx\',\'-p\',str(root)+\'/\',\'-c\',\'nginx.conf\',\'-t\',\'-e\',\'stderr\')\n        for f in spool.iterdir():\n            if f.is_dir() or f.name==\'nginx.pid\':shutil.chown(f,\'continental-obs\',group)\n        unit.write_text(f"""[Unit]\nDescription=Continental OBS TLS ingest\nAfter=network.target continental.service\n[Service]\nUser=continental-obs\nUMask=0027\nLoadCredential=key:{key}\nLoadCredential=cert:{cert}\nWorkingDirectory={root}\nExecStart={root}/node {root}/bridge.cjs\nExecStopPost=/usr/bin/rm -f {spool}/ready\nRestart=on-failure\nRestartSec=4\nNoNewPrivileges=yes\nPrivateTmp=yes\nProtectSystem=strict\nProtectHome=yes\nReadWritePaths={spool}\n[Install]\nWantedBy=multi-user.target\n""")\n        call(\'systemctl\',\'daemon-reload\')\n        call(\'systemctl\',\'restart\',\'continental.service\')\n        call(\'systemctl\',\'enable\',\'--now\',service)\n        time.sleep(5)\n        if not (spool/\'ready\').exists():raise RuntimeError(\'Ошибка запуска RTMPS · проверьте права службы и порты 1936, 19350\')\n        with socket.create_connection((\'127.0.0.1\',19351),timeout=4):pass\n        with ssl.create_default_context().wrap_socket(socket.create_connection((\'127.0.0.1\',1936),timeout=4),server_hostname=host):pass\n        print(\'OK OBS · локальный TLS и обработчик подключены. Проверьте доступ TCP 1936 извне.\')\n    except BaseException:\n        sp.run([\'systemctl\',\'disable\',\'--now\',service])\n        unit.unlink(missing_ok=True)\n        shutil.rmtree(root);shutil.rmtree(spool)\n        call(\'systemctl\',\'daemon-reload\');call(\'systemctl\',\'restart\',\'continental.service\')\n        raise\n'
if __name__=='__main__':
    import socket,ssl,hashlib
    try:
        root=Path('/opt/continental/app')
        if not all('OBS DIRECT 12' in (root/f).read_text() for f in ('server.mjs','app.js')):deploy()
        print('Проверка службы OBS',flush=True)
        unit=Path('/etc/systemd/system/continental-obs.service')
        if not unit.exists():
            exec(compile(OBS,'obs-install.py','exec'),{'__name__':'__main__'})
        else:
            require('continental-obs' in unit.read_text(),'Неизвестная служба')
            sp.run(['systemctl','enable','continental-obs.service'],check=True)
            sp.run(['systemctl','restart','continental-obs.service'],check=True)
            time.sleep(4)
        for port in [19350,19351,1936]:
            print('Проверка',port,flush=True)
            with socket.create_connection(('127.0.0.1',port),timeout=5) as sock:
                if port==1936:
                    with ssl.create_default_context().wrap_socket(sock,server_hostname='continental-app.duckdns.org'):pass
        print('Проверка плеера')
        require(hashlib.sha256(get('http://127.0.0.1:8080/ct10-hls.js')).hexdigest()=='7c47cd97d7a6e7b98d9623dd8ed9a6d45af4be4085e0c2001cd7175c2b4cfb07','Ошибка HLS')
        if shutil.which('ufw') and 'Status: active' in sp.check_output(['ufw','status'],text=True):
            sp.run(['ufw','allow','1936/tcp'],check=True)
        print('OK OBS · локальный RTMPS и плеер готовы')
    except Exception as e:
        print('СТОП OBS:',str(e)[:320]);sys.exit(1)

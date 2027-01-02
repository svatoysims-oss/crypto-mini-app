UI='// CONTINENTAL LIVE 11\nlet refresh11,epoch11=0,dialog11,watchClub11,origin11\nfunction launch11(preferred){\n const owned=clubs.filter(x=>owner(x)&&x.visible!==false&&data.directory.some(y=>x.id===y.id))\n if(!owned.length||preferred&&!owner(preferred))return \'\'\n const id=preferred?.id||ctSelectedClub\n return \'<section class="launch11"><b>Студия автора</b><label>Клуб для трансляции<select id="choose11">\'+owned.map(x=>\'<option value="\'+e(x.id)+\'" \'+(x.id===id?\'selected\':\'\')+\'>\'+e(x.name)+(data.directory.find(y=>x.id===y.id)?.live?\' · LIVE\':\'\')+\'</option>\').join(\'\')+\'</select></label><div><button type="button" data-start11="studio">Начать эфир</button><button type="button" data-start11="obs">OBS · Сервер и ключ</button></div></section>\'\n}\ndocument.addEventListener(\'click\',async ev=>{\n const b=ev.target.closest(\'[data-start11]\')\n if(!b)return\n const club=$(\'#choose11\')?.value\n if(!clubs.some(x=>x.id===club&&owner(x)))return notify(\'Выберите свой клуб\')\n b.disabled=true\n try{\n  if(watching&&!confirm(\'Закрыть просмотр и открыть студию?\'))return\n  origin11=page\n  ctSelectedClub=club\n  await go(\'studio\')\n  if(b.dataset.start11===\'obs\'&&page===\'studio\'&&!data.directory.find(x=>x.id===club)?.live)await obs10()\n }catch(ex){notify(ex.message)}finally{b.disabled=false}\n})\nfunction follow11(){\n const epoch=++epoch11\n clearTimeout(refresh11)\n const studio=page===\'studio\',events=page===\'events\'\n if(page!==\'streams\'&&!studio&&!events)return\n const id=studio?mine()?.id:events?c?.id:null\n const live=(d,k)=>d.directory.find(x=>x.id===k)?.live\n if(studio&&live(data,id)?.obs){\n  const box=$(\'#monitor11\')\n  if(box){\n   const session=watching=Symbol()\n   request({op:\'watch\',club:id}).then(r=>{\n    if(!box.isConnected||session!==watching)return\n    if(!r.playlist)throw Error(\'Сигнал прерван\')\n    return playObs10(box,data.directory.find(x=>x.id===id),r,session,()=>{},true)\n   }).catch(ex=>{box.textContent=ex.message})\n  }\n }\n let rev=data.liveRev11\n async function tick(){\n  try{\n   if(document.hidden||epoch!==epoch11||stream)return\n   const status=await request({op:\'tenSignal\'})\n   if(status.rev===rev||epoch!==epoch11)return\n   const next=await request({op:\'load\'})\n   if(epoch!==epoch11||!next.directory||stream)return\n   const old=id&&live(data,id),current=id&&live(next,id)\n   if(id&&old?.obs===current?.obs&&!!old===!!current){rev=next.liveRev11;return}\n   if(!studio&&watching&&live(next,watchClub11))return\n   if(!studio&&watching&&!live(next,watchClub11))notify("Эфир завершён")\n   if(!studio&&(document.querySelector(\'dialog[open]\')||app.querySelector(\'form:focus-within,#channel-composer-details[open]\')))return\n   if(studio&&!current?.obs&&!old?.obs)return\n   if(studio&&dialog11?.open)dialog11.close()\n   if(studio&&studioSources.length)studioCleanup()\n   if(events&&!next.clubs.some(x=>x.id===id))return go(\'clubs\')\n   clearInterval(chatTimer);clearTimeout(watchTimer);clearTimeout(stopTimer);watching=null\n   data=next;clubs=data.clubs;user=data.user;c=clubs.find(x=>x.id===c?.id)\n   render()\n   if(studio)notify(current?.obs?\'OBS подключён · Вы в эфире\':\'Эфир завершён\')\n  }catch(ex){\n   if(epoch===epoch11&&dialog11?.open)dialog11.querySelector(\'[role=alert]\').textContent=\'Нет связи с сервером. Повторяем подключение…\'\n  }finally{if(epoch===epoch11)refresh11=setTimeout(tick,studio?2500:5000)}\n }\n refresh11=setTimeout(tick,studio?1200:2500)\n}\n'
SERVER="// CONTINENTAL LIVE 11\nfunction playable11(l){\n return !l.obs||exists10(spool10+l.obs+'.m3u8')\n}\nfunction revision11(){\n const live=[]\n for(const [id,l] of onAir)if(l.until>now()&&playable11(l))live.push([id,l.id])\n return hash11('sha256').update(JSON.stringify(live)).digest('hex')\n}\nimport {createHash as hash11} from 'node:crypto'\n"
CSS='@layer ctPremium {\n#app#app .launch11{background:linear-gradient(125deg,#0b263c,var(--surface10,#0e1925));border:1px solid #175479;border-radius:18px;display:grid;gap:12px;padding:16px}\n#app#app .launch11 b{font-size:18px;color:var(--ct-accent)}\n#app#app .launch11 label{display:grid;gap:6px;font-size:13px;color:#b8cee2}\n#app#app .launch11 select{width:100%;min-width:0;max-width:100%;padding:12px;border-radius:12px;color:white;background:#061522;border:1px solid #245575;font-size:16px}\n#app#app .launch11>div{display:grid;grid-template-columns:1fr 1.25fr;gap:8px}\n#app#app .launch11 button{border:1px solid var(--ct-accent)!important;background:#09243a!important;color:#edf9ff!important;font-size:14px!important;min-height:48px;padding:8px!important;border-radius:var(--ct-radius,12px)!important}\n#app#app .launch11 button:first-child{background:var(--ct-accent)!important;color:#031521!important;font-weight:750}\n#app #monitor11 video{width:100%;aspect-ratio:16/9;background:#000;border-radius:14px}\n}\n'
import re
def once(s,a,b):
    if s.count(a)!=1:raise ValueError('Не совпала версия Studio 10 · '+a[:60])
    return s.replace(a,b)
def server(s):
    if 'CONTINENTAL STUDIO 10' not in s or 'CONTINENTAL LIVE 11' in s:raise ValueError('Нужна версия Studio 10 без Live 11')
    s=once(s,'function extras10(data){',SERVER+'\nfunction extras10(data){\n if(data.user)data.liveRev11=revision11()')
    s=once(s,"if(op==='tenSkin'){","if(op==='tenSignal')return {rev:revision11()}\n if(op==='tenSkin'){")
    return once(s,'if(c.live&&onAir.get(c.id)?.obs)c.live.obs=true',"""if(c.live&&onAir.get(c.id)?.obs){
   if(playable11(onAir.get(c.id)))c.live={...c.live,obs:true}
   else c.live=null
  }""")
def client(s):
    s=once(s,'mountSocial10();installRules10();floating10()', 'mountSocial10();installRules10();floating10();follow11()')
    s=once(s,' <section class="ct26-intro ct26-live-intro">',' ${launch11()}\n <section class="ct26-intro ct26-live-intro">')
    s=once(s,"return '<div id=\"player\" class=\"stack\"></div>'+ (x?.live?", "return launch11(c)+'<div id=\"player\" class=\"stack\"></div>'+ (x?.live?")
    s=once(s,'async function watch(club){','async function watch(club){\n watchClub11=club')
    s=once(s,'<h2>CONTINENTAL STUDIO</h2>','<h2>${e(mine().name)}</h2>')
    s=once(s,'  <video id="camera"',"""  ${l?.obs?'<div id="monitor11">Загрузка эфира…</div>':`<video id="camera" """)
    s=once(s,"  ></video>\n\n  ${l?nav('stop'", "  ></video>`}\n\n  ${l?nav('stop'")
    s=once(s,"function playObs10(root,x,result,session,finish){","function playObs10(root,x,result,session,finish,monitor=false){")
    s=once(s,"+(x.sub?orbitButton('tip'", "+(monitor?'':x.sub?orbitButton('tip'")
    s=once(s," attach10(x.id,root.querySelector('[data-chat10]'))"," if(!monitor)attach10(x.id,root.querySelector('[data-chat10]'))")
    s=once(s,"const title=$('form[data-op=start] [name=title]')?.value||mine().name","dialog11=d\n const title=$('form[data-op=start] [name=title]')?.value||mine().name")
    s=once(s,"+click10('refresh','Проверить подключение')", """+'<p role="status">Ожидаем видео из OBS. Эфир появится автоматически после получения первых кадров.</p>'
    b.hidden=true""")
    s=once(s,"   if(b.dataset.do10==='refresh'){await api();if(data.directory.find(x=>x.id===club)?.live?.obs){d.close();render()}else err.textContent='Ожидаем сигнал из OBS'}","")
    s=once(s,"page==='studio'?'author':'clubs'","page==='studio'?(origin11||'author'):'clubs'")
    s=once(s," if(k==='stop'){await endStream();return go('author')}"," if(k==='stop'){await endStream();return go(origin11||'author')}")
    s=once(s," if(k==='watch'){if(!$('#player'))"," if(k==='studio'&&page!=='studio')origin11=page\n if(k==='watch'){if(!$('#player'))")
    return s+'\n'+UI+'\n'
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
    new={'server.mjs':server(source),'app.js':client(client_source),'style.css':(root/'style.css').read_text()+'\n'+CSS}
    for n in ['platform.html','index.html']:
        if (root/n).is_file():
            old=(root/n).read_text()
            new[n]=re.sub(r'(app\.js|style\.css)(?:\?[^"\s]*)?(?=")',r'\1?v=live11',old)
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
        require(b'CONTINENTAL LIVE 11' in get(base+'/app.js'),'Новый интерфейс не выдаётся')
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

OBS='bridge="\'use strict\'\\nconst tls=require(\'node:tls\'),net=require(\'node:net\'),fs=require(\'node:fs\')\\nconst dir=process.env.CREDENTIALS_DIRECTORY\\nconst server=tls.createServer({key:fs.readFileSync(dir+\'/key\'),cert:fs.readFileSync(dir+\'/cert\'),minVersion:\'TLSv1.2\',handshakeTimeout:8000},s=>{\\n const peer=net.connect(19350,\'127.0.0.1\')\\n const close=()=>{s.destroy();peer.destroy()}\\n for(const stream of [s,peer]){\\n  stream.on(\'error\',close).on(\'close\',close).setTimeout(45000,close)\\n }\\n s.pipe(peer).pipe(s)\\n})\\nserver.maxConnections=100\\nconst p=require(\'node:child_process\').spawn(\'./nginx\',[\'-p\',process.cwd()+\'/\',\'-c\',\'nginx.conf\',\'-e\',\'stderr\',\'-g\',\'daemon off;\'],{stdio:\'inherit\'})\\np.on(\'exit\',()=>process.exit(1))\\nprocess.on(\'SIGTERM\',()=>{p.kill();process.exit()})\\nsetTimeout(()=>server.listen(1936,()=>fs.writeFileSync(\'/var/lib/continental-obs/ready\',\'1\')),600)\\n"\nconf=\'load_module modules/ngx_rtmp_module.so;\\nworker_processes 1;\\nerror_log stderr error;\\npid /var/lib/continental-obs/nginx.pid;\\nevents { worker_connections 256; }\\nrtmp {\\n access_log off;\\n server {\\n  listen 127.0.0.1:19350;\\n  chunk_size 4096;\\n  application live {\\n   live on;\\n   record off;\\n   deny play all;\\n   on_publish http://127.0.0.1:19351/publish;\\n   on_update http://127.0.0.1:19351/update;\\n   notify_update_timeout 10s;\\n   notify_update_strict on;\\n   on_publish_done http://127.0.0.1:19351/end;\\n   hls on;\\n   hls_path /var/lib/continental-obs;\\n   hls_fragment 2s;\\n   hls_playlist_length 12s;\\n   hls_cleanup on;\\n  }\\n }\\n}\\nhttp { access_log off; client_body_temp_path /var/lib/continental-obs/client; proxy_temp_path /var/lib/continental-obs/proxy; fastcgi_temp_path /var/lib/continental-obs/fastcgi; uwsgi_temp_path /var/lib/continental-obs/uwsgi; scgi_temp_path /var/lib/continental-obs/scgi; }\\n\'\nimport os,subprocess as sp,tempfile,hashlib,shutil,pwd,grp,socket,time,ssl\nfrom pathlib import Path\ndef call(*args):\n    return sp.check_output(args,text=True).strip()\nassert os.getuid()==0,\'Запустите от root\'\nhost=\'continental-app.duckdns.org\'\nroot=Path(\'/opt/continental/obs\')\nspool=Path(\'/var/lib/continental-obs\')\nservice=\'continental-obs.service\'\nunit=Path(\'/etc/systemd/system\')/service\nassert \'CONTINENTAL STUDIO 10\' in Path(\'/opt/continental/app/server.mjs\').read_text(),\'Сначала запустите install.py\'\nassert not unit.exists() and not root.exists() and not spool.exists(),\'OBS уже установлен или путь занят\'\ncerts=[Path(\'/etc/letsencrypt/live\')/host/\'fullchain.pem\']\nfor path in [\'/var/lib/caddy/.local/share/caddy/certificates\',\'/root/.local/share/caddy/certificates\']:\n    certs+=list(Path(path).glob(\'*/\'+host+\'/\'+host+\'.crt\'))\nfor cert in certs:\n    key=cert.with_name(\'privkey.pem\') if cert.name==\'fullchain.pem\' else cert.with_suffix(\'.key\')\n    if cert.exists() and key.exists() and \'does match\' in call(\'openssl\',\'x509\',\'-in\',cert,\'-noout\',\'-checkhost\',host) and sp.run([\'openssl\',\'x509\',\'-in\',cert,\'-noout\',\'-checkend\',\'3600\']).returncode==0:\n        ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER).load_cert_chain(cert,key)\n        break\nelse:raise SystemExit(\'Не найден действующий сертификат Caddy или Let’s Encrypt для \'+host)\nfor port in [1936,19350,19351]:\n    with socket.socket() as sock:sock.bind((\'0.0.0.0\',port))\nnode=shutil.which(\'node\')\nassert node and node.startswith(\'/usr/\'),\'Нужен системный Node.js\'\npid=call(\'systemctl\',\'show\',\'continental.service\',\'-p\',\'MainPID\',\'--value\')\ngroup=grp.getgrgid(Path(\'/proc\',pid).stat().st_gid).gr_name\nwith tempfile.TemporaryDirectory() as tmp:\n    os.chdir(tmp)\n    try:call(\'apt-get\',\'download\',\'nginx\',\'libnginx-mod-rtmp\')\n    except sp.CalledProcessError:\n        call(\'apt-get\',\'update\');call(\'apt-get\',\'download\',\'nginx\',\'libnginx-mod-rtmp\')\n    for f in Path(tmp).glob(\'*.deb\'):call(\'dpkg-deb\',\'-x\',f,tmp)\n    data=sp.check_output([\'curl\',\'-fsSL\',\'--max-time\',\'40\',\'https://cdn.jsdelivr.net/npm/hls.js@1.6.13/dist/hls.min.js\'])\n    assert hashlib.sha256(data).hexdigest()==\'7c47cd97d7a6e7b98d9623dd8ed9a6d45af4be4085e0c2001cd7175c2b4cfb07\',\'Неверная версия HLS\'\n    try:pwd.getpwnam(\'continental-obs\')\n    except KeyError:call(\'useradd\',\'--system\',\'--no-create-home\',\'--shell\',\'/usr/sbin/nologin\',\'continental-obs\')\n    root.mkdir(mode=0o755)\n    spool.mkdir(mode=0o750)\n    try:\n        shutil.chown(spool,\'continental-obs\',group);spool.chmod(0o2750)\n        (root/\'modules\').mkdir()\n        shutil.copy2(\'usr/sbin/nginx\',root/\'nginx\')\n        shutil.copy2(\'usr/lib/nginx/modules/ngx_rtmp_module.so\',root/\'modules\')\n        (root/\'bridge.cjs\').write_text(bridge)\n        (root/\'nginx.conf\').write_text(conf)\n        (spool/\'hls.js\').write_bytes(data)\n        call(root/\'nginx\',\'-p\',str(root)+\'/\',\'-c\',\'nginx.conf\',\'-t\',\'-e\',\'stderr\')\n        for f in spool.iterdir():\n            if f.is_dir() or f.name==\'nginx.pid\':shutil.chown(f,\'continental-obs\',group)\n        unit.write_text(f"""[Unit]\nDescription=Continental OBS TLS ingest\nAfter=network.target continental.service\n[Service]\nUser=continental-obs\nUMask=0027\nLoadCredential=key:{key}\nLoadCredential=cert:{cert}\nWorkingDirectory={root}\nExecStart={node} {root}/bridge.cjs\nExecStopPost=/usr/bin/rm -f {spool}/ready\nRestart=on-failure\nRestartSec=4\nNoNewPrivileges=yes\nPrivateTmp=yes\nProtectSystem=strict\nProtectHome=yes\nReadWritePaths={spool}\n[Install]\nWantedBy=multi-user.target\n""")\n        call(\'systemctl\',\'daemon-reload\')\n        call(\'systemctl\',\'restart\',\'continental.service\')\n        call(\'systemctl\',\'enable\',\'--now\',service)\n        time.sleep(3)\n        assert (spool/\'ready\').exists()\n        with socket.create_connection((\'127.0.0.1\',19351),timeout=4):pass\n        with ssl.create_default_context().wrap_socket(socket.create_connection((\'127.0.0.1\',1936),timeout=4),server_hostname=host):pass\n        print(\'OK OBS · локальный TLS и обработчик подключены. Проверьте доступ TCP 1936 извне.\')\n    except BaseException:\n        sp.run([\'systemctl\',\'disable\',\'--now\',service])\n        unit.unlink(missing_ok=True)\n        shutil.rmtree(root);shutil.rmtree(spool)\n        call(\'systemctl\',\'daemon-reload\');call(\'systemctl\',\'restart\',\'continental.service\')\n        raise\n'
if __name__=='__main__':
    try:
        root=Path('/opt/continental/app')
        if not all('CONTINENTAL LIVE 11' in (root/f).read_text() for f in ('server.mjs','app.js')):
            deploy()
        else:print('Live 11 уже установлен')
        unit=Path('/etc/systemd/system/continental-obs.service')
        if not unit.exists():
            print('Запуск приёмника OBS',flush=True)
            exec(compile(OBS,'obs-install.py','exec'),{'__name__':'__main__'})
        else:
            sp.run(['systemctl','enable','--now','continental-obs.service'],check=True)
            time.sleep(3)
        require(Path('/var/lib/continental-obs/ready').exists(),'OBS не запустился. Проверь systemctl status continental-obs.service')
        print('OK Live 11 · Стримы → Выбрать клуб → OBS · Сервер и ключ')
    except Exception as ex:
        print('СТОП:',str(ex)[:320],file=sys.stderr);sys.exit(1)

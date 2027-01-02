bridge="'use strict'\nconst tls=require('node:tls'),net=require('node:net'),fs=require('node:fs')\nconst dir=process.env.CREDENTIALS_DIRECTORY\nconst server=tls.createServer({key:fs.readFileSync(dir+'/key'),cert:fs.readFileSync(dir+'/cert'),minVersion:'TLSv1.2',handshakeTimeout:8000},s=>{\n const peer=net.connect(19350,'127.0.0.1')\n const close=()=>{s.destroy();peer.destroy()}\n for(const stream of [s,peer]){\n  stream.on('error',close).on('close',close).setTimeout(45000,close)\n }\n s.pipe(peer).pipe(s)\n})\nserver.maxConnections=100\nconst p=require('node:child_process').spawn('./nginx',['-p',process.cwd()+'/','-c','nginx.conf','-e','stderr','-g','daemon off;'],{stdio:'inherit'})\np.on('exit',()=>process.exit(1))\nprocess.on('SIGTERM',()=>{p.kill();process.exit()})\nsetTimeout(()=>server.listen(1936,()=>fs.writeFileSync('/var/lib/continental-obs/ready','1')),600)\n"
conf='load_module modules/ngx_rtmp_module.so;\nworker_processes 1;\nerror_log stderr error;\npid /var/lib/continental-obs/nginx.pid;\nevents { worker_connections 256; }\nrtmp {\n access_log off;\n server {\n  listen 127.0.0.1:19350;\n  chunk_size 4096;\n  application live {\n   live on;\n   record off;\n   deny play all;\n   on_publish http://127.0.0.1:19351/publish;\n   on_update http://127.0.0.1:19351/update;\n   notify_update_timeout 10s;\n   notify_update_strict on;\n   on_publish_done http://127.0.0.1:19351/end;\n   hls on;\n   hls_path /var/lib/continental-obs;\n   hls_fragment 2s;\n   hls_playlist_length 12s;\n   hls_cleanup on;\n  }\n }\n}\nhttp { access_log off; client_body_temp_path /var/lib/continental-obs/client; proxy_temp_path /var/lib/continental-obs/proxy; fastcgi_temp_path /var/lib/continental-obs/fastcgi; uwsgi_temp_path /var/lib/continental-obs/uwsgi; scgi_temp_path /var/lib/continental-obs/scgi; }\n'
import os,subprocess as sp,tempfile,hashlib,shutil,pwd,grp,socket,time,ssl
from pathlib import Path
def call(*args):
    return sp.check_output(args,text=True).strip()
assert os.getuid()==0,'Запустите от root'
host='continental-app.duckdns.org'
root=Path('/opt/continental/obs')
spool=Path('/var/lib/continental-obs')
service='continental-obs.service'
unit=Path('/etc/systemd/system')/service
assert 'CONTINENTAL STUDIO 10' in Path('/opt/continental/app/server.mjs').read_text(),'Сначала запустите install.py'
assert not unit.exists() and not root.exists() and not spool.exists(),'OBS уже установлен или путь занят'
certs=[Path('/etc/letsencrypt/live')/host/'fullchain.pem']
for path in ['/var/lib/caddy/.local/share/caddy/certificates','/root/.local/share/caddy/certificates']:
    certs+=list(Path(path).glob('*/'+host+'/'+host+'.crt'))
for cert in certs:
    key=cert.with_name('privkey.pem') if cert.name=='fullchain.pem' else cert.with_suffix('.key')
    if cert.exists() and key.exists() and 'does match' in call('openssl','x509','-in',cert,'-noout','-checkhost',host) and sp.run(['openssl','x509','-in',cert,'-noout','-checkend','3600']).returncode==0:
        ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER).load_cert_chain(cert,key)
        break
else:raise SystemExit('Не найден действующий сертификат Caddy или Let’s Encrypt для '+host)
for port in [1936,19350,19351]:
    with socket.socket() as sock:sock.bind(('0.0.0.0',port))
node=shutil.which('node')
assert node and node.startswith('/usr/'),'Нужен системный Node.js'
pid=call('systemctl','show','continental.service','-p','MainPID','--value')
group=grp.getgrgid(Path('/proc',pid).stat().st_gid).gr_name
with tempfile.TemporaryDirectory() as tmp:
    os.chdir(tmp)
    call('apt-get','download','nginx','libnginx-mod-rtmp')
    for f in Path(tmp).glob('*.deb'):call('dpkg-deb','-x',f,tmp)
    data=sp.check_output(['curl','-fsSL','--max-time','40','https://cdn.jsdelivr.net/npm/hls.js@1.6.13/dist/hls.min.js'])
    assert hashlib.sha256(data).hexdigest()=='7c47cd97d7a6e7b98d9623dd8ed9a6d45af4be4085e0c2001cd7175c2b4cfb07','Неверная версия HLS'
    try:pwd.getpwnam('continental-obs')
    except KeyError:call('useradd','--system','--no-create-home','--shell','/usr/sbin/nologin','continental-obs')
    root.mkdir(mode=0o755)
    spool.mkdir(mode=0o750)
    try:
        shutil.chown(spool,'continental-obs',group);spool.chmod(0o2750)
        (root/'modules').mkdir()
        shutil.copy2('usr/sbin/nginx',root/'nginx')
        shutil.copy2('usr/lib/nginx/modules/ngx_rtmp_module.so',root/'modules')
        (root/'bridge.cjs').write_text(bridge)
        (root/'nginx.conf').write_text(conf)
        (spool/'hls.js').write_bytes(data)
        call(root/'nginx','-p',str(root)+'/','-c','nginx.conf','-t','-e','stderr')
        for f in spool.iterdir():
            if f.is_dir() or f.name=='nginx.pid':shutil.chown(f,'continental-obs',group)
        unit.write_text(f"""[Unit]
Description=Continental OBS TLS ingest
After=network.target continental.service
[Service]
User=continental-obs
UMask=0027
LoadCredential=key:{key}
LoadCredential=cert:{cert}
WorkingDirectory={root}
ExecStart={node} {root}/bridge.cjs
ExecStopPost=/usr/bin/rm -f {spool}/ready
Restart=on-failure
RestartSec=4
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths={spool}
[Install]
WantedBy=multi-user.target
""")
        call('systemctl','daemon-reload')
        call('systemctl','restart','continental.service')
        call('systemctl','enable','--now',service)
        time.sleep(3)
        assert (spool/'ready').exists()
        with socket.create_connection(('127.0.0.1',19351),timeout=4):pass
        with ssl.create_default_context().wrap_socket(socket.create_connection(('127.0.0.1',1936),timeout=4),server_hostname=host):pass
        print('OK OBS · локальный TLS и обработчик подключены. Проверьте доступ TCP 1936 извне.')
    except BaseException:
        sp.run(['systemctl','disable','--now',service])
        unit.unlink(missing_ok=True)
        shutil.rmtree(root);shutil.rmtree(spool)
        call('systemctl','daemon-reload');call('systemctl','restart','continental.service')
        raise

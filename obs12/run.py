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

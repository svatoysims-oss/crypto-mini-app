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

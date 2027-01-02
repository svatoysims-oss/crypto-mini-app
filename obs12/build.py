from pathlib import Path
import runpy
p=Path(__file__).resolve().parent
read=lambda f:(p/f).read_text()
d=read('../studio10/deploy.py').split("if __name__")[0].replace('control10','obs12').replace("b'CONTINENTAL STUDIO 10'","b'OBS DIRECT 12'").replace(",'style.css':(root/'style.css').read_text()+'\\n'+CSS",'')
obs=runpy.run_path(str(p/'../live11/install.py'))['OBS']
obs=obs.replace("node=shutil.which('node')","node=os.path.realpath('/proc/'+call('systemctl','show','continental.service','-p','MainPID','--value')+'/exe')").replace("assert node and node.startswith('/usr/'),'Нужен системный Node.js'","assert Path(node).is_file(),'Node недоступен'").replace("ExecStart={node}", "ExecStart={root}/node").replace("        (root/'modules').mkdir()", "        shutil.copy2(node,root/'node');(root/'node').chmod(0o755)\n        (root/'modules').mkdir()").replace("    certs+=list(Path(path).glob('*/'+host+'/'+host+'.crt'))","    certs+=list(Path(path).glob('*/'+host+'/'+host+'.crt'))\ncerts+=list(Path('/var/lib/docker/volumes').glob('*/_data/caddy/certificates/*/'+host+'/'+host+'.crt'))")
obs=obs.replace("        time.sleep(3)","        time.sleep(5)").replace("        assert (spool/'ready').exists()","        if not (spool/'ready').exists():raise RuntimeError('Ошибка запуска RTMPS · проверьте права службы и порты 1936, 19350')")
(p/'install.py').write_text(read('patch.py')+d+'\nOBS='+repr(obs)+'\n'+read('run.py'))

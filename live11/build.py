from pathlib import Path
p=Path(__file__).resolve().parent
read=lambda name:(p/name).read_text()
d=read('../studio10/deploy.py').replace('control10','live11').replace("b'CONTINENTAL STUDIO 10'","b'CONTINENTAL LIVE 11'")
(p/'install.py').write_text('UI='+repr(read('auto.js'))+'\nSERVER='+repr(read('api.js'))+'\nCSS='+repr(read('style.css'))+'\n'+read('patch.py')+d)
# Optional OBS provisioning after the verified core update, or on retry.
obs=read('../studio10/obs-install.py')
obs=obs.replace("call('apt-get','download','nginx','libnginx-mod-rtmp')","try:call('apt-get','download','nginx','libnginx-mod-rtmp')\n    except sp.CalledProcessError:\n        call('apt-get','update');call('apt-get','download','nginx','libnginx-mod-rtmp')")
body=(p/'install.py').read_text().split("if __name__=='__main__':")[0]
body+='\nOBS='+repr(obs)+'\n'+read('launch.py')
(p/'install.py').write_text(body)

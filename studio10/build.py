from pathlib import Path
import os,json
os.chdir(Path(__file__).resolve().parent)
read=lambda name:Path(name).read_text()
server=read('api.js')+'\nconst overlayHtml10='+json.dumps(read('overlay.html'),ensure_ascii=False)+'\n'+read('obs.js')
client='\n'.join(read(k+'.js') for k in ['view','design','studio','controller'])
Path('install.py').write_text('SERVER='+repr(server)+'\nUI='+repr(client)+'\nCSS='+repr(read('style.css'))+'\n'+read('patch.py')+read('deploy.py'))
Path('obs-install.py').write_text('bridge='+repr(read('bridge.cjs'))+'\nconf='+repr(read('nginx.conf'))+'\n'+read('obs-deploy.py'))

from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parent)
read=lambda key:Path(key).read_text()
SERVER=read('server.js')
UI=read('ui.js').replace('LOGODATA',read('logo.b64'))
CSS=read('sky.css').replace('ARTDATA',read('backgrounds.b64'))
Path('install.py').write_text('SERVER='+repr(SERVER)+'\nUI='+repr(UI)+'\nCSS='+repr(CSS)+'\n'+read('patch.py')+read('deploy.py'))

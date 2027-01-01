from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parent)
read=lambda p:Path(p).read_text()
SERVER=read('course.js')+'\n'+read('manager.js')
UI=read('ui.js')
CSS=read('style.css')
if Path('deploy.py').exists():Path('install.py').write_text('SERVER='+repr(SERVER)+'\nUI='+repr(UI)+'\nCSS='+repr(CSS)+'\n'+read('patch.py')+read('deploy.py'))

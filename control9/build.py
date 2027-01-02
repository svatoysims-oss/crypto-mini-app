from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parent)
read=lambda name:Path(name).read_text()
Path('install.py').write_text('SERVER='+repr(read('api.js'))+'\nUI='+repr(read('ui.js'))+'\nCSS='+repr(read('style.css'))+'\n'+read('patch.py')+read('deploy.py'))

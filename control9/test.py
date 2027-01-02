from pathlib import Path
import runpy,subprocess,sys
p=Path(__file__).resolve().parent
old=runpy.run_path(str(p.parent/'look8/install.py'))
m=runpy.run_path(str(p/'install.py'))
f=Path(sys.argv[1]).read_text().splitlines()
stub='\n'.join(f[357:372]).replace('joined INTEGER','joined INTEGER,ads INTEGER').replace("'test',0","'test',0,0").replace('now=Date.now','now=()=>clock')
s='\n'.join(f[14:155])+"""
// CONTINENTAL REVIEW 7
function event(u,a,access){
 const op=a.op
 if(op==='desk5money'&&a.kind==='client')throw Error('Изменение клиентского баланса доступно только через подтверждение заявки')
 const r5=staff5(u,a,access)
 if(a.op==='orbitAnswer'){}
 return r5
}
function response(){const data=update(u,action,ticket,web,verified)
const op5=action?.op||'load'}
"""
js="import {scryptSync} from 'node:crypto';let clock=10000000000;\n"+stub+'\n'+m['server'](old['server'](s)).replace("read9('/opt/continental/control9.key')","bytes9(32)")+'\n'+(p.parent/'club-manager/course.js').read_text()+'\n'+(p/'assert.mjs').read_text()
subprocess.run(['node','--input-type=module'],input=js,text=True,check=True)
if len(sys.argv)>2:
    dest=Path(sys.argv[2])
    (dest/'fixture.mjs').write_text(js.split("db.exec(\"CREATE TABLE sales")[0].replace('now=()=>clock','now=Date.now')+"""
db.exec("CREATE TABLE sales(uid,paid,gross,created); INSERT INTO people VALUES('1','owner','kimer7',0,0),('4','student','u4',0,0)")
run("INSERT INTO ct_orbit_school VALUES('4',?,1,'{}')",Date.now())
identify9({id:'1',username:'kimer7'},'admin')
export {event,student9,orbitSchool,cfg9}
""")

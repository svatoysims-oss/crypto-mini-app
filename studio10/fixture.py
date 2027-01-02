import runpy,sys
from pathlib import Path
p=Path(__file__).parent
m=runpy.run_path(str(p/'install.py'))
src=Path('/tmp/v10/fixture.mjs').read_text()
src+="""
function update(u,action,ticket,web,verified){
 const result=operate(u,action,ticket,web,verified)
 return result
}
function routeHook(){if(path==='/health')return res.end('ok')}
const sessions=new Map()
const active=(u,x)=>x.visible&&(x.owner===u||x.members[u]>now())
c.members={'4':Date.now()+600000};c.name='ARCANIX';c.posts=[{id:'a',title:'Новый пост',type:'market',body:'Описание',date:now()}]
db.exec('CREATE TABLE previews(uid,author,expires,PRIMARY KEY(uid,author)); CREATE TABLE club_chat_mutes(club,uid,until);')
export {ten10,skin10,c,extras10,transaction10,db,publish10,onAir,route10,watchObs10,sessions}
"""
out=m['server'](src).replace('/var/lib/continental-obs/',sys.argv[1])
Path('/tmp/v10/ten.mjs').write_text(out)

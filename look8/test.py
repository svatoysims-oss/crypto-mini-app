from pathlib import Path
import runpy,subprocess,sys
m=runpy.run_path(str(Path(__file__).with_name('install.py')))
f=Path(sys.argv[1]).read_text().splitlines()
stub='\n'.join(f[357:372]).replace('joined INTEGER','joined INTEGER,ads INTEGER').replace("'test',0","'test',0,0")
s='\n'.join(f[14:155])+"""
// CONTINENTAL REVIEW 7
function event(u,a){
 const op=a.op
 if(op==='desk5money'&&a.kind==='client')throw Error('Изменение клиентского баланса доступно только через подтверждение заявки')
}
function response(){const data=update(u,action,ticket,web,verified)}
"""
js=stub+'\n'+m['server'](s)+'\n'+f[374]+"""
db.exec('CREATE TABLE sales(uid,paid,gross,created)')
const money={ref:id(),kind:'client',amount:'17.45',prev:0}
for(const k of ['support','moderator'])assert.throws(()=>act('desk5money',money,k))
act('desk5money',money,'admin')
act('desk5money',money,'admin')
assert.equal(adj5('2','client'),1745)
assert.throws(()=>act('desk5money',{...money,ref:id()},'admin'))
act('desk5money',{ref:id(),kind:'author',amount:'3.00',prev:800},'admin')
assert.equal(balance('2'),300)
assert.throws(()=>act('desk5avatar',{hide:true},'moderator'))
act('desk5avatar',{hide:true},'admin')
let d={user:{id:'2',photo:'url'},chat:[{uid:'2',photo:'url'},{uid:'1',photo:'good'}]}
cleanPhotos8(d)
assert.equal(d.user.photo,'');assert.equal(d.chat[0].photo,'');assert.equal(d.chat[1].photo,'good')
assert(act('desk5user',{},'admin').avatarHidden)
act('desk5avatar',{hide:false},'admin')
assert(!act('desk5user',{},'admin').avatarHidden)
assert.throws(()=>event('2',{op:'register',ads:true}))
event('2',{op:'register',ads:false,terms:true,confirm8:true})
event('2',{op:'consent',ads:true})
event('2',{op:'consent',ads:false})
assert.deepEqual(all('SELECT ads FROM ct_consent8 ORDER BY seq').map(x=>x.ads),[0,1,0])
assert.equal(all('SELECT * FROM ct_staff_log5').length,4)
console.log('OK staff roles, ledger idempotency, stale edit, author, client, avatar moderation, audit, consent')
"""
subprocess.run(['node','--input-type=module'],input=js,text=True,check=True)

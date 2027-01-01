import {createHmac,createHash,scryptSync,randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
const dir=mkdtempSync(tmpdir()+'/ct-multi-'),DB=dir+'/db'
const token='local-test',base='http://127.0.0.1:18329'
const proc=spawn(process.execPath,['server.mjs'],{env:{ORBIT_TEST:'1',BOT_TOKEN:token,WEB_ORIGIN:base,TELEGRAM_BOT_USERNAME:'FixtureTestBot',ADMIN_ID:'1',ADMIN_HASH:'test:'+scryptSync('admin','test',32).toString('hex'),DB,PORT:'18329'},stdio:'inherit'})
try{
 await wait(500)
 const call=async(id,action={op:'load'},expected=200,ticket)=>{
  const params=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id,first_name:'User'})})
  const key=createHmac('sha256','WebAppData').update(token).digest()
  params.set('hash',createHmac('sha256',key).update([...params].map(k=>k.join('=')).join('\n')).digest('hex'))
  const r=await fetch(base+'/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({init:id?params.toString():'invalid',action,ticket})})
  const d=await r.json();assert.equal(r.status,expected,action.op+' '+d.error);return d
 }
 await call(0,{op:'multiQueue'},400)
 await call(2,{op:'multiList'},400)
 for(const i of [1,2,3])await call(i,{op:'register',terms:true})
 const ticket=(await call(1,{op:'unlock',password:'admin'})).ticket
 const form={name:'Primary',price:1000,about:'Example full description '.repeat(2),sample:'Detailed test example '.repeat(3),plan:'First stream plan repeat '.repeat(2)}
 const db=new DatabaseSync(DB)
 const auth={id:2,first_name:'User',auth_date:Math.floor(Date.now()/1000)}
 auth.hash=createHmac('sha256',createHash('sha256').update(token).digest()).update(Object.entries(auth).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+'='+v).join('\n')).digest('hex')
 const login=await fetch(base+'/web/login',{method:'POST',headers:{'content-type':'application/json',origin:base},body:JSON.stringify(auth)})
 assert.equal(login.status,200)
 const cookie=login.headers.get('set-cookie').split(';')[0]
 async function web(action,expected=200){
  const r=await fetch(base+'/api',{method:'POST',headers:{'content-type':'application/json',origin:base,cookie},body:JSON.stringify({action})})
  const d=await r.json();assert.equal(r.status,expected,action.op+' '+d.error);return d
 }
 const {wallet}=await web({op:'orbitInfo'})
 const pic='data:image/jpeg;base64,/9j/'+ 'A'.repeat(60)
 const submit={op:'orbitSubmit',...form,category:'Обучение',cover:pic,logo:pic,proof:pic,wallet}
 const approve=async (name,n,target)=>{
  const txid=String(n).repeat(64),a={...submit,name,txid,target}
  const {sent}=await web(a)
  await web(a,400)
  const review={op:'orbitReview',id:sent,approve:true,checked:true,txid}
  await call(3,review,400);await call(1,review,400)
  await call(1,{...review,checked:false},400,ticket)
  await call(1,review,200,ticket);await call(1,review,400,ticket)
 }
 await approve('Клуб один',1);await approve('Клуб два',2);await approve('Клуб три',3)
 let r=await call(2);assert.equal(r.clubs.length,3)
 if(process.env.SAMPLE) (await import('node:fs')).writeFileSync(process.env.SAMPLE,JSON.stringify(r))
 const [a,b,c]=r.clubs
 const change={op:'orbitChange',mode:'paused',club:a.id}
 await call(3,change,400);await call(2,change)
 assert.deepEqual((await call(2)).clubs.map(x=>x.id),[b.id,c.id])
 await call(2,{...change,mode:'open'})
 assert.equal((await call(2)).clubs.length,3)
 await call(2,{...change,mode:'deleted',confirm:'wrong'},400)
 await call(2,{...change,mode:'deleted',confirm:a.name})
 await call(2,{...change,mode:'open'},400)
 await call(1,{op:'grant',club:b.id,uid:'3'},200,ticket)
 await call(2,{...change,mode:'deleted',club:b.id,confirm:b.name},400)
 const before=(await call(2)).orbit.owned.find(x=>x.id===b.id).expiry
 await approve('Продление',4,b.id)
 assert.equal((await call(2)).orbit.owned.find(x=>x.id===b.id).expiry,before+2592000000)
 db.prepare('UPDATE ct_orbit_state SET expiry=1 WHERE club=?').run(c.id)
 assert.deepEqual((await call(2)).clubs.map(x=>x.id),[b.id])
 const start=await call(2,{op:'orbitStart'})
 assert.equal(start.lessons.length,1)
 const answer={op:'orbitAnswer',week:1,day:0,answer:'Первое задание'}
 await call(2,{...answer,day:1},400);await call(2,answer)
 db.exec('UPDATE ct_orbit_school SET start=1')
 assert.equal((await call(2,{op:'orbitStart'})).active,false)
 await call(2,answer,400);await approve('Academy',5,'academy')
 const school=(await call(2)).orbit.school
 assert.equal(school.week,2);assert.equal(school.answers['1-0'],answer.answer)
 assert.equal(school.lessons.length,1)
 assert.equal((await call(3)).orbit.requests.length,0)
 assert.equal(db.prepare('SELECT count(*) n FROM ct_orbit_mail').get().n,10)
 const publish={op:'orbitPublishWeek',week:3,days:Array(7).fill(['Урок','Описание урока '.repeat(5),'Практическое задание'])}
 await call(2,publish,400);await call(1,publish,200,ticket);await call(1,publish,400,ticket)
 assert.equal((await call(2)).orbit.school.next,true)
 db.exec('UPDATE ct_orbit_school SET start=1')
 await approve('Academy',6,'academy')
 assert.equal((await call(2)).orbit.school.lessons[0][0],'Урок')
 db.close()
 console.log('OK: registration, 3 clubs, review, roles, duplicate, pause, delete, grant, renewal, expiry, Academy')
}finally{proc.kill();await new Promise(r=>proc.once('exit',r));rmSync(dir,{recursive:true,force:true})}

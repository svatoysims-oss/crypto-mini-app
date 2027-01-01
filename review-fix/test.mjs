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
 const pic='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD5/ooooA//2Q=='
 const initial6=await web({op:'orbitDepositAddress'})
 const submit={...initial6,op:'orbitSubmit',...form,category:'Обучение',cover:pic,logo:pic,proof:pic,wallet}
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
 const getAddress={op:'orbitDepositAddress'}
 const originalWallet=await web(getAddress)
 assert.equal(originalWallet.wallet,'TTbQjX9wJKtrbn3h8Q8dV2AEwQjyDxQB7F')
 const deposit={...submit,...originalWallet,proof:'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD5/ooooA//2Q==',target:'deposit',cents:2000,txid:'a'.repeat(64)}
 const {sent}=await web(deposit)
 const action={op:'orbitReview',id:sent,approve:true,checked:true,cents:1800,txid:deposit.txid}
 await call(1,action,400,ticket)
 await call(1,{...action,correct:true},200,ticket)
 await call(1,{...action,correct:true},400,ticket)
 assert.equal((await call(2)).user.credit5,1800)
 const dep2=await web({...deposit,txid:'b'.repeat(64)})
 await call(1,{...action,id:dep2.sent,cents:2000,txid:'b'.repeat(64)},200,ticket)
 const other={...b,id:randomUUID(),owner:'3',members:{3:Date.now()+100000},price:1500,visible:true}
 db.prepare("INSERT INTO clubs VALUES(?,?)").run(other.id,JSON.stringify(other))
 const spend={op:'orbitSpend',kind:'sub',ref:randomUUID(),club:other.id,cents:1500}
 await web({...spend,cents:1},400)
 await web({...spend,kind:'tip'},400)
 await web({...spend,club:b.id},400)
 await call(2,spend,400)
 assert.equal((await web(spend)).balance,2300)
 await web(spend,400);await web({...spend,ref:randomUUID()},400)
 assert.equal((await call(3)).available,1260)
 await call(3,{op:'start',title:'Прямой эфир',club:other.id,url:''})
 const tip={...spend,kind:'tip',ref:randomUUID(),cents:500}
 await web({...tip,cents:5000},400)
 assert.equal((await web(tip)).balance,1800)
 await web(tip,400)
 await call(3,{op:'stop',club:other.id});await web({...tip,ref:randomUUID()},400)
 assert.equal((await call(3)).available,1680)
 assert.equal((await web({op:'orbitLedger'})).rows.length,4)
 await web({op:'orbitStats'},400)
 const stats=await call(1,{op:'orbitStats'},200,ticket)
 assert.equal(stats.topups,3800);assert.equal(stats.sales.net,1680)
 console.log('OK wallet, review, correction, duplicate, purchase, donation, commission, stats')
 const draftRequest={...submit,op:'orbitDraftSave',name:'Новый клуб'}
 const draft=await call(2,draftRequest)
 const draft2=await call(2,{...draftRequest,name:'Ещё один'})
 assert.equal((await web({op:'load'})).orbit.drafts.length,2)
 const editDraft={...draftRequest,draft:draft.id,version:1,name:'Изменённое название'}
 await call(3,editDraft,400)
 await call(3,{op:'orbitDraftRead',draft:draft.id},400)
 await web(editDraft);await web(editDraft,400)
 assert.equal((await web({op:'orbitDraftRead',draft:draft.id})).payload.name,editDraft.name)
 const receipt={...editDraft,op:'orbitSubmit',txid:'9'.repeat(64)}
 await web(receipt,400)
 await web({...receipt,version:2})
 assert.equal((await call(2)).orbit.drafts.length,1)
 await call(2,{op:'orbitDraftDrop',draft:draft2.id,version:1})
 assert.equal((await web({op:'load'})).orbit.drafts.length,0)
 console.log('OK draft access, editing, version checks, submit and delete')
 await call(4,{op:"register",terms:true})
 for(const uid of [2,4]){
  const txid=(uid===2?'c':'d').repeat(64)
  const a={...await call(uid,getAddress),op:'orbitReceipt',target:'deposit',cents:823,txid,proof:deposit.proof}
  const before=await call(uid)
  await call(uid,{...a,proof:''},400)
  await call(uid,{...a,txid:''},400)
  await call(uid,{...a,target:'academy'},400)
  await call(uid,{...a,cents:0},400)
  const {sent}=await call(uid,a)
  await call(uid,{...a,txid:txid.toUpperCase()},400)
  const pending=await call(uid,{op:'orbitLedger'})
  assert.equal(pending.balance,before.user.credit5)
  assert.equal(pending.deposits[0].status,'pending')
  const detail=await call(1,{op:'orbitDetail',id:sent},200,ticket)
  assert.equal(detail.payload.author,uid===2)
  assert.equal(detail.proof,a.proof)
  await call(uid,{op:'orbitDetail',id:sent},400)
  const review={op:'orbitReview',id:sent,txid,approve:true,checked:true,cents:823}
  await call(uid,review,400);await call(1,review,400)
  await call(1,{...review,checked:false},400,ticket)
  db.exec("CREATE TRIGGER fail7 BEFORE UPDATE OF status ON ct_orbit BEGIN SELECT RAISE(ABORT,'test rollback'); END")
  await call(1,review,400,ticket)
  assert.equal(db.prepare('SELECT status FROM ct_orbit WHERE id=?').get(sent).status,'pending')
  assert.equal(db.prepare('SELECT COUNT(*) n FROM ct_staff_money5 WHERE ref=?').get('deposit:'+sent).n,0)
  db.exec('DROP TRIGGER fail7')
  const posted=await call(1,review,200,ticket)
  assert.equal(posted.posted,true)
  assert.equal(posted.amount,823)
  assert.equal((await call(uid,{op:'orbitBalance7'})).balance,before.user.credit5+823)
  assert.equal((await call(1,{op:'orbitDetail',id:sent},200,ticket)).audit.posted,true)
  await call(1,review,400,ticket)
  const after=await call(uid)
  assert.equal(after.user.credit5,before.user.credit5+823)
  assert.equal(after.available,before.available)
  await call(1,{op:'desk5money',kind:'client',uid:String(uid)},400,ticket)
 }
 const rejected={...await call(3,getAddress),op:'orbitReceipt',target:'deposit',cents:900,txid:'e'.repeat(64),proof:deposit.proof}
 const marker=await call(3,rejected)
 const original=(await call(3)).user.credit5
 await call(1,{op:'orbitReview',id:marker.sent,approve:false,reason:'Деньги не поступили'},200,ticket)
 const last=await call(3,{op:'orbitLedger'})
 assert.equal(last.balance,original);assert.equal(last.deposits[0].status,'rejected')
 console.log('OK author + client receipt, manual authorization, duplicate, rejection, earnings isolation')
 const switchWallet={op:'orbitSetDepositAddress',wallet:'TJRabPrwbZy45sbavfcjinPJC18kjpRTv8',revision:originalWallet.revision}
 await call(2,switchWallet,400);await call(1,switchWallet,400)
 await call(1,{...switchWallet,wallet:switchWallet.wallet.slice(0,-1)+'7'},400,ticket)
 await call(1,{...switchWallet,wallet:originalWallet.wallet},400,ticket)
 assert.deepEqual(await web(getAddress),originalWallet)
 const changed=await call(1,switchWallet,200,ticket)
 assert.equal(changed.revision,2)
 assert.equal((await web(getAddress)).wallet,switchWallet.wallet)
 assert.equal((await call(4,getAddress)).wallet,switchWallet.wallet)
 assert.equal((await web({op:'orbitInfo'})).wallet,wallet)
 await call(1,{...switchWallet,wallet:originalWallet.wallet},400,ticket)
 const old=await call(1,{op:'orbitDetail',id:sent},200,ticket)
 assert.equal(old.wallet,originalWallet.wallet)
 assert.equal(old.previousWallet,true)
 const late={...deposit,txid:'f'.repeat(64)}
 await web({...late,wallet:switchWallet.wallet},400)
 await web({...late,revision:999},400)
 const lateId=(await web(late)).sent
 const lateData=await call(1,{op:'orbitDetail',id:lateId},200,ticket)
 assert.equal(lateData.wallet,originalWallet.wallet);assert.equal(lateData.previousWallet,true)
 const fresh=await call(4,{...late,...changed,op:'orbitReceipt',txid:'0'.repeat(64)})
 const freshData=await call(1,{op:'orbitDetail',id:fresh.sent},200,ticket)
 assert.equal(freshData.wallet,changed.wallet);assert.equal(freshData.previousWallet,false)
 assert.equal(db.prepare('SELECT actor FROM ct_deposit_addresses5 WHERE revision=2').get().actor,'1')
 console.log('OK settings, checksum, role, concurrent switchWallet, saved recipient, address isolation')
 const current6=await call(2,getAddress)
 const before6=await call(2)
 const proof6={...submit,op:'orbitClubReceipt',target:'',name:'Четвёртый клуб',txid:'ae'.repeat(32),...current6}
 await call(2,{...proof6,wallet:originalWallet.wallet},400)
 await call(2,{...proof6,proof:''},400)
 await call(2,{...proof6,target:'academy'},400)
 await call(2,{...proof6,target:'deposit'},400)
 const {sent:newClub}=await call(2,proof6)
 const pending6=await call(1,{op:'orbitDetail',id:newClub},200,ticket)
 assert.equal(pending6.payload.cents,9900)
 assert.equal(pending6.payload.days,30)
 assert.equal(pending6.wallet,changed.wallet)
 assert.equal((await call(2)).orbit.owned.length,before6.orbit.owned.length)
 const review6={op:'orbitReview',id:newClub,approve:true,checked:true,txid:proof6.txid}
 await call(1,review6,200,ticket)
 await call(1,review6,400,ticket)
 const created6=(await call(2)).orbit.owned.find(x=>x.name===proof6.name)
 assert.ok(Math.abs(created6.expiry-Date.now()-2592000000)<5000)
 const next6={...proof6,target:created6.id,txid:'fa'.repeat(32)}
 await call(4,next6,400)
 const renewal=await call(2,next6)
 await call(2,{...next6,txid:'fb'.repeat(32)},400)
 await call(1,{...review6,id:renewal.sent,txid:next6.txid},200,ticket)
 const after6=await call(2)
 assert.equal(after6.orbit.owned.find(x=>x.id===created6.id).expiry,created6.expiry+2592000000)
 assert.equal(before6.user.credit5,after6.user.credit5)
 assert.equal(before6.available,after6.available)
 assert.deepEqual(before6.orbit.owned,after6.orbit.owned.filter(x=>x.id!==created6.id))
 console.log('OK 99 USDT per club, creation, owner renewal, wallet change, isolated periods and balances')
 await call(77,{op:'register',terms:true})
 db.prepare('INSERT INTO forms VALUES(?,?)').run('77',JSON.stringify({id:'77',status:'pending'}))
 const saved=await call(77,{...proof6,...await call(77,getAddress),txid:'73'.repeat(32),name:'Updated'})
 await call(1,{...review6,id:saved.sent,txid:'73'.repeat(32)},200,ticket)
 assert.equal((await call(77)).orbit.owned[0].name,'Updated')
 assert.equal(db.prepare('SELECT uid FROM ct_form_archive7 WHERE request=?').get(saved.sent).uid,'77')
 console.log('OK legacy pending form, rollback on database failure, ledger audit and live balance')
 db.close()
 console.log('OK: registration, 3 clubs, review, roles, duplicate, pause, delete, grant, renewal, expiry, Academy')
}finally{proc.kill();await new Promise(r=>proc.once('exit',r));rmSync(dir,{recursive:true,force:true})}

import {createHmac,createHash,scryptSync,randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
const dir=mkdtempSync(tmpdir()+'/ct-multi-'),DB=dir+'/db'
const token='local-test',base='http://127.0.0.1:18329'
const proc=spawn(process.execPath,['server.mjs'],{env:{BOT_TOKEN:token,WEB_ORIGIN:base,TELEGRAM_BOT_USERNAME:'FixtureTestBot',ADMIN_ID:'1',ADMIN_HASH:'test:'+scryptSync('admin','test',32).toString('hex'),DB,PORT:'18329'},stdio:'inherit'})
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
 let r=await call(2,{op:'apply',...form})
 let primary=(await call(1,{op:'review',author:'2',status:'approved',checks:[true,true,true],version:r.application.version},200,ticket)).directory[0].id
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
 
 for(const name of ['Second','Third'])await call(2,{op:'multiSubmit',...form,name,nonce:randomUUID()})
 const q=(await call(1,{op:'multiQueue'},200,ticket)).rows
 assert.equal(q.length,2)
 await call(3,{op:'multiReview',id:q[0].id,version:q[0].version,status:'approved',checks:[true,true,true]},400,ticket)
 const ids=[]
 for(const [i,x] of q.entries()){
  const review={op:'multiReview',id:x.id,version:x.version,status:'approved',checks:[true,true,true]}
  await call(1,review,400,ticket)
  await call(2,{op:'multiPayCreate',id:x.id},400)
  const order=(await web({op:'multiPayCreate',id:x.id})).order
  assert.equal(order.cents,9900)
  // This test simulates the already verified receipt at the database boundary; the receipt's
  // cryptographic token/address/amount/uniqueness checks are exercised in test.mjs.
  db.prepare("UPDATE ct_pay_orders SET status='paid',txid=?,paid=? WHERE id=?").run(String(i+1).repeat(64),Date.now(),order.id)
  ids.push((await call(1,review,200,ticket)).club)
 }
 assert.equal(new Set([primary,...ids]).size,3)
 r=await call(2);assert.equal(r.clubs.length,3);assert.equal(r.multiClubs.owned.length,3);assert.equal(r.multiClubs.applications.length,2)
 await call(2,{op:'price',club:ids[0],price:2300})
 await call(3,{op:'price',club:ids[0],price:1},400)
 r=await call(2);assert.equal(r.clubs.find(x=>x.id===ids[0]).price,2300);assert.equal(r.clubs.find(x=>x.id===primary).price,1000)
 await call(2,{op:'post',club:ids[1],type:'info',title:'Third only',body:'Private',draft:false})
 r=await call(2);assert.equal(r.clubs.find(x=>x.id===ids[1]).posts.length,1);assert.equal(r.clubs.find(x=>x.id===primary).posts.length,0)
 await call(1,{op:'grant',club:ids[0],uid:'3'},200,ticket)
 r=await call(3);assert.deepEqual(r.clubs.map(x=>x.id),[ids[0]])
 db.close()
 console.log('OK API: separate prices, posts, access, registration, authenticated staff review, 3 clubs')
}finally{proc.kill();await new Promise(r=>proc.once('exit',r));rmSync(dir,{recursive:true,force:true})}

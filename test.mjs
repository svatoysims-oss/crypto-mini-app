import {createHmac,scryptSync} from 'node:crypto'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import vm from 'node:vm'
const dir=mkdtempSync(tmpdir()+'/continental-'),DB=dir+'/db'
const hash=p=>'test:'+scryptSync(p,'test',32).toString('hex')
const token='local-test',base='http://127.0.0.1:18324'
const proc=spawn(process.execPath,['server.mjs'],{env:{BOT_TOKEN:token,ADMIN_ID:'1',SUPPORT_IDS:'3',ADMIN_HASH:hash('admin'),SUPPORT_HASH:hash('support'),DB,PORT:'18324'},stdio:'inherit'})
try{
 await wait(450)
 const call=async(id,action,expected=200,ticket)=>{
  const params=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id,first_name:'User'})})
  const key=createHmac('sha256','WebAppData').update(token).digest()
  params.set('hash',createHmac('sha256',key).update([...params].map(k=>k.join('=')).join('\n')).digest('hex'))
  const r=await fetch(base+'/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({init:id?params.toString():'invalid',action,ticket})})
  const data=await r.json()
  assert.equal(r.status,expected,action?.op+' '+data.error)
  return data
 }
 assert.match(await (await fetch(base)).text(),/telegram-web-app/)
 await call(0,undefined,400)
 assert.equal((await call(4)).registration,true)
 await call(4,{op:'messages'},400)
 await call(4,{op:'register',terms:false},400)
 for(const i of [1,2,3,4,5])await call(i,{op:'register',terms:true})
 const db=new DatabaseSync(DB)
 const pass=async(i,password)=>(await call(i,{op:'unlock',password})).ticket
 const adm=await pass(1,'admin'),sup=await pass(3,'support')
 const staff=(action,code=200)=>call(1,action,code,adm)
 await call(3,{op:'unlock',password:'admin'},400)
 await call(4,{op:'staff'},400,adm)
 assert.equal((await call(3,{op:'staff'},200,sup)).people.length,0)
 await call(3,{op:'rates',fee:10,percent:20},400,sup)
 await staff({op:'rates',fee:2500,percent:7})
 const submission={op:'apply',price:1800,name:'Test',about:'Example '.repeat(5),sample:'Detailed example '.repeat(3),plan:'First stream plan '.repeat(3)}
 let r=await call(2,submission)
 assert.equal(r.directory.length,0)
 const review={op:'review',author:'2',version:r.application.version,checks:[true,true,false],status:'approved'}
 await staff(review,400)
 await staff({...review,status:'returned',note:'Retry'})
 r=await call(2,submission)
 review.checks[2]=true
 await staff(review,400)
 review.version=r.application.version
 const club=(await staff(review)).directory[0].id
 await staff(review,400)
 const trade={op:'post',club,type:'trade',title:'TEST',symbol:'TEST/USD',entry:'10',stop:'12',target:'14',side:'LONG',body:'Test',draft:true}
 await call(2,trade,400)
 trade.stop='9'
 const post=(await call(2,trade)).clubs[0].posts[0]
 assert.equal(post.signal.entry,10)
 await call(4,trade,400)
 await call(2,{op:'start',club,title:'Private',url:'https://example.org/watch'})
 await call(4,{op:'watch',club},400)
 assert(!JSON.stringify(await call(4)).includes('example.org'))
 await call(2,{op:'stop',club})
 await call(2,{op:'start',club,title:'Live'})
 assert((await call(4,{op:'watch',club})).waiting)
 const stream=(await call(2)).directory[0].live.stream
 await call(2,{op:'push',club,stream,data:'data:video/webm;base64,SGk='})
 assert((await call(4,{op:'segment',club})).locked)
 assert((await call(4,{op:'watch',club})).remain<=300000)
 assert.equal((await call(4,{op:'segment',club})).seg.seq,1)
 db.exec('UPDATE previews SET expires=0')
 assert((await call(4,{op:'watch',club})).locked)
 assert((await call(4,{op:'segment',club})).locked)
 await staff({op:'grant',club,uid:'4'})
 assert.equal((await call(4,{op:'segment',club})).remain,null)
 assert.equal((await call(4)).clubs[0].posts.length,0)
 assert.equal((await call(4)).directory[0].sales,0)
 await call(2,{op:'publish',club,id:post.id})
 assert.equal((await call(4)).clubs[0].posts.length,1)
 await call(4,{op:'delete',club,id:post.id},400)
 for(const body of ['https://a.io','t.me/Test','test . com','@someone','тест.рф'])await call(4,{op:'chat',body},400)
 await call(4,{op:'chat',body:'text',file:{}},400)
 const m=(await call(4,{op:'chat',body:'Привет. Как дела?'})).messages[0]
 await call(4,{op:'hideMessage',id:m.id},400)
 await call(3,{op:'hideMessage',id:m.id},200,sup)
 assert.equal((await call(4,{op:'messages'})).messages.length,0)
 await call(4,{op:'consent',ads:true})
 assert.equal((await call(4)).user.ads,true)
 await call(4,{op:'consent',ads:false})
 await call(2,{op:'withdraw',amount:1},400)
 db.exec("INSERT INTO sales VALUES('test','2','4',1800,1674,1,100)")
 assert.equal((await call(4)).directory[0].sales,1)
 const w=(await call(2,{op:'withdraw',amount:1600})).withdrawals[0]
 await call(2,{op:'withdraw',amount:1600},400)
 const settle={op:'settle',id:w.id,status:'paid',ref:'test'}
 await call(3,settle,400,sup)
 await staff(settle)
 await staff(settle,400)
 assert.equal((await call(2)).available,74)

 const el={},navEl={}
 const context=vm.createContext({window:{},document:{querySelector:q=>q==='nav'?navEl:el},fetch:async()=>({ok:true,json:()=>call(2)}),scrollTo(){},clearTimeout,clearInterval,setTimeout,payload:await call(2),adminPanel:await staff({op:'staff'})})
 vm.runInContext(readFileSync('model.js','utf8')+'\n'+readFileSync('app.js','utf8'),context)
 await wait(80)
 vm.runInContext("data=payload;user=data.user;clubs=data.clubs;c=clubs[0];panel=adminPanel;ticket='test'",context)
 for(const k of ['clubs','profile','author','streams','staff','studio','club','info','learning','schedule','steps','edit','trade','events']){
  vm.runInContext("page='"+k+"';render()",context)
  assert(el.innerHTML.length>250,k)
 }
 vm.runInContext("data={name:'Test'};register()",context)
 assert(el.innerHTML.includes('Зарегистрироваться'))
 await staff({op:'suspend',author:'2'})
 assert.equal((await call(4)).clubs.length,0)
 await call(2,trade,400)
 await staff({op:'logout'})
 await staff({op:'staff'},400)
 db.close()
 console.log('Passed: registration, roles, moderation, signals, live access, chat, consent, accounting, UI renders')
}finally{proc.kill();rmSync(dir,{recursive:true,force:true})}

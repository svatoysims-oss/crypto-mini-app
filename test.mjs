import {createHmac,scryptSync,createHash} from 'node:crypto'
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
const proc=spawn(process.execPath,['server.mjs'],{env:{BOT_TOKEN:token,WEB_ORIGIN:base,TELEGRAM_BOT_USERNAME:'FixtureTestBot',ADMIN_ID:'1',SUPPORT_IDS:'3',ADMIN_HASH:hash('admin'),SUPPORT_HASH:hash('support'),DB,PORT:'18324'},stdio:'inherit'})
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
 await call(4,{op:'chatEdit',id:m.id,body:'Изменённый текст'})
 assert.equal((await call(4,{op:'messages'})).messages[0].body,'Изменённый текст')
 await call(5,{op:'chatEdit',id:m.id,body:'Чужая правка'},400)
 await call(4,{op:'chatPin',id:m.id},400)
 await call(3,{op:'chatPin',id:m.id},200,sup)
 assert.equal((await call(5,{op:'chatPins'})).pins[0].id,m.id)
 await call(3,{op:'chatMute',id:m.id,minutes:60},200,sup)
 await call(4,{op:'chat',body:'Не проходит'},400)
 await call(3,{op:'chatUnmute',id:m.id},200,sup)
 await call(3,{op:'chatUnpin',id:m.id},200,sup)
 assert.equal((await call(5,{op:'chatPins'})).pins.length,0)
 await call(4,{op:'chatAudit'},400)
 assert((await call(3,{op:'chatAudit'},200,sup)).audit.length>0)
 await call(4,{op:'hideMessage',id:m.id},400)
 await call(3,{op:'hideMessage',id:m.id},200,sup)
 assert.equal((await call(4,{op:'messages'})).messages.length,0)
 await call(4,{op:'consent',ads:true})
 assert.equal((await call(4)).user.ads,true)
 await call(4,{op:'consent',ads:false})
 await call(2,{op:'withdraw',amount:1},400)
 db.exec("INSERT INTO sales VALUES('test','2','4',1800,1674,1,100)")
 assert.equal((await call(4)).directory[0].sales,1)
 const walletBytes=Buffer.concat([Buffer.from([65]),Buffer.alloc(20,7)])
 const checksum=createHash('sha256').update(createHash('sha256').update(walletBytes).digest()).digest().subarray(0,4)
 let walletNum=BigInt('0x'+Buffer.concat([walletBytes,checksum]).toString('hex')),wallet=''
 while(walletNum){wallet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'[Number(walletNum%58n)]+wallet;walletNum/=58n}
 const w=(await call(2,{op:'withdraw',amount:1600,wallet})).withdrawals[0]
 await call(2,{op:'withdraw',amount:1600},400)
 const settle={op:'settle',id:w.id,status:'paid',ref:'a'.repeat(64)}
 await call(3,settle,400,sup)
 await staff(settle)
 await staff(settle,400)
 assert.equal((await call(2)).available,74)

 const trial={op:'continentalTestAccess',club}
 await call(8,trial,400)
 await call(2,trial,400)
 await call(5,{...trial,club:'unknown'},400)
 const before=await call(2)
 const first=await call(5,trial)
 assert(Math.abs(first.until-Date.now()-30*864e5)<5000)
 assert.equal((await call(5,trial)).until,first.until)
 assert.equal((await call(5,{...trial,op:'testSubscription'})).until,first.until)
 const after=await call(2)
 assert.equal(after.available,before.available)
 assert.equal(after.directory[0].sales,before.directory[0].sales)
 assert.equal((await call(5)).clubs[0].members['5'],first.until)
 for(const type of ['support','rules','steps','events','info','trade','learning','record','market','analysis']){
  const a={op:'post',club,type,title:'test',body:'test',url:'',draft:true,time:type==='events'?new Date(Date.now()+864e5).toISOString():''}
  const id=(await call(2,a)).clubs[0].posts[0].id
  assert(!(await call(5)).clubs[0].posts.some(x=>x.id===id))
  await call(2,{...a,id,title:'changed'})
  await call(2,{op:'publish',club,id})
  const p=(await call(5)).clubs[0].posts.find(x=>x.id===id)
  assert.equal(p.title,'changed')
  assert.equal(p.type,type)
  await call(5,{op:'delete',id,club},400)
  await call(2,{op:'delete',id,club})
 }
 console.log('Test access, draft visibility, edit, publish and delete passed')

 for(const i of [6,7])await call(i,{op:'register',terms:true})
 const secondApp=await call(6,{...submission,name:'Second club'})
 const second=(await staff({op:'review',author:'6',version:secondApp.application.version,checks:[true,true,true],status:'approved'})).directory.find(x=>x.name==='Second club').id
 await call(7,{op:'continentalTestAccess',club:second})
 assert.equal((await call(7)).clubs.length,1)
 assert.equal((await call(7)).clubs[0].id,second)
 assert(!(await call(5)).clubs.some(x=>x.id===second))
 const options={op:'channelSettings',club,name:'Continental Test',about:'Updated explanation for this club',price:1200,support:'test_admin',reactions:'1',steps:'1\n2\n3\n4\n5',rules:'Respect each other',bing:'https://bingx.com/'}
 await call(5,options,400)
 await call(2,options)
 assert.equal((await call(5)).clubs[0].name,'Continental Test')
 await call(5,{op:'supportRoute',club,handle:'platform_admin'},400)
 await staff({op:'supportRoute',club,handle:'platform_admin'})
 assert.equal((await call(5)).clubs[0].platformSupport,'platform_admin')
 await staff({op:'supportRoute',club,handle:''})
 const scheduled=(await call(2,{op:'post',club,type:'events',title:'Event',body:'agenda',time:new Date(Date.now()+864e5).toISOString()})).clubs[0].posts[0]
 const archive={op:'post',club,type:'record',eventId:scheduled.id,title:'Replay',body:'recording',url:'https://example.org/replay'}
 assert.equal((await call(2,archive)).clubs[0].posts[0].eventId,scheduled.id)
 await call(2,archive,400)
 await call(7,{op:'channelStats',club},400)
 await call(7,{op:'clubChatLoad',club},400)
 await call(7,{op:'post',club,type:'info',title:'Intrusion',body:'x'},400)
 await call(5,{op:'clubChatSend',club,body:'https://example.org'},400)
 await call(5,{op:'clubChatSend',club,body:'hello',file:{}},400)
 await call(5,{op:'clubChatSend',club,body:'Привет клуб'})
 const msg=(await call(2,{op:'clubChatLoad',club})).messages[0]
 await call(7,{op:'clubChatDelete',club,id:msg.id},400)
 await call(4,{op:'clubChatPin',club,id:msg.id},400)
 await call(2,{op:'clubChatPin',club,id:msg.id})
 assert.equal((await call(5,{op:'clubChatLoad',club})).pins[0].id,msg.id)
 await call(4,{op:'clubChatReact',club,id:msg.id,emoji:'👍'})
 assert.equal((await call(5,{op:'clubChatLoad',club})).messages[0].reactions[0].count,1)
 await call(2,{op:'clubChatMute',club,id:msg.id,minutes:60})
 await call(5,{op:'clubChatSend',club,body:'Muted'},400)
 await call(2,{op:'clubChatUnmute',club,id:msg.id})
 await call(2,{op:'clubRole',club,uid:'4',role:'editor'})
 const a={op:'post',club,type:'learning',title:'Lesson',body:'Lesson content',file:{url:'data:video/mp4;base64,SGk=',type:'video/mp4'},draft:true}
 const draft=(await call(4,a)).clubs[0].posts[0]
 assert(!(await call(5)).clubs[0].posts.some(p=>p.id===draft.id))
 await call(4,{op:'publish',club,id:draft.id})
 await call(5,{op:'lessonPosition',club,post:draft.id,seconds:13})
 assert.equal((await call(5)).positions[0].seconds,13)
 await call(7,{op:'lessonPosition',club,post:draft.id,seconds:13},400)
 await call(5,{op:'channelVote',club,post:draft.id,vote:1})
 assert.equal((await call(2,{op:'channelStats',club})).posts.find(p=>p.id===draft.id).likes,1)
 await call(2,{op:'clubRole',club,uid:'4',role:'moderator'})
 await call(4,a,400)
 await call(4,{op:'clubChatDelete',club,id:msg.id})
 const planned=(await call(2,{op:'post',club,type:'info',title:'Later',body:'later',publishAt:new Date(Date.now()+60000).toISOString()})).clubs[0].posts[0]
 assert(!(await call(5)).clubs[0].posts.some(p=>p.id===planned.id))
 async function fileRequest(i,path){
  const params=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id:i,first_name:'User'})})
  const key=createHmac('sha256','WebAppData').update(token).digest()
  params.set('hash',createHmac('sha256',key).update([...params].map(k=>k.join('=')).join('\n')).digest('hex'))
  const r=await fetch(base+'/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({init:params.toString()})})
  const cookie=r.headers.get('set-cookie').split(';')[0]
  return fetch(base+path,{headers:{cookie}})
 }
 assert.equal(await (await fileRequest(5,draft.file.url)).text(),'Hi')
 assert.equal((await fileRequest(7,draft.file.url)).status,400)
 await staff({op:'revoke',club,uid:'5'})
 await call(5,{op:'clubChatLoad',club},400)
 assert.equal((await fileRequest(5,draft.file.url)).status,400)
 assert(!(await call(5)).clubs.some(x=>x.id===club))
 assert((await staff({op:'fullTest'})).results.every(r=>r.ok))
 await call(3,{op:'fullTest'},400,sup)
 await call(7,{op:'adminChatList'},400)
 await call(7,{op:'academyToggle',key:'academy0'})
 assert.equal((await call(7)).user.state.academy0,true)
 console.log('Cross-club isolation, roles, chat moderation, reactions, scheduled posts, lesson position and academy passed')
 const el={},navEl={}
 const context=vm.createContext({window:{},document:{addEventListener(){},querySelector:q=>q==='nav'?navEl:el},fetch:async()=>({ok:true,headers:{get:()=>'application/json'},json:()=>call(2)}),scrollTo(){},clearTimeout,clearInterval,setTimeout,payload:await call(2),adminPanel:await staff({op:'staff'})})
 vm.runInContext(readFileSync('model.js','utf8')+'\n'+readFileSync('app.js','utf8'),context)
 await wait(80)
 vm.runInContext("data=payload;user=data.user;clubs=data.clubs;c=clubs[0];panel=adminPanel;ticket='test';user.role='admin'",context)
 for(const k of ['clubs','profile','author','streams','staff','setup','help','studio','club','info','learning','schedule','steps','edit','trade','events']){
  vm.runInContext("page='"+k+"';render()",context)
  assert(el.innerHTML.length>250,k)
  if(k==='edit')assert(el.innerHTML.includes('direct-channel-form'))
  if(k==='trade')assert(el.innerHTML.includes('value="trade" selected'))
 }
 vm.runInContext("data={name:'Test'};register()",context)
 assert(el.innerHTML.includes('Зарегистрироваться'))
 const supportTicket=await call(4,{op:'supportOpen',club,subject:'Проверка доступа',body:'Нужна помощь с подпиской'})
 const thread=supportTicket.thread.id
 assert.equal((await call(4,{op:'supportList'})).threads.length,1)
 await call(7,{op:'supportRead',thread},400)
 await call(7,{op:'supportReply',thread,body:'Чужой ответ'},400)
 await call(3,{op:'supportInbox'},400)
 assert.equal((await call(3,{op:'supportInbox'},200,sup)).threads[0].id,thread)
 assert.equal((await staff({op:'supportReply',thread,body:'Помогаем решить'})).messages.at(-1).staff,1)
 assert.equal((await call(4,{op:'supportRead',thread})).messages.length,2)
 await call(4,{op:'supportClose',thread})
 await staff({op:'supportReply',thread,body:'closed'},400)
 await call(4,{op:'supportReopen',thread})
 await staff({op:'suspend',author:'2',enabled:false})
 await call(5,trial,400)
 assert.equal((await call(4)).clubs.length,0)
 await call(2,trade,400)
 assert.equal((await call(2)).ownerClub.visible,false)
 await call(3,{op:'resumeApproved'},400,sup)
 await staff({op:'resumeApproved'})
 assert.equal((await call(2)).ownerClub.visible,true)
 assert.equal((await call(4)).clubs[0].id,club)
 console.log('Private support, roles and explicit approved-author resumption passed')
 // The standalone web session is separately authenticated; Mini App requests cannot create crypto orders.
 const widget={id:4,first_name:'User',auth_date:Math.floor(Date.now()/1000)}
 widget.hash=createHmac('sha256',createHash('sha256').update(token).digest()).update(Object.entries(widget).sort(([a],[b])=>a.localeCompare(b)).map(x=>x.join('=')).join('\n')).digest('hex')
 const login=await fetch(base+'/web/login',{method:'POST',headers:{'content-type':'application/json',origin:base},body:JSON.stringify(widget)})
 assert.equal(login.status,200)
 const cookie=login.headers.get('set-cookie').split(';')[0]
 const web=async(action,expected=200,origin=base)=>{const r=await fetch(base+'/api',{method:'POST',headers:{'content-type':'application/json',origin,cookie},body:JSON.stringify({action})});assert.equal(r.status,expected);return await r.json()}
 assert.equal((await web({op:'load'})).webMode,true)
 await web({op:'load'},400,'https://bad.example')
 assert.equal((await (await fetch(base+'/web')).text()).includes('/web-client.js'),true)
 await staff({op:'paySettings',wallet:'TJRabPrwbZy45sbavfcjinPJC18kjpRTv8',enabled:true,trial:false})
 assert.equal((await call(4)).paymentReady,false)
 await call(4,{op:'payCreate',club,kind:'client'},400)
 const order=await web({op:'payCreate',club,kind:'client'})
 assert(order.order.units>0)
 assert.equal((await web({op:'load'})).paymentReady,true)
 await staff({op:'logout'})
 await staff({op:'staff'},400)
 db.close()
 console.log('Passed: registration, roles, moderation, signals, live access, chat, consent, accounting, UI renders')
}finally{proc.kill();rmSync(dir,{recursive:true,force:true})}

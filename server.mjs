import {createServer} from 'node:http'
import {createHmac,timingSafeEqual} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {apply,check,club,day} from './model.js'
import {installFeatures} from './features.mjs'
import {installSupport} from './support.mjs'
import {installPayments,solidReceipt} from './payments.mjs'
import {installWebAuth} from './web-auth.mjs'

const {BOT_TOKEN,ADMIN_ID,PORT=8080,DB='./clubs.sqlite'}=process.env
if(!BOT_TOKEN||!/^\d+$/.test(ADMIN_ID||''))throw Error('Configure BOT_TOKEN and ADMIN_ID')
const db=new DatabaseSync(DB)
db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,state TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS clubs(id TEXT PRIMARY KEY,data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY,club TEXT,type TEXT,data BLOB);`)
const mac=(key,value)=>createHmac('sha256',key).update(value).digest()
const secret=mac('WebAppData',BOT_TOKEN)
function auth(init){
 check(typeof init==='string'&&init.length<16000,'Открой приложение через Telegram')
 const data=new URLSearchParams(init), hash=data.get('hash')||''
 data.delete('hash');data.sort()
 const message=[...data].map(([k,v])=>k+'='+v).join('\n')
 check(/^[a-f0-9]{64}$/.test(hash)&&timingSafeEqual(mac(secret,message),Buffer.from(hash,'hex')),'Открой приложение через Telegram')
 const age=Date.now()/1000-Number(data.get('auth_date'))
 check(age>=-60&&age<3600,'Открой приложение заново в Telegram')
 const u=JSON.parse(data.get('user')),id=String(u.id)
 check(/^\d+$/.test(id))
 return {id,name:String(u.first_name),username:u.username||""}

}
import {scryptSync} from 'node:crypto'
db.exec(`CREATE TABLE IF NOT EXISTS people(id TEXT PRIMARY KEY,name TEXT,handle TEXT,joined INTEGER,ads INTEGER,changed INTEGER);
CREATE TABLE IF NOT EXISTS forms(id TEXT PRIMARY KEY,data TEXT);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,uid TEXT,name TEXT,body TEXT,created INTEGER);
CREATE TABLE IF NOT EXISTS previews(uid TEXT,author TEXT,expires INTEGER,PRIMARY KEY(uid,author));
CREATE TABLE IF NOT EXISTS sales(ref TEXT PRIMARY KEY,author TEXT,uid TEXT,gross INTEGER,net INTEGER,paid INTEGER,created INTEGER);
CREATE TABLE IF NOT EXISTS withdrawals(id TEXT PRIMARY KEY,author TEXT,amount INTEGER,status TEXT,created INTEGER,ref TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS config(id INTEGER PRIMARY KEY,fee INTEGER,percent INTEGER);
INSERT OR IGNORE INTO config(id,fee,percent) VALUES(1,0,0);
CREATE TABLE IF NOT EXISTS audit(uid TEXT,action TEXT,target TEXT,created INTEGER);`)
const run=(q,...p)=>db.prepare(q).run(...p),one=(q,...p)=>db.prepare(q).get(...p),all=(q,...p)=>db.prepare(q).all(...p)
const now=()=>Date.now(),id=()=>crypto.randomUUID()
const staff=new Map(),failed=new Map(),onAir=new Map(),sessions=new Map()
const allClubs=()=>all('SELECT data FROM clubs').map(x=>JSON.parse(x.data)).filter(x=>x.v===3)
const saveClub=c=>run('INSERT INTO clubs(id,data) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data',c.id,JSON.stringify(c))
const formFor=u=>JSON.parse(one('SELECT data FROM forms WHERE id=?',u)?.data||'null')
const saveForm=f=>run('INSERT INTO forms(id,data) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data',f.id,JSON.stringify(f))
const roleFor=u=>u===ADMIN_ID?'admin':(process.env.SUPPORT_IDS||'').split(',').includes(u)?'support':''
const active=(u,c)=>c&&c.visible&&(u===c.owner||c.members[u]>now())
const money=(n,min=0,max=100000000)=>{check(/^\d+$/.test(String(n))&&+n>=min&&+n<=max,'Проверь сумму');return +n}
const txt=(v,n=120,min=1)=>{check(typeof v==='string'&&v.trim().length>=min&&v.trim().length<=n,'Проверь длину текста');return v.trim()}
const url=v=>{if(!v)return '';const x=new URL(txt(v,1500));check(x.protocol==='https:'&&!x.username&&!x.password,'Нужна HTTPS-ссылка');return x.href}
const cfg=()=>one('SELECT fee,percent FROM config')
const balance=u=>one(`SELECT COALESCE((SELECT SUM(net) FROM sales WHERE author=? AND paid=1),0)-
 COALESCE((SELECT SUM(amount) FROM withdrawals WHERE author=? AND status!='rejected'),0) AS available`,u,u).available
function unlock(u,password){
 const role=roleFor(u),hash=process.env[role.toUpperCase()+'_HASH']||''
 const [salt,expected]=hash.split(':')
 check(role&&salt&&/^[0-9a-f]{64}$/.test(expected),'Вход сотрудников не настроен')
 const f=failed.get(u)||{tries:0,until:0}
 if(now()>=f.until){f.tries=0;f.until=now()+600000}
 check(f.tries<5,'Повтори через 10 минут')
 f.tries++;failed.set(u,f)
 check(timingSafeEqual(scryptSync(txt(password,200),salt,32),Buffer.from(expected,'hex')),'Неверный пароль')
 failed.delete(u)
 const ticket=id()
 staff.set(ticket,{u,until:now()+900000});return ticket
}
function chatValue(s){
 const value=txt(s,800).normalize('NFKC').replace(/\p{Cf}/gu,'')
 const compact=value.toLowerCase().replace(/[。．｡․]/g,'.').replace(/\s+\.\s*/g,'.').replace(/\.\s+(?=(?:com|net|org|me|io|ru|ua|app|club|info|xyz|рф)\b)/g,'.')
 check(value.trim()&&!/(?:https?|ftp|tg:|www\.|@|:\/\/|[\p{L}\d-]+(?:\.|\[dot\]|\(dot\))[\p{L}]{2,}|(?:\d+\.){3}\d+)/u.test(compact),'В чате разрешён только текст без ссылок и упоминаний')
 return value
}
const pay=installPayments(db,{all,one,run,check,txt,money,now,saveClub,roleFor})
const webAuth=installWebAuth(BOT_TOKEN)
const fx=installFeatures(db,{all,one,run,check,txt,url,money,now,active,saveClub,roleFor,chatValue,testAccess:pay.trial})
const help=installSupport(db,{all,one,run,check,txt,now})
const liveFor=c=>{const x=onAir.get(c.id);return c.visible&&x&&x.until>now()?x:null}
setInterval(()=>{
 for(const m of [staff,onAir,sessions,failed])for(const [k,v] of m)if(v.until<=now())m.delete(k)
},15000).unref()
function operate(user,a={},ticket='',web=false,verified=null){
 const u=user.id,role=roleFor(u),lock=staff.get(ticket)
 const access=lock?.u===u&&lock.until>now()?role:''
 const admin=access==='admin',support=admin||access==='support'
 const op=a.op||'load'
 const person=one('SELECT * FROM people WHERE id=?',u)
 if(!person&&op==='load')return {registration:true,name:user.name}
 if(!person){
  check(op==='register'&&a.terms===true,'Сначала зарегистрируйся через Telegram')
  run('INSERT INTO people(id,name,handle,joined,ads,changed) VALUES(?,?,?,?,?,?)',u,user.name,user.username,now(),a.ads===true?1:0,now())
 }
 if(person&&(person.name!==user.name||person.handle!==user.username))run('UPDATE people SET name=?,handle=? WHERE id=?',user.name,user.username,u)
 if(op==='unlock')return {ticket:unlock(u,a.password)}
 if(op==='logout'){staff.delete(ticket);return {locked:true}}
 const general=fx.generalChat(user,a,{admin,support,op});if(general)return general
 if(op==='staff'){
  check(support,'Войди по паролю повторно')
  const tasks=all('SELECT data FROM forms').map(x=>JSON.parse(x.data))
  return {access,...fx.generalRows(u,support),authorCatalog:admin?allClubs().map(c=>({id:c.id,name:c.name,owner:c.owner,visible:!!c.visible,status:formFor(c.owner)?.status||''})):[],supportThreads:help.list(u,true),paymentSettings:admin?pay.settings():null,paymentOrders:admin?pay.list():[],tasks:admin?tasks:tasks.map(({name,status})=>({name,status})),
   people:admin?all('SELECT * FROM people ORDER BY joined DESC'):[],
   withdrawals:admin?fx.payouts(all('SELECT * FROM withdrawals ORDER BY created DESC')):[],config:cfg()}
 }
 const clubs=allClubs(),mine=clubs.find(x=>x.owner===u)
 const c=clubs.find(x=>x.id===a.club),f=formFor(u)
 user.state=JSON.parse(one('SELECT state FROM users WHERE id=?',u)?.state||'{}')
 const paymentResult=pay.operation(user,a,{web,admin,support,op,clubs,verified});if(paymentResult)return paymentResult
 const supportResult=help.operation(user,a,{support,op,clubs});if(supportResult)return supportResult
 const extension=fx.operation(user,a,{c,clubs,admin,support,op,state:user.state});if(extension)return extension
 if(op==='watch'||op==='segment'){
  const live=c&&liveFor(c);check(live,'Эфир завершён')
  const sub=active(u,c)
  if(live.url){check(sub,'Внешние трансляции доступны только подписчикам');return {url:live.url}}
  if(!live.parts.length)return {waiting:true}
  if(op==='watch'&&!sub)run('INSERT OR IGNORE INTO previews(uid,author,expires) VALUES(?,?,?)',u,c.owner,now()+300000)
  const expires=sub?null:one('SELECT expires FROM previews WHERE uid=? AND author=?',u,c.owner)?.expires
  if(!sub&&!(expires>now()))return {locked:true}
  live.viewers.set(u,now()+12000)
  const seg=live.parts.find(p=>p.seq>Number(a.seq||0))
  return {viewers:[...live.viewers.values()].filter(t=>t>now()).length,remain:sub?null:expires-now(),seg:op==='segment'?seg:undefined}
 }
 if(op==='push'){
  const live=c&&liveFor(c)
  check(live&&c.owner===u&&a.stream===live.id&&!live.url)
  check(/^data:video\/(webm|mp4)(;codecs=[\w., -]+)?;base64,[a-zA-Z0-9+/=]+$/i.test(txt(a.data,1800000)),'Неподдерживаемое видео')
  live.parts.push({seq:++live.seq,data:a.data})
  live.parts=live.parts.slice(-3);live.until=now()+25000
  return {ok:true}
 }

 if(op==='register'||op==='consent'){
  run('UPDATE people SET ads=?,changed=? WHERE id=?',a.ads===true?1:0,now(),u)
 }else if(op==='apply'){
  check(!mine&&f?.status!=='pending','Заявка уже отправлена')
  const name=txt(a.name,48,2),about=txt(a.about,800,20),sample=txt(a.sample,3000,30),plan=txt(a.plan,1500,20)
  check(!a.support||/^\w{5,32}$/.test(a.support),'Проверь имя поддержки')
  saveForm({id:u,name,about,sample,plan,price:money(a.price,1),support:a.support||'',status:'pending',version:id(),created:now(),checks:[false,false,false]})
 }else if(['review','grant','revoke','rates','settle','suspend','resumeApproved'].includes(op)){
  check(admin,'Нужен вход администратора')
  if(op==='review'){
   const q=formFor(a.author)
   check(q&&q.status==='pending'&&q.version===a.version,'Заявка уже изменилась')
   check(Array.isArray(a.checks)&&a.checks.length===3&&a.checks.every(v=>typeof v==='boolean'))
   q.checks=a.checks;q.note=txt(a.note||'',1000,0)
   check(['pending','approved','returned'].includes(a.status))
   if(a.status==='approved'){
    check(a.checks.every(Boolean)&&!clubs.some(x=>x.owner===q.id),'Проверь все задания')
    const created={...club(q.name,q.id),v:3,visible:true,about:q.about,price:q.price,support:q.support}
    saveClub(created);clubs.push(created)
   }
   if(a.status==='returned')check(q.note,'Укажи, что исправить')
   q.status=a.status;q.version=id();saveForm(q)
  }
  if(op==='suspend'){
   const x=clubs.find(x=>x.owner===a.author);check(x)
   const q=formFor(x.owner);check(q&&['approved','suspended'].includes(q.status),'Автор ещё не допущен')
   check(typeof a.enabled==='boolean','Укажи состояние доступа')
   x.visible=a.enabled;saveClub(x);if(!x.visible)onAir.delete(x.id)
   q.status=x.visible?'approved':'suspended';saveForm(q)
  }
  if(op==='resumeApproved'){
   for(const x of clubs){
    const q=formFor(x.owner)
    if(!q||!['approved','suspended'].includes(q.status))continue
    if(!x.visible||q.status==='suspended'){
     x.visible=true;saveClub(x);q.status='approved';saveForm(q)
     run('INSERT INTO audit(uid,action,target,created) VALUES(?,?,?,?)',u,'resumeAuthor',x.id,now())
    }
   }
  }
  if(op==='grant'){
   check(c?.visible&&one('SELECT id FROM people WHERE id=?',a.uid)&&a.uid!==c.owner,'Проверь ID зарегистрированного участника')
   c.members[a.uid]=Math.max(now(),c.members[a.uid]||0)+30*day;saveClub(c)
  }
  if(op==='revoke'){check(c&&a.uid!==c.owner);delete c.members[a.uid];c.editors=(c.editors||[]).filter(x=>x!==a.uid);c.moderators=(c.moderators||[]).filter(x=>x!==a.uid);saveClub(c)}
  if(op==='rates')run('UPDATE config SET fee=?,percent=? WHERE id=1',money(a.fee),money(a.percent,0,100))
  if(op==='settle'){
   check(['paid','rejected'].includes(a.status))
   const ref=a.status==='paid'?txt(a.ref,64,64).toLowerCase():null
   check(!ref||/^[a-f0-9]{64}$/.test(ref),'Укажи TXID перевода из 64 шестнадцатеричных символов')
   check(run("UPDATE withdrawals SET status=?,ref=? WHERE id=? AND status='pending'",a.status,ref,a.id).changes,'Заявка уже обработана')
  }
  run('INSERT INTO audit(uid,action,target,created) VALUES(?,?,?,?)',u,op,JSON.stringify({author:a.author,id:a.id,status:a.status,uid:a.uid,club:a.club}),now())
 }else if(op==='withdraw'){
  const amount=money(a.amount,1000)
  check(mine&&amount<=balance(u),'Недостаточно доступных средств')
  const payout=id(),wallet=fx.wallet(a.wallet)
  if(all('PRAGMA table_info(withdrawals)').some(x=>x.name==='wallet'))run('INSERT INTO withdrawals(id,author,amount,status,created,ref,wallet) VALUES(?,?,?,?,?,NULL,?)',payout,u,amount,'pending',now(),wallet)
  else run('INSERT INTO withdrawals(id,author,amount,status,created,ref) VALUES(?,?,?,?,?,NULL)',payout,u,amount,'pending',now());run('INSERT INTO ct_payout_wallets VALUES(?,?)',payout,wallet)
 }else if(op==='price'){
  check(mine?.visible);mine.price=money(a.price,1);saveClub(mine)
 }else if(op==='start'||op==='stop'){
  check(c?.visible&&c.owner===u)
  if(op==='start'){
   check(!liveFor(c),'Сначала заверши текущий эфир')
   const external=url(a.url)
   check(external||[...onAir.values()].filter(v=>!v.url&&v.until>now()).length<3,'Все места для встроенных эфиров заняты')
   const eventId=a.eventId||'';check(!eventId||c.posts.some(p=>p.id===eventId&&p.type==='events'&&fx.published(p)),'Встреча не найдена')
   onAir.set(c.id,{title:txt(a.title||c.posts.find(p=>p.id===eventId)?.title),url:external,id:id(),seq:0,parts:[],viewers:new Map(),eventId,until:now()+(external?6*3600000:25000)})
  }else onAir.delete(c.id)
 }else if(op!=='load'){
  check(active(u,c))
  check(['post','read','toggle','publish','delete'].includes(op))
  for(const [k,v] of Object.entries(a))if(k!=='file'&&k!=='draft')check(typeof v==='string'&&v.length<=8000)
  if(a.file){
   check((c.owner===u||fx.isEditor(u,c))&&op==='post')
   const raw=a.file.url.split(',')[1]
   check(typeof raw==='string'&&/^[A-Za-z0-9+/=]+$/.test(raw)&&raw.length<=41943040,'Файл слишком большой')
   const type=/^(image\/(png|jpeg|webp|gif)|audio\/(mpeg|ogg|wav|mp4|webm)|video\/(mp4|webm))$/.test(a.file.type)?a.file.type:'application/octet-stream'
   const fid=id()
   run('INSERT INTO files(id,club,type,data) VALUES(?,?,?,?)',fid,c.id,type,Buffer.from(raw,'base64'))
   a.file={type,url:'/file/'+fid}
  }
  apply(clubs,user,a)
  run('INSERT INTO users(id,state) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state',u,JSON.stringify(user.state))
  saveClub(c)
  if(['post','delete'].includes(op))for(const {id:fid} of all('SELECT id FROM files WHERE club=?',c.id))if(!c.posts.some(x=>x.file?.url==='/file/'+fid))run('DELETE FROM files WHERE id=?',fid)
 }
 const directory=clubs.filter(x=>x.visible).map(x=>{
  const live=liveFor(x),sales=one('SELECT count(*) AS n FROM sales WHERE author=? AND paid=1',x.owner).n
  return {id:x.id,name:x.name,logo:x.logo||'',about:x.about,price:x.price,sales,sub:!!active(u,x),live:live?{title:live.title,external:!!live.url,viewers:[...live.viewers.values()].filter(t=>t>now()).length,eventId:live.eventId,stream:x.owner===u?live.id:undefined}:null}
 }).sort((x,y)=>y.sales-x.sales||x.name.localeCompare(y.name,'ru'))
 return {user:{...user,role,staffConfigured:!!process.env[role.toUpperCase()+'_HASH'],ads:!!one('SELECT ads FROM people WHERE id=?',u).ads},application:formFor(u),directory,
  ownerClub:mine?{id:mine.id,name:mine.name,visible:!!mine.visible}:null,adminContact:one('SELECT handle FROM people WHERE id=?',ADMIN_ID)?.handle||'',webMode:web,paymentReady:web&&pay.enable(),payOrders:web?pay.orders(u):[],authorUntil:pay.authorUntil(u),config:cfg(),testAccess:pay.trial(),available:balance(u),withdrawals:fx.payouts(all('SELECT * FROM withdrawals WHERE author=? ORDER BY created DESC',u)),
  finance:{...one('SELECT COALESCE(SUM(gross),0) AS gross,COALESCE(SUM(net),0) AS net FROM sales WHERE author=? AND paid=1',u),paid:one("SELECT COALESCE(SUM(amount),0) AS n FROM withdrawals WHERE author=? AND status='paid'",u).n,pending:one("SELECT COALESCE(SUM(amount),0) AS n FROM withdrawals WHERE author=? AND status='pending'",u).n},
  trialOrders:all('SELECT id,club,created,expires FROM ct_test_orders WHERE uid=? ORDER BY created DESC',u),positions:all('SELECT club,post,seconds FROM ct_lesson_position WHERE uid=?',u),
  clubs:clubs.filter(x=>active(u,x)).map(x=>x.owner===u?{...x,participants:Object.entries(x.members).filter(([id])=>id!==u).map(([id,until])=>({id,until,name:one('SELECT name FROM people WHERE id=?',id)?.name||'Участник',role:fx.isEditor(id,x)?'editor':fx.isMod(id,x)?'moderator':'member'}))}:{...x,editors:fx.isEditor(u,x)?[u]:[],moderators:fx.isMod(u,x)?[u]:[],members:{[u]:x.members[u]},posts:x.posts.filter(p=>fx.visible(p,u,x))})}
}
function update(u,action,ticket,web=false,verified=null){
 db.exec('BEGIN IMMEDIATE')
 try{const result=operate(u,action,ticket,web,verified);db.exec('COMMIT');return result}
 catch(err){db.exec('ROLLBACK');throw err}
}

const assets={'/':'text/html','/web':'text/html','/style.css':'text/css','/model.js':'text/javascript','/app.js':'text/javascript','/web-client.js':'text/javascript'}
const verifying=new Map()
async function readJson(req,max=43000000){const chunks=[];let size=0;for await(const buf of req){size+=buf.length;check(size<max,'Слишком большой запрос');chunks.push(buf)}return JSON.parse(Buffer.concat(chunks))}
function json(res,data,status=200,headers={}){res.writeHead(status,{'Content-Type':'application/json',...headers});res.end(JSON.stringify(data))}
createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 try{
  const path=req.url.split('?')[0]
  check(req.method==='GET'||req.method==='POST','Метод недоступен')
  if(Object.hasOwn(assets,path)){
   let body=readFileSync(path==='/'||path==='/web'?'platform.html':path.slice(1),'utf8')
   if(path==='/')body=body.replace('</head>','<meta name="server"><script src="https://telegram.org/js/telegram-web-app.js"></script></head>')
   if(path==='/web')body=body.replace('</head>','<script src="/web-client.js"></script></head>')
   res.writeHead(200,{'Content-Type':assets[path]+'; charset=utf-8'});return res.end(body)
  }
  if(path==='/web/config'&&req.method==='GET')return json(res,await webAuth.config())
  if(path==='/web/login'&&req.method==='POST'){
   check(req.headers['content-type']==='application/json')
   return json(res,{ok:true},200,{'Set-Cookie':webAuth.login(req,await readJson(req,16000))})
  }
  if(path==='/web/logout'&&req.method==='POST')return json(res,{ok:true},200,{'Set-Cookie':webAuth.logout(req)})
  if(path==='/health')return res.end('ok')
  if(path==='/version'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({version:'continental-2026-12-31-r2'}))}
  if(path.startsWith('/file/')){
   const u=sessions.get(req.headers.cookie?.match(/(?:^|; )sid=([\w-]+)/)?.[1])
   check(u&&u.until>Date.now())
   check(allClubs().some(c=>active(u.id,c)&&c.posts.some(p=>p.file?.url===path&&fx.visible(p,u.id,c))))
   const file=db.prepare('SELECT data,type FROM files WHERE id=?').get(path.slice(6))
   check(file)
   if(file.type==='application/octet-stream')res.setHeader('Content-Disposition','attachment')
   res.writeHead(200,{'Content-Type':file.type,'Content-Length':file.data.length})
   return res.end(file.data)
  }
  check(path==='/api'&&req.method==='POST'&&req.headers['content-type']==='application/json')
  const {init,action,ticket}=await readJson(req)
  const web=!init
  let u,session
  if(web){webAuth.assertOrigin(req);const identity=webAuth.identity(req);u=identity.user;session=identity.session}
  else {u=auth(init);session=init}
  let verified=null
  if(action?.op==='trcVerify'){
   const prepared=pay.prepared(u.id,action,web)
   if(!prepared.done){
    const last=verifying.get(u.id)||0
    check(now()-last>=3000,'Подожди несколько секунд перед проверкой')
    verifying.set(u.id,now())
    if(verifying.size>10000)for(const [id,t] of verifying)if(now()-t>60000)verifying.delete(id)
    verified={id:prepared.order.id,txid:prepared.txid,receipt:await solidReceipt(prepared.txid)}
   }
  }
  const data=update(u,action,ticket,web,verified)
  const sid=mac(secret,'file:'+session).toString('hex')
  sessions.set(sid,{id:u.id,until:Date.now()+3600000})
  res.writeHead(200,{'Content-Type':'application/json','Set-Cookie':'sid='+sid+'; Path=/file/; Secure; HttpOnly; SameSite=None; Max-Age=3600'})
  res.end(JSON.stringify(data))
 }catch(err){
  res.writeHead(400,{'Content-Type':'application/json'})
  res.end(JSON.stringify({error:/^[А-Яа-яЁё]/.test(err.message)?err.message:'Запрос отклонён'}))
 }
}).listen(Number(PORT),'0.0.0.0')

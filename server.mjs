import {createServer} from 'node:http'
import {createHmac,timingSafeEqual} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {apply,check} from './model.js'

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
 const data=new URLSearchParams(init), hash=data.get('hash')||''
 data.delete('hash');data.sort()
 const message=[...data].map(([k,v])=>k+'='+v).join('\n')
 check(/^[a-f0-9]{64}$/.test(hash)&&timingSafeEqual(mac(secret,message),Buffer.from(hash,'hex')),'Открой приложение через Telegram')
 const age=Date.now()/1000-Number(data.get('auth_date'))
 check(age>=-60&&age<3600,'Открой приложение заново в Telegram')
 const u=JSON.parse(data.get('user')),id=String(u.id)
 check(/^\d+$/.test(id))
 return {id,name:String(u.first_name),admin:id===ADMIN_ID}
}
const getClubs=()=>db.prepare('SELECT data FROM clubs ORDER BY rowid DESC').all().map(x=>JSON.parse(x.data))
const member=(u,c)=>u.admin||c.members[u.id]>Date.now()
const editor=(u,c)=>u.admin||u.id===c.owner
const sessions=new Map()
setInterval(()=>{for(const [k,v] of sessions)if(v.exp<Date.now())sessions.delete(k)},60000).unref()
function update(user,a){
 user.state=JSON.parse(db.prepare('SELECT state FROM users WHERE id=?').get(user.id)?.state||'{}')
 const clubs=getClubs()
 if(a){
  for(const [k,v] of Object.entries(a))if(k!=='file'&&k!=='draft')check(typeof v==='string'&&v.length<=8000,'Проверь поля формы')
  db.exec('BEGIN IMMEDIATE')
  try{
   if(a.file){
    const c=clubs.find(x=>x.id===a.club)
    check(a.op==='post'&&c&&editor(user,c)&&member(user,c))
    const raw=a.file.url.split(',')[1]
    check(typeof raw==='string'&&raw.length<=41943040,'Файл слишком большой')
    const type=/^(image\/(png|jpeg|webp|gif)|audio\/(mpeg|ogg|wav|mp4|webm)|video\/(mp4|webm))$/.test(a.file.type)?a.file.type:'application/octet-stream'
    const id=crypto.randomUUID()
    db.prepare('INSERT INTO files VALUES(?,?,?,?)').run(id,c.id,type,Buffer.from(raw,'base64'))
    a.file={type,url:'/file/'+id}
   }
   apply(clubs,user,a)
   db.prepare('INSERT OR REPLACE INTO users VALUES(?,?)').run(user.id,JSON.stringify(user.state))
   const changed=a.op==='create'?clubs[0]:clubs.find(x=>x.id===a.club)
   if(changed){
    db.prepare('INSERT INTO clubs VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data').run(changed.id,JSON.stringify(changed))
    if(['post','delete'].includes(a.op)){
     for(let {id} of db.prepare('SELECT id FROM files WHERE club=?').all(changed.id))
      if(!changed.posts.some(x=>x.file?.url==='/file/'+id))db.prepare('DELETE FROM files WHERE id=?').run(id)
    }
   }
   db.exec('COMMIT')
  }catch(err){db.exec('ROLLBACK');throw err}
 }
 return {user,clubs:clubs.filter(x=>member(user,x)).map(x=>editor(user,x)?x:{...x,members:{[user.id]:x.members[user.id]},posts:x.posts.filter(p=>!p.draft)})}
}
const assets={'/':'text/html','/style.css':'text/css','/model.js':'text/javascript','/app.js':'text/javascript'}
createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 try{
  const path=req.url.split('?')[0]
  if(Object.hasOwn(assets,path)){
   let body=readFileSync(path==='/'?'index.html':path.slice(1),'utf8')
   if(path==='/')body=body.replace('</head>','<meta name="server"><script src="https://telegram.org/js/telegram-web-app.js"></script></head>')
   res.writeHead(200,{'Content-Type':assets[path]+'; charset=utf-8'});return res.end(body)
  }
  if(path==='/health')return res.end('ok')
  if(path.startsWith('/file/')){
   const u=sessions.get(req.headers.cookie?.match(/(?:^|; )sid=([\w-]+)/)?.[1])
   check(u&&u.exp>Date.now())
   check(getClubs().some(c=>member(u,c)&&c.posts.some(p=>p.file?.url===path&&(!p.draft||editor(u,c)))))
   const file=db.prepare('SELECT data,type FROM files WHERE id=?').get(path.slice(6))
   check(file)
   if(file.type==='application/octet-stream')res.setHeader('Content-Disposition','attachment')
   res.writeHead(200,{'Content-Type':file.type,'Content-Length':file.data.length})
   return res.end(file.data)
  }
  check(path==='/api'&&req.method==='POST'&&req.headers['content-type']==='application/json')
  const chunks=[];let size=0
  for await(const buf of req){size+=buf.length;check(size<43e6,'Слишком большой запрос');chunks.push(buf)}
  const {init,action}=JSON.parse(Buffer.concat(chunks))
  const u=auth(init),data=update(u,action)
  const sid=mac(secret,init).toString('hex')
  sessions.set(sid,{id:u.id,admin:u.admin,exp:Date.now()+3600000})
  res.writeHead(200,{'Content-Type':'application/json','Set-Cookie':'sid='+sid+'; Path=/file/; Secure; HttpOnly; SameSite=None; Max-Age=3600'})
  res.end(JSON.stringify(data))
 }catch(err){
  res.writeHead(400,{'Content-Type':'application/json'})
  res.end(JSON.stringify({error:/^[А-Яа-яЁё]/.test(err.message)?err.message:'Запрос отклонён'}))
 }
}).listen(Number(PORT),'0.0.0.0')

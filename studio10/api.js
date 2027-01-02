// CONTINENTAL STUDIO 10
import {existsSync as exists10,readFileSync as read10} from 'node:fs'
import {createServer as gateway10} from 'node:http'
import {randomBytes as rand10} from 'node:crypto'
db.exec(`
CREATE TABLE IF NOT EXISTS ct_skin10(id INTEGER PRIMARY KEY,rev INTEGER,body TEXT);
INSERT OR IGNORE INTO ct_skin10 VALUES(1,0,'{}');
CREATE TABLE IF NOT EXISTS ct_cover10(club TEXT PRIMARY KEY,image TEXT,preview TEXT);
CREATE TABLE IF NOT EXISTS ct_read10(club TEXT,pid TEXT,uid TEXT,PRIMARY KEY(club,pid,uid));
CREATE TABLE IF NOT EXISTS ct_thread10(seq INTEGER PRIMARY KEY,club TEXT,pid TEXT,uid TEXT,body TEXT,at INTEGER);
CREATE INDEX IF NOT EXISTS ct_thread10_post ON ct_thread10(club,pid,seq);
CREATE TABLE IF NOT EXISTS ct_poll10(club TEXT,pid TEXT,title TEXT,answers TEXT,PRIMARY KEY(club,pid));
CREATE TABLE IF NOT EXISTS ct_ballot10(club TEXT,pid TEXT,uid TEXT,choice INTEGER,PRIMARY KEY(club,pid,uid));
CREATE TABLE IF NOT EXISTS ct_overlay10(club TEXT PRIMARY KEY,chat TEXT UNIQUE,alerts TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS ct_notice10(seq INTEGER PRIMARY KEY,club TEXT,body TEXT,at INTEGER);
CREATE TABLE IF NOT EXISTS ct_room10(seq INTEGER PRIMARY KEY,club TEXT,stream TEXT,uid TEXT,name TEXT,body TEXT,at INTEGER);
CREATE INDEX IF NOT EXISTS ct_room10_stream ON ct_room10(stream,seq);`)
function skin10(){const r=one('SELECT * FROM ct_skin10');return {rev:r.rev,...JSON.parse(r.body)}}
const token10=()=>rand10(24).toString('hex')
function photo10(v){check(typeof v==='string'&&v.length<=450000&&(!v||/^data:image\/(jpeg|png|webp);base64,[\w+/]+=*$/.test(v)),'Проверь формат и размер изображения');return v}
function extras10(data){
 if(data.registration||data.user)data.skin10=skin10()
 if(!data.user)return
 for(const c of [...data.clubs||[],...data.directory||[]]){
  const rec=one('SELECT image,preview FROM ct_cover10 WHERE club=?',c.id)
  if(rec?.image!=null)c.cover=rec.image
  if(c.live||c.owner===data.user.id)c.preview10=rec?.preview||''
  if(c.live&&onAir.get(c.id)?.obs)c.live.obs=true
 }
}
function transaction10(u,a,fn){
 const poll=a?.op==='post'?a.poll10:null
 if(poll){a={...a};delete a.poll10}
 const result=fn(a)
 if(poll){
  const c=allClubs().find(x=>x.id===a.club),p=a.id?c?.posts.find(x=>x.id===a.id):c?.posts[0]
  check(p&&(c.owner===u.id||c.editors?.includes(u.id)),'Нет доступа к голосованию')
  check(Array.isArray(poll.options)&&poll.options.length>=2&&poll.options.length<=20,'Укажи от 2 до 20 вариантов')
  const answers=poll.options.map(x=>str9(x,150))
  check(new Set(answers).size===answers.length,'Укажи разные ответы')
  check(!one('SELECT 1 FROM ct_ballot10 WHERE club=? AND pid=?',c.id,p.id),'По этому опросу уже голосовали')
  run('INSERT OR REPLACE INTO ct_poll10 VALUES(?,?,?,?)',c.id,p.id,str9(poll.title,180),JSON.stringify(answers))
 }
 if(a?.op==='orbitSpend')run('INSERT INTO ct_notice10(club,body,at) VALUES(?,?,?)',a.club,a.kind==='tip'?'Донат · '+(a.cents/100).toFixed(2)+' USDT':'Новая подписка',now())
 return result
}
function room10(l){return all('SELECT seq,name,body FROM ct_room10 WHERE stream=? ORDER BY seq DESC LIMIT 60',l.id).reverse()}
function canWatch10(u,c){
 return active(u,c)||one('SELECT expires FROM previews WHERE uid=? AND author=?',u,c.owner)?.expires>now()
}
function ten10(u,a,access){
 u=String(u)
 const admin=access==='admin',op=a.op
 const person=one('SELECT name FROM people WHERE id=?',u)
 check(person&&!blocked5('account',u),'Нужна регистрация')
 if(op==='tenSkin'){
  check(admin&&founder9(u),'Только создатель')
  const b={logo:photo10(a.logo),wall:photo10(a.wall),name:str9(a.name,24),ink:color9(a.ink),surface:color9(a.surface),width:int9(a.width,360,1080),gap:int9(a.gap,4,26),shade:int9(a.shade,0,95),rules:[]}
  check(Array.isArray(a.rules)&&a.rules.length<=140,'Слишком много правил')
  for(const r of a.rules)b.rules.push({page:choice9(r.page,['clubs','profile','streams','club','info','market','trade','analysis','learning','events','author','academy','studio','staff','rules','steps','schedule','support','clubchat','channelsettings','edit']),id:str9(r.id,100),label:str9(r.label,46,0),to:choice9(r.to,['','clubs','streams','profile','academy','author','help','discover','wallet','guide','mine','all','info','trade','market','learning','analysis','clubchat','events','support']),bg:r.bg?color9(r.bg):'',fg:r.fg?color9(r.fg):'',size:int9(r.size,0,90),font:int9(r.font,0,24),radius:int9(r.radius,0,40),position:int9(r.position,-100,100),hidden:r.hidden===true,add:r.add===true})
  const config=cfg9()
  config.ui={...config.ui,bg:color9(a.background),accent:color9(a.accent),button:color9(a.button)}
  check(run('UPDATE ct_config9 SET ui=?,rev=rev+1 WHERE id=1 AND rev=?',JSON.stringify(config.ui),a.configRev).changes===1,'Обновите страницу перед сохранением')
  check(run('UPDATE ct_skin10 SET rev=rev+1,body=? WHERE id=1 AND rev=?',JSON.stringify(b),a.rev).changes===1,'Открой настройки заново')
  run('INSERT INTO ct_staff_log5(actor,uid,action,reason,at) VALUES(?,?,?,?,?)',u,u,'Оформление','Версия '+(a.rev+1),now())
  return skin10()
 }
 const c=allClubs().find(x=>x.id===a.club)
 check(c&&c.visible&&!blocked5('club',c.id)&&!blocked5('account',c.owner),'Клуб недоступен')
 const own=String(c.owner)===u
 if(['tenBanner','tenPreview','tenOverlay','tenOBS'].includes(op)){
  check(own,'Только автор клуба')
  if(op==='tenOBS')return prepare10(c,a)
  if(op==='tenOverlay'){
   if(a.reset===true)run('DELETE FROM ct_overlay10 WHERE club=?',c.id)
   run('INSERT OR IGNORE INTO ct_overlay10 VALUES(?,?,?)',c.id,token10(),token10())
   return {...one('SELECT chat,alerts FROM ct_overlay10 WHERE club=?',c.id),rtmp:ready10()}
  }
  const k=op==='tenBanner'?'image':'preview'
  run('INSERT INTO ct_cover10(club,'+k+') VALUES(?,?) ON CONFLICT(club) DO UPDATE SET '+k+'=excluded.'+k,c.id,photo10(a.image))
  if(k==='image'){c.cover=a.image;saveClub(c)}
  return {ok:true}
 }
 if(op==='tenRoom'||op==='tenSay'||op==='tenHide'){
  const l=onAir.get(c.id)
  check(l&&l.until>now()&&canWatch10(u,c),'Эфир недоступен')
  if(op==='tenSay'){
   const text=str9(a.body,600)
   check(!/(https?:|www\.|t\.me\/)/i.test(text),'Ссылки запрещены')
   check(!one('SELECT 1 FROM ct_room10 WHERE stream=? AND uid=? AND at>?',l.id,u,now()-1300),'Слишком часто')
   check(!one('SELECT 1 FROM club_chat_mutes WHERE club=? AND uid=? AND until>?',c.id,u,now()),'Чат ограничен')
   run('INSERT INTO ct_room10(club,stream,uid,name,body,at) VALUES(?,?,?,?,?,?)',c.id,l.id,u,person.name,text,now())
  }
  if(op==='tenHide'){check(own||admin);run('DELETE FROM ct_room10 WHERE stream=? AND seq=?',l.id,a.seq)}
  if(!l.viewers)l.viewers=new Map()
  if(!own)l.viewers.set(u,now()+13000)
  return {messages:room10(l),owner:own||admin,viewers:[...l.viewers.values()].filter(v=>v>now()).length}
 }
 check(active(u,c),'Нужна подписка')
 const p=c.posts.find(p=>p.id===a.pid&&!p.draft&&(!p.publishAt||p.publishAt<=now()))
 check(p&&!blocked5('post/'+c.id,p.id),'Публикация недоступна')
 const ids=[c.id,p.id]
 if(op==='tenRead')run('INSERT OR IGNORE INTO ct_read10 VALUES(?,?,?)',...ids,u)
 else if(op==='tenComment'){
  check(!one('SELECT 1 FROM club_chat_mutes WHERE club=? AND uid=? AND until>?',c.id,u,now()),'Комментарии ограничены')
  check(!one('SELECT 1 FROM ct_thread10 WHERE uid=? AND at>?',u,now()-1200),'Слишком часто')
  run('INSERT INTO ct_thread10(club,pid,uid,body,at) VALUES(?,?,?,?,?)',...ids,u,str9(a.body,1000),now())
 }else if(op==='tenDelete')run('DELETE FROM ct_thread10 WHERE club=? AND pid=? AND seq=? AND (uid=? OR ?=1)',...ids,a.seq,u,+(own||admin))
 const r=one('SELECT * FROM ct_poll10 WHERE club=? AND pid=?',...ids)
 let poll
 if(r){
  const options=JSON.parse(r.answers)
  if(op==='tenVote'){
   check(!one('SELECT 1 FROM ct_ballot10 WHERE club=? AND pid=? AND uid=?',...ids,u),'Голос уже учтён')
   run('INSERT INTO ct_ballot10 VALUES(?,?,?,?)',...ids,u,int9(a.choice,0,options.length-1))
  }
  const counts=options.map(()=>0)
  for(const x of all('SELECT choice,count(*) n FROM ct_ballot10 WHERE club=? AND pid=? GROUP BY choice',...ids))counts[x.choice]=x.n
  poll={title:r.title,options,counts,choice:one('SELECT choice FROM ct_ballot10 WHERE club=? AND pid=? AND uid=?',...ids,u)?.choice}
 }
 return {poll,views:one('SELECT count(*) n FROM ct_read10 WHERE club=? AND pid=?',...ids).n,count:one('SELECT count(*) n FROM ct_thread10 WHERE club=? AND pid=?',...ids).n,comments:a.comments?all('SELECT t.seq,p.name,t.body,t.uid FROM ct_thread10 t JOIN people p ON p.id=t.uid WHERE t.club=? AND t.pid=? AND t.seq<? ORDER BY t.seq DESC LIMIT 30',...ids,a.before||Number.MAX_SAFE_INTEGER).map(x=>({seq:x.seq,body:x.body,name:x.name,remove:own||admin||x.uid===u})):[]}
}

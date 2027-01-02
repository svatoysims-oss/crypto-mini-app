// CONTINENTAL CONTROL 9
import {createCipheriv as seal9,createDecipheriv as open9,randomBytes as bytes9} from 'node:crypto'
import {readFileSync as read9} from 'node:fs'
const master9=read9('/opt/continental/control9.key')
if(master9.length!==32)throw Error('Неверный ключ хранилища')
function protected9(code,raw){
 const nonce=bytes9(12),cipher=seal9('aes-256-gcm',master9,nonce)
 cipher.setAAD(Buffer.from(code))
 return Buffer.concat([nonce,cipher.update(raw,'utf8'),cipher.final(),cipher.getAuthTag()]).toString('base64')
}
function providerKey9(code){
 const row=one('SELECT sealed FROM ct_provider9 WHERE code=?',code)
 if(!row)return process.env['CT_PAY_'+code+'_KEY']||''
 const v=Buffer.from(row.sealed,'base64'),dec=open9('aes-256-gcm',master9,v.subarray(0,12))
 dec.setAAD(Buffer.from(code))
 dec.setAuthTag(v.subarray(-16))
 return Buffer.concat([dec.update(v.subarray(12,-16)),dec.final()]).toString()
}
db.exec(`
CREATE TABLE IF NOT EXISTS ct_provider9(code TEXT PRIMARY KEY,sealed TEXT);
CREATE TABLE IF NOT EXISTS ct_quiz9(id TEXT PRIMARY KEY,uid TEXT,week INTEGER,day INTEGER,n INTEGER,topic TEXT,body TEXT,at INTEGER,closed INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS ct_quiz9_uid ON ct_quiz9(uid,closed);
CREATE TABLE IF NOT EXISTS ct_config9(id INTEGER PRIMARY KEY,rev INTEGER,ui TEXT,methods TEXT);
INSERT OR IGNORE INTO ct_config9 VALUES(1,0,'{}','[]');
CREATE TABLE IF NOT EXISTS ct_creator9(uid TEXT PRIMARY KEY,at INTEGER);
CREATE TABLE IF NOT EXISTS ct_day9(week INTEGER,day INTEGER,rev INTEGER,items TEXT,PRIMARY KEY(week,day));
CREATE TABLE IF NOT EXISTS ct_lesson9(id TEXT PRIMARY KEY,week INTEGER,day INTEGER,body TEXT,actor TEXT,created INTEGER);
CREATE TABLE IF NOT EXISTS ct_work9(uid TEXT,lesson TEXT,watched INTEGER DEFAULT 0,passed INTEGER DEFAULT 0,answer TEXT,status TEXT,points INTEGER DEFAULT 0,feedback TEXT,changed INTEGER,PRIMARY KEY(uid,lesson));
CREATE INDEX IF NOT EXISTS ct_work9_status ON ct_work9(status,changed);
CREATE TABLE IF NOT EXISTS ct_watch9(uid TEXT,lesson TEXT,pos REAL,at INTEGER,PRIMARY KEY(uid,lesson));
`)
const founder9=u=>String(u)===String(ADMIN_ID)&&!!one('SELECT 1 FROM ct_creator9 WHERE uid=?',String(u))
function identify9(user,access){
 if(access==='admin'&&String(user.id)===String(ADMIN_ID)&&String(user.username||user.handle||'').replace(/^@/,'').toLowerCase()==='kimer7')
  run('INSERT OR IGNORE INTO ct_creator9 VALUES(?,?)',String(user.id),now())
}
function cfg9(privateView=false){
 const r=one('SELECT * FROM ct_config9 WHERE id=1')
 return {rev:r.rev,ui:JSON.parse(r.ui),...(privateView?{methods:JSON.parse(r.methods).map(m=>({...m,present:!!providerKey9(m.code),stored:!!one('SELECT 1 FROM ct_provider9 WHERE code=?',m.code)}))}:{})}
}
function int9(v,min,max){check(Number.isSafeInteger(v)&&v>=min&&v<=max,'Число от '+min+' до '+max);return v}
function str9(v,max,min=1){check(typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max,'Проверь длину текста ('+min+'–'+max+')');return v.trim()}
function choice9(v,list){check(list.includes(v),'Недопустимый вариант');return v}
function color9(v){check(/^#[0-9a-f]{6}$/i.test(v),'Проверь цвет');return v}
function ui9(x){
 const routes=['clubs','discover','streams','profile','author','academy','help','subscriptions','settings','notes','wallet','social','create','history','chat']
 check(Array.isArray(x.buttons)&&x.buttons.length<=60,'Слишком много кнопок')
 const buttons=x.buttons.map(b=>({zone:choice9(b.zone,['home','profile','quick','nav']),title:str9(b.title,36),to:choice9(b.to,routes),color:b.color?color9(b.color):'',size:int9(b.size,0,80)}))
 const tabs=buttons.filter(b=>b.zone==='nav')
 check(tabs.length>=2&&tabs.length<=5&&['clubs','profile'].every(t=>tabs.some(b=>b.to===t))&&new Set(tabs.map(b=>b.to)).size===tabs.length&&tabs.every(b=>['clubs','discover','profile','streams','academy','author'].includes(b.to)),'Внизу нужны «Мои клубы» и «Профиль», всего от 2 до 5 разных вкладок')
 return {accent:color9(x.accent),bg:color9(x.bg),button:color9(x.button),radius:int9(x.radius,0,30),height:int9(x.height,44,80),font:int9(x.font,12,20),avatar:int9(x.avatar,64,150),align:choice9(x.align,['left','center','right']),columns:int9(x.columns,1,3),motion:choice9(x.motion,['none','fade','slide']),order:choice9(x.order,['top','bottom']),buttons}
}
function lesson9(t){
 const video=str9(t.video,1000)
 const url=new URL(video)
 check(url.protocol==='https:'&&!url.username&&!url.password,'Нужна прямая HTTPS-ссылка на видео')
 check(Array.isArray(t.quiz)&&t.quiz.length>0&&t.quiz.length<=30,'Нужно от 1 до 30 вопросов')
 const quiz=t.quiz.map(q=>{
  check(Array.isArray(q.options)&&q.options.length>=2&&q.options.length<=12,'Нужно от 2 до 12 вариантов')
  const options=q.options.map(x=>str9(x,250))
  check(new Set(options).size===options.length,'Ответы должны отличаться')
  return {text:str9(q.text,600),options,right:int9(q.right,0,options.length-1)}
 })
 return {title:str9(t.title,100),video,seconds:int9(t.seconds,1,21600),body:str9(t.body,10000),task:str9(t.task,2000,0),testPts:int9(t.testPts,0,1000),taskPts:t.task.trim()?int9(t.taskPts,0,1000):0,quiz}
}
function day9(w,d){
 const r=one('SELECT * FROM ct_day9 WHERE week=? AND day=?',w,d)
 return {rev:r?.rev||0,items:r?JSON.parse(r.items).map(id=>({id,...JSON.parse(one('SELECT body FROM ct_lesson9 WHERE id=?',id).body)})):[]}
}
function student9(u){
 const s=orbitSchool(u),days={}
 if(s.active)for(let i=1;i<=s.lessons.length;i++){
  const v=day9(s.week,i)
  if(v.items.length)days[i]=v.items.map(({id,title,video,body,quiz,task,testPts,taskPts})=>{
   const r=one('SELECT * FROM ct_work9 WHERE uid=? AND lesson=?',u,id)||{}
   return {id,title,video,body,testPts,taskPts,watched:!!r.watched,passed:!!r.passed,status:r.status,answer:r.answer,feedback:r.feedback,points:r.points||0,task:r.passed?task:'',quiz:r.watched&&!r.passed?quiz.map(({text,options})=>({text,options})):[]}
  })
 }
 return {days,total:one('SELECT COALESCE(sum(points),0) n FROM ct_work9 WHERE uid=?',u).n}
}
function control9(u,a,access){
 u=String(u)
 const admin=access==='admin',editor=admin||access==='moderator'
 const log=(label,target=u)=>run('INSERT INTO ct_staff_log5(actor,uid,action,reason,at) VALUES(?,?,?,?,?)',u,target,label,'CONTINENTAL',now())
 check(one('SELECT 1 FROM people WHERE id=?',u)&&!blocked5('account',u),'Требуется регистрация')
 if(a.op==='nineAssignments')return {rows:all('SELECT id,week,day,n,topic,body FROM ct_quiz9 WHERE uid=? AND closed=0 ORDER BY at DESC',u)}
 if(a.op==='nineWrite'){
  const r=one('SELECT * FROM ct_quiz9 WHERE uid=? AND id=? AND closed=0',u,a.id)
  check(r&&!r.body&&Array.isArray(a.options)&&a.options.length===r.n,'Задание закрыто или изменено')
  const options=a.options.map(x=>str9(x,250))
  check(new Set(options).size===options.length,'Ответы должны отличаться')
  run('UPDATE ct_quiz9 SET body=? WHERE id=?',JSON.stringify({text:str9(a.text,600),options,right:int9(a.right,0,r.n-1)}),a.id)
  return {ok:true}
 }
 if(['nineAssign','nineInbox','nineClose'].includes(a.op)){
  check(editor,'Только редактор Academy')
  if(a.op==='nineInbox')return {rows:all('SELECT * FROM ct_quiz9 WHERE closed=0 ORDER BY at DESC')}
  if(a.op==='nineClose'){
   check(run('UPDATE ct_quiz9 SET closed=1 WHERE id=? AND closed=0',a.id).changes===1,'Задание уже закрыто')
   log('Закрыт запрос на вопрос '+a.id);return {ok:true}
  }
  const uid=String(a.uid).trim(),id=crypto.randomUUID()
  check(allClubs().some(x=>String(x.owner)===uid)&&!blocked5('account',uid),'Не найден автор клуба с таким Telegram ID')
  run('INSERT INTO ct_quiz9(id,uid,week,day,n,topic,at) VALUES(?,?,?,?,?,?,?)',id,uid,int9(a.week,1,orbitWeeks()),int9(a.day,1,7),int9(a.n,2,12),str9(a.topic,240),now())
  run('INSERT INTO ct_staff_notes5(uid,actor,body,at) VALUES(?,?,?,?)',uid,u,'В кабинете автора ждёт задание Academy · '+a.topic,now())
  log('Назначен вопрос '+id,uid);return {ok:true}
 }
 if(a.op==='nineKey'){
  check(admin&&founder9(u),'Только создатель')
  const conf=cfg9(true)
  check(a.rev===conf.rev&&conf.methods.some(x=>x.code===a.code),'Сначала сохраните способ оплаты')
  if(a.remove===true)run('DELETE FROM ct_provider9 WHERE code=?',a.code)
  else{
   const input=str9(a.secret,8192,8)
   run('INSERT OR REPLACE INTO ct_provider9 VALUES(?,?)',a.code,protected9(a.code,input))
   check(providerKey9(a.code)===input,'Не удалось сохранить ключ')
  }
  run('UPDATE ct_config9 SET rev=rev+1 WHERE id=1')
  log((a.remove===true?'Удалён ключ · ':'Обновлён ключ · ')+a.code)
  return cfg9(true)
 }
 if(a.op==='nineConfig'||a.op==='nineSave'){
  check(admin&&founder9(u),'Только создатель')
  if(a.op==='nineConfig')return cfg9(true)
  check(Array.isArray(a.methods)&&a.methods.length<=24,'Проверь способы оплаты')
  const methods=a.methods.map(m=>{
   check(/^[A-Z][A-Z0-9_]{1,22}$/.test(m.code),'Код провайдера латиницей')
   return {code:m.code,name:str9(m.name,42),type:choice9(m.type,['card','bank','crypto','wallet','other'])}
  })
  check(new Set(methods.map(m=>m.code)).size===methods.length,'Коды должны отличаться')
  check(run('UPDATE ct_config9 SET rev=rev+1,ui=?,methods=? WHERE id=1 AND rev=?',JSON.stringify(ui9(a.ui)),JSON.stringify(methods),a.rev).changes===1,'Изменения устарели. Открой настройки заново')
  for(const {code} of all('SELECT code FROM ct_provider9'))if(!methods.some(m=>m.code===code))throw Error('Сначала удалите сохранённый ключ '+code)
  log('Настройки приложения · версия '+(a.rev+1));return cfg9(true)
 }
 if(['nineDay','ninePublish','ninePending','nineReview'].includes(a.op)){
  check(editor,'Только редактор Academy')
  if(a.op==='ninePending')return {rows:all("SELECT w.uid,w.lesson,w.answer,w.changed,p.name,l.body FROM ct_work9 w JOIN ct_lesson9 l ON w.lesson=l.id JOIN people p ON p.id=w.uid WHERE w.status='pending' ORDER BY w.changed LIMIT 50").map(({body,...r})=>({...r,title:JSON.parse(body).title,task:JSON.parse(body).task,points:JSON.parse(body).taskPts}))}
  if(a.op==='nineReview'){
   const uid=String(a.uid),t=one('SELECT body FROM ct_lesson9 WHERE id=?',a.id)
   check(uid!==u&&t&&typeof a.ok==='boolean','Нельзя оценить свою работу')
   const pts=a.ok?JSON.parse(t.body).taskPts:0,feedback=str9(a.feedback,800,a.ok?0:2)
   check(run("UPDATE ct_work9 SET status=?,points=points+?,feedback=?,changed=? WHERE uid=? AND lesson=? AND status='pending' AND changed=?",a.ok?'done':'redo',pts,feedback,now(),uid,a.id,a.changed).changes===1,'Работа уже проверена')
   log('Academy · '+a.id+' · +'+pts,uid)
   run('INSERT INTO ct_staff_notes5(uid,actor,body,at) VALUES(?,?,?,?)',uid,u,(a.ok?'Задание принято · +'+pts:'Задание на доработке')+' '+feedback,now())
   return {ok:true}
  }
  const w=int9(a.week,1,orbitWeeks()),d=int9(a.day,1,7),old=day9(w,d)
  if(a.op==='nineDay')return {...old,weeks:orbitWeeks()}
  check(a.rev===old.rev&&Array.isArray(a.items)&&a.items.length<=20,'До 20 уроков в день. Проверь версию')
  const ids=a.items.map(item=>{
   const t=lesson9(item),prev=old.items.find(x=>x.id===item.id)
   if(prev&&JSON.stringify(lesson9(prev))===JSON.stringify(t))return prev.id
   const id=crypto.randomUUID()
   run('INSERT INTO ct_lesson9 VALUES(?,?,?,?,?,?)',id,w,d,JSON.stringify(t),u,now())
   return id
  })
  check(new Set(ids).size===ids.length,'Повтор урока')
  run('INSERT OR REPLACE INTO ct_day9 VALUES(?,?,?,?)',w,d,old.rev+1,JSON.stringify(ids))
  log('Academy · неделя '+w+' · день '+d+' · уроков '+ids.length)
  return day9(w,d)
 }
 const row=one('SELECT * FROM ct_lesson9 WHERE id=?',a.id),s=orbitSchool(u)
 check(row&&s.active&&row.week===s.week&&row.day<=s.lessons.length&&day9(row.week,row.day).items.some(x=>x.id===a.id),'Доступ к уроку закрыт или урок обновлён')
 const t=JSON.parse(row.body)
 run('INSERT OR IGNORE INTO ct_work9(uid,lesson) VALUES(?,?)',u,a.id)
 const r=one('SELECT * FROM ct_work9 WHERE uid=? AND lesson=?',u,a.id)
 if(a.op==='nineWatch'){
  if(r.watched)return {done:true}
  const v=one('SELECT * FROM ct_watch9 WHERE uid=? AND lesson=?',u,a.id),at=now()
  const pos=Number(a.pos)
  check(Number.isFinite(pos)&&pos>=0&&pos<=t.seconds+2,'Проверь длительность видео')
  const last=v?.pos||0
  check(pos<=last+(v?Math.min(15,(at-v.at)/1000*1.15):0),'Вернись к последнему просмотренному моменту')
  run('INSERT OR REPLACE INTO ct_watch9 VALUES(?,?,?,?)',u,a.id,Math.max(pos,last),at)
  const done=a.ended===true&&pos>=t.seconds-0.6
  if(done)run('UPDATE ct_work9 SET watched=1 WHERE uid=? AND lesson=?',u,a.id)
  return {done,pos:Math.max(last,pos)}
 }
 check(r.watched,'Сначала досмотри видео')
 if(a.op==='nineQuiz'){
  check(!r.passed&&Array.isArray(a.answers)&&a.answers.length===t.quiz.length,'Проверь все ответы')
  const correct=t.quiz.filter((q,i)=>q.right===a.answers[i]).length
  if(correct!==t.quiz.length)return {correct,passed:false}
  run('UPDATE ct_work9 SET passed=1,points=?,status=? WHERE uid=? AND lesson=?',t.testPts,t.task?'ready':'done',u,a.id)
  return {passed:true}
 }
 check(a.op==='nineTask'&&r.passed&&t.task&&['ready','redo'].includes(r.status),'Задание недоступно')
 run("UPDATE ct_work9 SET answer=?,status='pending',changed=? WHERE uid=? AND lesson=?",str9(a.answer,4000,2),now(),u,a.id)
 return {ok:true}
}

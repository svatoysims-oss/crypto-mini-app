// Authenticated support inbox. Every query is scoped to the ticket owner or an unlocked staff session.
export function installSupport(db,{all,one,run,check,txt,now}){
 db.exec(`
 CREATE TABLE IF NOT EXISTS ct_support_threads(id TEXT PRIMARY KEY,uid TEXT NOT NULL,club TEXT NOT NULL,subject TEXT NOT NULL,status TEXT NOT NULL,created INTEGER NOT NULL,updated INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS ct_support_owner ON ct_support_threads(uid,updated);
 CREATE TABLE IF NOT EXISTS ct_support_messages(id INTEGER PRIMARY KEY,thread TEXT NOT NULL,uid TEXT NOT NULL,staff INTEGER NOT NULL,body TEXT NOT NULL,created INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS ct_support_thread ON ct_support_messages(thread,id);
 `)
 const list=(u,staff)=>staff?all("SELECT t.*,p.name,p.handle FROM ct_support_threads t JOIN people p ON p.id=t.uid ORDER BY (t.status='open') DESC,t.updated DESC LIMIT 100"):all("SELECT id,club,subject,status,created,updated FROM ct_support_threads WHERE uid=? ORDER BY updated DESC LIMIT 100",u)
 const read=(id,u,staff)=>{
  const t=one('SELECT * FROM ct_support_threads WHERE id=?',id)
  check(t&&(staff||t.uid===u),'Обращение недоступно')
  return {thread:{id:t.id,club:t.club,subject:t.subject,status:t.status,created:t.created,updated:t.updated},messages:all('SELECT id,staff,body,created FROM ct_support_messages WHERE thread=? ORDER BY id DESC LIMIT 100',t.id).reverse()}
 }
 function operation(user,a,{support,op,clubs}){
  const u=user.id
  if(op==='supportList')return {threads:list(u,false)}
  if(op==='supportInbox'){check(support,'Нужен вход сотрудника');return {threads:list(u,true)}}
  if(op==='supportOpen'){
   const club=a.club||''
   check(!club||clubs.some(c=>c.id===club&&(c.visible||c.owner===u)),'Клуб недоступен')
   const last=one('SELECT created FROM ct_support_threads WHERE uid=? ORDER BY created DESC LIMIT 1',u)
   check(!last||now()-last.created>=5000,'Подожди несколько секунд')
   check(one("SELECT count(*) AS n FROM ct_support_threads WHERE uid=? AND status='open'",u).n<10,'Закрой ненужные обращения')
   const id=crypto.randomUUID(),t=now()
   run('INSERT INTO ct_support_threads(id,uid,club,subject,status,created,updated) VALUES(?,?,?,?,?,?,?)',id,u,club,txt(a.subject,100,3),'open',t,t)
   run('INSERT INTO ct_support_messages(thread,uid,staff,body,created) VALUES(?,?,?,?,?)',id,u,0,txt(a.body,3000,3),t)
   return read(id,u,false)
  }
  if(!['supportRead','supportReply','supportClose','supportReopen'].includes(op))return null
  const thread=txt(a.thread,128,1),data=read(thread,u,support)
  if(op==='supportRead')return data
  if(op==='supportReply'){
   check(data.thread.status==='open','Обращение закрыто')
   const last=one('SELECT created FROM ct_support_messages WHERE thread=? AND uid=? ORDER BY id DESC LIMIT 1',thread,u)
   check(!last||now()-last.created>=1000,'Подожди секунду')
   run('INSERT INTO ct_support_messages(thread,uid,staff,body,created) VALUES(?,?,?,?,?)',thread,u,+support,txt(a.body,3000,1),now())
   run('UPDATE ct_support_threads SET updated=? WHERE id=?',now(),thread)
  }else{
   run('UPDATE ct_support_threads SET status=?,updated=? WHERE id=?',op==='supportClose'?'closed':'open',now(),thread)
  }
  return read(thread,u,support)
 }
 return {operation,list}
}

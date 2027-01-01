// CONTINENTAL WALLET 3
db.exec(`CREATE TABLE IF NOT EXISTS ct_drafts3(
 id TEXT PRIMARY KEY,uid TEXT NOT NULL,name TEXT NOT NULL,payload TEXT NOT NULL,version INTEGER NOT NULL,updated INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS drafts3_owner ON ct_drafts3(uid,updated)`)
function drafts3(u){
 return all('SELECT id,name,version,updated FROM ct_drafts3 WHERE uid=? ORDER BY updated DESC',String(u))
}
function draft3(u,a,field,photo){
 const old=a.draft?one('SELECT * FROM ct_drafts3 WHERE id=? AND uid=?',field('draft',1,64),u):null
 if(a.draft)check(old,'Черновик не найден')
 if(a.op==='orbitDraftRead'){
  check(old);return {version:old.version,payload:JSON.parse(old.payload)}
 }
 if(old)check(old.version===a.version,'Черновик изменился. Открой его заново')
 if(a.op==='orbitDraftDrop'){
  check(old);run('DELETE FROM ct_drafts3 WHERE id=? AND uid=?',old.id,u);return {removed:true}
 }
 const payload={name:field('name',2,48),category:field('category',2,60),about:field('about',20,800),sample:field('sample',30,3000),plan:field('plan',20,1500),cover:photo('cover'),logo:photo('logo'),price:a.price,support:a.support||''}
 check(Number.isSafeInteger(a.price)&&a.price>0&&a.price<=10000000,'Проверь стоимость')
 check(typeof payload.support==='string'&&(!payload.support||/^[a-zA-Z0-9_]{5,32}$/.test(payload.support)),'Проверь Telegram поддержки')
 const id=old?.id||crypto.randomUUID(),version=(old?.version||0)+1
 if(old)run('UPDATE ct_drafts3 SET name=?,payload=?,version=?,updated=? WHERE id=? AND uid=?',payload.name,JSON.stringify(payload),version,now(),id,u)
 else run('INSERT INTO ct_drafts3 VALUES(?,?,?,?,?,?)',id,u,payload.name,JSON.stringify(payload),version,now())
 return {id,version}
}

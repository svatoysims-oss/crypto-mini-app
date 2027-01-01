// CONTINENTAL ORBIT 1
db.exec(`CREATE TABLE IF NOT EXISTS ct_orbit(
 id TEXT PRIMARY KEY, owner TEXT NOT NULL, name TEXT NOT NULL, payload TEXT NOT NULL,
 wallet TEXT NOT NULL, txid TEXT NOT NULL UNIQUE, proof TEXT NOT NULL, created INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending', target TEXT, reviewed INTEGER, reviewer TEXT, reason TEXT);
 CREATE INDEX IF NOT EXISTS orbit_owner ON ct_orbit(owner,created);
 CREATE TABLE IF NOT EXISTS ct_orbit_state(club TEXT PRIMARY KEY, state TEXT NOT NULL, expiry INTEGER, changed INTEGER, actor TEXT);
 CREATE TABLE IF NOT EXISTS ct_orbit_log(seq INTEGER PRIMARY KEY,club TEXT,actor TEXT,event TEXT,at INTEGER);`)
const orbitOld=['ct_manual_payments','ct_pay_orders'].filter(t=>all('PRAGMA table_info('+t+')').some(x=>x.name==='txid'))
for(const t of orbitOld)for(const verb of ['INSERT','UPDATE'])db.exec(`CREATE TRIGGER IF NOT EXISTS orbit_${t}_${verb} BEFORE ${verb} ON ${t}
 WHEN NEW.txid IS NOT NULL AND EXISTS(SELECT 1 FROM ct_orbit WHERE txid=lower(trim(NEW.txid)) AND status!='rejected')
 BEGIN SELECT RAISE(ABORT,'TXID уже подан на проверку'); END;`)
function orbitView(rows){
 const states=new Map(all('SELECT * FROM ct_orbit_state').map(r=>[r.club,r]))
 return rows.filter(x=>states.get(x.id)?.state!=='deleted').map(x=>{
  const s=states.get(x.id)
  if(s&&(s.state!=='open'||s.expiry&&s.expiry<=now()))x.visible=false
  return x
 })
}
function orbitSummary(u){
 const owned=allClubs().filter(x=>String(x.owner)===String(u)).map(x=>{
  const s=one('SELECT * FROM ct_orbit_state WHERE club=?',x.id)
  return {id:x.id,name:x.name,expiry:s?.expiry,state:blocked5('club',x.id)?'blocked':s?.expiry&&s.expiry<=now()?'expired':s?.state==='paused'?'paused':x.visible?'open':'blocked'}
 })
 return {school:orbitSchool(String(u)),owned,requests:all('SELECT id,name,status,created,target,reason,reviewed FROM ct_orbit WHERE owner=? ORDER BY created DESC',String(u))}
}
function orbitSet(x,state,expiry,actor){
 run('INSERT OR REPLACE INTO ct_orbit_state VALUES(?,?,?,?,?)',x.id,state,expiry||null,now(),actor)
 run('INSERT INTO ct_orbit_log(club,actor,event,at) VALUES(?,?,?,?)',x.id,actor,state,now())
 if(state!=='open')onAir.delete(x.id)
}
function orbitAction(u,a,admin,web){
 if(['orbitInfo','orbitSubmit'].includes(a.op))check(web,'Приём USDT доступен только в самостоятельной веб-версии')

 check(one('SELECT id FROM people WHERE id=?',u)&&!blocked5('account',u),'Нужна регистрация')
 const wallet=pay.settings()?.wallet||'TTbQjX9wJKtrbn3h8Q8dV2AEwQjyDxQB7F'
 const raw=k=>JSON.parse(one('SELECT data FROM clubs WHERE id=?',k)?.data||'null')
 const state=k=>one('SELECT * FROM ct_orbit_state WHERE club=?',k)
 const field=(k,min,max)=>{const v=typeof a[k]==='string'?a[k].trim():'';check(v.length>=min&&v.length<=max,'Проверь поле '+k);return v}
 const photo=k=>{const v=field(k,32,700000);check(/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/]+=*$/.test(v),'Нужен JPEG');return v}
 if(a.op==='orbitStart'){
  run("INSERT OR IGNORE INTO ct_orbit_school VALUES(?,?,1,'{}')",u,now())
  return orbitSchool(u)
 }
 if(a.op==='orbitAnswer'){
  const r=orbitSchool(u)
  check(r.active&&a.week===r.week&&Number.isInteger(a.day)&&r.lessons[a.day],'Урок ещё не открыт или неделя закончилась')
  r.answers[r.week+'-'+a.day]=field('answer',3,4000)
  run('UPDATE ct_orbit_school SET answers=? WHERE uid=?',JSON.stringify(r.answers),u)
  return orbitSchool(u)
 }
 if(a.op==='orbitInfo'){check(/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(wallet),'Проверь адрес получения в настройках');return {wallet}}
 if(a.op==='orbitSubmit'){
  check(a.wallet===wallet,'Реквизиты изменились')
  const tx=field('txid',64,64).toLowerCase()
  check(/^[a-f0-9]{64}$/.test(tx),'Проверь TXID')
  check(!one('SELECT 1 FROM ct_orbit WHERE txid=?',tx)&&!orbitOld.some(t=>one('SELECT 1 FROM '+t+' WHERE lower(trim(txid))=?',tx)),'TXID уже использован')
  let payload={},name,target=null
  if(a.target==='academy'){
   const r=orbitSchool(u)
   check(!r.active&&r.next&&!one("SELECT 1 FROM ct_orbit WHERE owner=? AND status='pending' AND target='academy'",u),'Проверь период обучения и заявки')
   target='academy';name='Academy · неделя '+(r.week+1);payload={week:r.week+1}
  }else if(a.target){
   target=field('target',1,100)
   const x=raw(target)
   check(x?.owner===u&&state(target)?.expiry&&state(target).state!=='deleted'&&!blocked5('club',target))
   check(!one("SELECT 1 FROM ct_orbit WHERE target=? AND status='pending'",target),'Продление уже на проверке')
   name=x.name
  }else{
   name=field('name',2,48)
   check(Number.isSafeInteger(a.price)&&a.price>0&&a.price<=10000000,'Проверь стоимость')
   check(!a.support||/^[a-zA-Z0-9_]{5,32}$/.test(a.support),'Проверь Telegram поддержки')
   payload={name,category:field('category',2,60),price:a.price,support:a.support||'',about:field('about',20,800),sample:field('sample',30,3000),plan:field('plan',20,1500),cover:photo('cover'),logo:photo('logo')}
  }
  const key=crypto.randomUUID()
  run('INSERT INTO ct_orbit(id,owner,name,payload,wallet,txid,proof,created,target) VALUES(?,?,?,?,?,?,?,?,?)',key,u,name,JSON.stringify(payload),wallet,tx,photo('proof'),now(),target)
  orbitMail(key+'-new',process.env.ADMIN_ID,'Новая заявка · '+name+' · ID '+u+'\nОткройте «Заявки · Клубы и Academy» в панели.')
  return {sent:key}
 }
 if(a.op==='orbitChange'){
  const k=field('club',1,100),x=raw(k),s=state(k)
  check(x?.v===3&&(x.owner===u||admin)&&s?.state!=='deleted')
  const mode=field('mode',1,10)
  check(admin||!blocked5('club',k),'Клуб ограничен администрацией')
  if(mode==='deleted'){
   check(a.confirm===x.name,'Название не совпадает')
   check(!Object.entries(x.members||{}).some(([key,t])=>key!==x.owner&&t>now()),'Есть действующие подписки. Сначала дождись их окончания.')
   check(!one("SELECT 1 FROM ct_orbit WHERE target=? AND status='pending'",k),'Есть заявка на продление')
   check(!one("SELECT 1 FROM ct_pay_orders WHERE club=? AND status='pending' AND expires>?",k,now()),'Есть незавершённый платёж')
   if(all('PRAGMA table_info(ct_manual_payments)').some(r=>r.name==='club'))check(!one("SELECT 1 FROM ct_manual_payments WHERE club=? AND status='pending'",k),'Есть платёж на проверке')
  }else if(mode==='open'){
   check(s?.state==='paused'&&x.visible&&(!s.expiry||s.expiry>now())&&!blocked5('club',k)&&!blocked5('account',x.owner),'Проверь срок и ограничения клуба')
   check(s.actor===x.owner||admin,'Пауза установлена администратором')
  }else check(mode==='paused'&&x.visible&&(!s||s.state==='open'))
  orbitSet(x,mode,s?.expiry,u)
  return {changed:k}
 }
 check(admin,'Только для администратора')
 if(a.op==='orbitPublishWeek'){
  check(a.week===orbitWeeks()+1&&Array.isArray(a.days)&&a.days.length===7,'Обнови очередь и проверь номер недели')
  const days=a.days.map(row=>{
   check(Array.isArray(row)&&row.length===3&&row.every((v,i)=>typeof v==='string'&&v.trim().length>=[2,30,10][i]&&v.length<=[120,8000,1500][i]),'Проверь заголовок, урок и задание каждого дня')
   return row.map(v=>v.trim())
  })
  run('INSERT INTO ct_orbit_weeks VALUES(?,?,?,?)',a.week,JSON.stringify(days),u,now())
  return {week:a.week}
 }
 if(a.op==='orbitQueue')return {weeks:orbitWeeks(),items:all('SELECT id,owner,name,target,created,status,reviewed,reason FROM ct_orbit ORDER BY created DESC'),catalog:allClubs().map(x=>({id:x.id,name:x.name,owner:x.owner}))}
 const q=one('SELECT * FROM ct_orbit WHERE id=?',field('id',1,80))
 check(q,'Заявка не найдена')
 if(a.op==='orbitDetail')return {...q,payload:JSON.parse(q.payload)}
 check(a.op==='orbitReview'&&q.status==='pending'&&q.owner!==u,'Проверь статус и владельца заявки')
 const ok=a.approve===true
 let target=q.target,reason=ok?'':field('reason',2,400)
 if(ok){
  check(a.checked===true&&a.txid===q.txid&&!blocked5('account',q.owner),'Проверь перевод и аккаунт')
  check(!orbitOld.some(t=>one('SELECT 1 FROM '+t+' WHERE lower(trim(txid))=?',q.txid)),'TXID уже использован')
  if(target==='academy'){
   const r=orbitSchool(q.owner)
   check(r.next&&!r.active&&JSON.parse(q.payload).week===r.week+1)
   run('UPDATE ct_orbit_school SET week=week+1,start=? WHERE uid=?',now(),q.owner)
  }else{
  const p=JSON.parse(q.payload),old=formFor(q.owner)
  check(!old||old.status==='approved','Сначала заверши проверку основной анкеты автора')
  const x=target?raw(target):{...club(p.name,q.owner),v:3,visible:true,about:p.about,price:p.price,category:p.category,support:p.support,logo:p.logo,cover:p.cover}
  check(x?.owner===q.owner&&!blocked5('club',x.id))
  const s=state(x.id)
  check(s?.state!=='deleted')
  if(!target){
   if(!old)saveForm({id:q.owner,name:p.name,about:p.about,sample:p.sample,plan:p.plan,support:p.support,price:p.price,status:'approved',version:crypto.randomUUID(),checks:[true,true,true],created:q.created})
   saveClub(x);target=x.id
  }
  const end=Math.max(now(),s?.expiry||0)+2592000000
  orbitSet(x,s?.state||'open',end,s?.state==='paused'?s.actor:u)
  run('INSERT INTO ct_author_periods(uid,until) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET until=max(until,excluded.until)',q.owner,end)
  }
 }
 run('UPDATE ct_orbit SET status=?,target=?,reviewed=?,reviewer=?,reason=? WHERE id=?',ok?'approved':'rejected',target,now(),u,reason,q.id)
 orbitMail(q.id+'-result',q.owner,q.name+' · '+(ok?(target==='academy'?'Доступ открыт на 7 дней':q.target?'Период продлён на 30 дней':'Клуб одобрен и опубликован'):'Заявка отклонена. '+reason))
 return {reviewed:q.id}
}
db.exec('CREATE TABLE IF NOT EXISTS ct_orbit_mail(id TEXT PRIMARY KEY, recipient TEXT, body TEXT, tries INTEGER DEFAULT 0, retry INTEGER DEFAULT 0)')
function orbitMail(key,recipient,body){
 if(recipient)run('INSERT OR IGNORE INTO ct_orbit_mail(id,recipient,body) VALUES(?,?,?)',key,String(recipient),body)
}
let orbitSending=false
async function orbitDeliver(){
 if(orbitSending||!process.env.BOT_TOKEN)return
 orbitSending=true
 try{
  const m=one('SELECT * FROM ct_orbit_mail WHERE retry<=? AND tries<10 ORDER BY rowid LIMIT 1',now())
  if(!m)return
  run('UPDATE ct_orbit_mail SET tries=tries+1,retry=? WHERE id=?',now()+Math.min(3600000,30000*2**m.tries),m.id)
  const response=await fetch('https://api.telegram.org/bot'+process.env.BOT_TOKEN+'/sendMessage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chat_id:m.recipient,text:m.body}),signal:AbortSignal.timeout(9000)})
  if(response.ok&&(await response.json()).ok)run('DELETE FROM ct_orbit_mail WHERE id=?',m.id)
 }catch{console.warn('CONTINENTAL: не доставлено уведомление')}finally{orbitSending=false}
}
if(process.env.ORBIT_TEST!=='1')setInterval(orbitDeliver,12000).unref()

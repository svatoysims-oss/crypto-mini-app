// Additional clubs: each application requires an independent verified 99 USDT payment.
import {randomUUID,randomInt} from 'node:crypto'
import {verifyTransfer,tronHex} from './payments.mjs'
const KIND='club_setup',FEE=9900
const CONFIRMED_WALLET='TTbQjX9wJKtrbn3h8Q8dV2AEwQjyDxQB7F'
export function installMultiClubs(db,{allClubs,formFor,saveClub,club,settings,blocked,now=Date.now}){
 db.exec(`CREATE TABLE IF NOT EXISTS ct_multi_apps (
 id TEXT PRIMARY KEY, owner TEXT NOT NULL, nonce TEXT NOT NULL, name TEXT NOT NULL,
 normalized TEXT NOT NULL, about TEXT NOT NULL, sample TEXT NOT NULL, plan TEXT NOT NULL,
 price INTEGER NOT NULL, support TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','returned','approved')),
 note TEXT NOT NULL DEFAULT '', version TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL,
 club_id TEXT UNIQUE, UNIQUE(owner,nonce));
 CREATE INDEX IF NOT EXISTS ct_multi_owner ON ct_multi_apps(owner,created);
 CREATE INDEX IF NOT EXISTS ct_multi_pending ON ct_multi_apps(status,created);`)
 const all=(s,...p)=>db.prepare(s).all(...p),one=(s,...p)=>db.prepare(s).get(...p),run=(s,...p)=>db.prepare(s).run(...p)
 const check=(ok,msg='Нет доступа')=>{if(!ok)throw Error(msg)}
 const norm=s=>String(s).normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase('ru')
 const own=u=>allClubs().filter(c=>String(c.owner)===String(u))
 const row=(id)=>one('SELECT * FROM ct_multi_apps WHERE id=?',String(id||''))
 const paid=q=>one("SELECT * FROM ct_pay_orders WHERE kind=? AND club=? AND uid=? AND status='paid' AND cents=?",KIND,q.id,q.owner,FEE)
 const payment=q=>{const o=paid(q);return {paid:!!o,order:o?.id||null,fee:FEE}}
 // Both old and new checkout orders share the existing unique wallet/units and TXID constraints.
 function createOrder(q,newOrder=false){
  const previous=paid(q)||one("SELECT * FROM ct_pay_orders WHERE kind=? AND club=? AND uid=? AND status='pending' ORDER BY created DESC LIMIT 1",KIND,q.id,q.owner)
  if(previous&&(previous.status==='paid'||previous.expires>now()||!newOrder))return previous
  const wallet=settings()?.wallet||CONFIRMED_WALLET;tronHex(wallet)
  check(one('SELECT count(*) n FROM ct_pay_orders WHERE uid=? AND created>?',q.owner,now()-86400000).n<20,'Слишком много заказов за сутки')
  let units;for(let i=0;i<100;i++){
   const x=FEE*10000+randomInt(1,10000)
   if(!one('SELECT id FROM ct_pay_orders WHERE wallet=? AND units=?',wallet,x)){units=x;break}
  }
  check(units,'Невозможно создать заказ. Обратись в поддержку.')
  const id=randomUUID(),t=now()
  run("INSERT INTO ct_pay_orders(id,uid,kind,club,author,cents,units,wallet,percent,created,expires,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,'pending')",id,q.owner,KIND,q.id,q.owner,FEE,units,wallet,0,t,t+3600000)
  return one('SELECT * FROM ct_pay_orders WHERE id=?',id)
 }
 function usedLegacy(txid){
  // The old manual application may retain a transaction hash in JSON instead of ct_pay_orders.
  if(one('SELECT ref FROM sales WHERE lower(ref)=?',txid))return true
  return !!one("SELECT 1 FROM forms f, json_tree(CASE WHEN json_valid(f.data) THEN f.data ELSE '{}' END) j WHERE j.type='text' AND lower(j.value)=? LIMIT 1",txid)
 }
 function status(u){
  u=String(u)
  const owned=own(u).map(c=>({id:c.id,name:c.name,visible:!!c.visible,blocked:!!blocked('club',c.id)}))
  return {owned,applications:all('SELECT id,owner,name,about,sample,plan,price,support,status,note,version,created,updated,club_id FROM ct_multi_apps WHERE owner=? ORDER BY created DESC',u).map(q=>({...q,payment:payment(q)})),
   additional:owned.length>0||!!formFor(u)}
 }
 function text(x,min,max){check(typeof x==='string'&&x.trim().length>=min&&x.trim().length<=max,'Проверь поля заявки');return x.trim()}
 function values(a){
  const name=text(a.name,2,48),about=text(a.about,20,800),sample=text(a.sample,30,3000),plan=text(a.plan,20,1500)
  const support=String(a.support||'').trim().replace(/^@/,'')
  check(!support||/^[A-Za-z0-9_]{5,32}$/.test(support),'Проверь Telegram поддержки')
  check(Number.isSafeInteger(a.price)&&a.price>=1&&a.price<=100000000,'Проверь цену подписки')
  return [name,norm(name),about,sample,plan,a.price,support]
 }
 function distinct(u,normalized,except=''){
  check(!own(u).some(c=>norm(c.name)===normalized),'У тебя уже есть клуб с таким названием')
  const primary=formFor(u)
  check(!primary||norm(primary.name)!==normalized,'У тебя уже есть основная заявка с таким названием')
  check(!one('SELECT id FROM ct_multi_apps WHERE owner=? AND normalized=? AND id<>?',u,normalized,except),'Заявка с таким названием уже есть')
 }
 function operation(u,a,admin,web=false,verified=null){
  const op=a.op;u=String(u)
  if(op==='trcVerify'){
   const o=one('SELECT * FROM ct_pay_orders WHERE id=? AND uid=? AND kind=?',String(a.order||''),u,KIND)
   if(!o)return null
   check(web&&!blocked('account',u),'Оплата доступна только на самостоятельном сайте')
   const txid=String(a.txid||'').toLowerCase()
   check(/^[a-f0-9]{64}$/.test(txid),'Проверь TXID')
   if(o.status==='paid'){check(o.txid===txid,'Заказ уже оплачен');return {order:o,ok:true}}
   const q=row(o.club);check(q&&q.owner===u,'Заявка не найдена')
   check(!paid(q),'Заявка уже оплачена. Повторный перевод не нужен.')
   check(o.cents===FEE&&verified?.id===o.id&&verified.txid===txid,'Проверка сети не завершена')
   check(!usedLegacy(txid)&&!one('SELECT id FROM ct_pay_orders WHERE txid=?',txid),'Этот перевод уже использован')
   verifyTransfer(verified.receipt,o,txid,now())
   check(run("UPDATE ct_pay_orders SET status='paid',txid=?,paid=?,access_until=? WHERE id=? AND status='pending'",txid,now(),null,o.id).changes,'Заказ уже обработан')
   run('INSERT INTO audit(uid,action,target,created) VALUES(?,?,?,?)',u,'multiClubPayment',JSON.stringify({application:q.id,order:o.id,txid}),now())
   return {order:one('SELECT * FROM ct_pay_orders WHERE id=?',o.id),ok:true}
  }
  // Prevent reuse of a verified setup payment via the legacy manual submission endpoint.
  const legacyTx=String(a.txid||a.ref||'').trim().toLowerCase()
  if(/^[a-f0-9]{64}$/.test(legacyTx)&&one('SELECT id FROM ct_pay_orders WHERE kind=? AND txid=?',KIND,legacyTx))throw Error('Этот перевод уже использован для создания клуба')
  if(!['multiSubmit','multiEdit','multiQueue','multiReview','multiList','multiPayCreate'].includes(op))return null
  check(!blocked('account',u),'Аккаунт закрыт')
  if(op==='multiPayCreate'){
   check(web,'Оплати на самостоятельном сайте CONTINENTAL')
   const q=row(a.id);check(q&&q.owner===u&&q.status!=='approved','Заявка недоступна')
   return {order:createOrder(q,a.newOrder===true)}
  }
  if(op==='multiList')return status(u)
  if(op==='multiQueue'){
   check(admin,'Нужен вход администратора')
   return {rows:all("SELECT * FROM ct_multi_apps WHERE status='pending' ORDER BY created LIMIT 100").map(q=>({...q,payment:payment(q)}))}
  }
  if(op==='multiSubmit'){
   check(status(u).additional,'Сначала подай основную заявку автора')
   check(typeof a.nonce==='string'&&/^[0-9a-f-]{36}$/.test(a.nonce),'Обнови форму')
   const prev=one('SELECT id FROM ct_multi_apps WHERE owner=? AND nonce=?',u,a.nonce)
   if(prev)return {ok:true,id:prev.id}
   const v=values(a);distinct(u,v[1])
   const id=randomUUID(),t=now()
   run("INSERT INTO ct_multi_apps(id,owner,nonce,name,normalized,about,sample,plan,price,support,status,version,created,updated) VALUES(?,?,?,?,?,?,?,?,?,?,'pending',?,?,?)",id,u,a.nonce,...v,randomUUID(),t,t)
   return {ok:true,id}
  }
  const q=row(a.id);check(q&&q.version===a.version,'Заявка изменилась. Обнови список.')
  if(op==='multiEdit'){
   check(q.owner===u&&['pending','returned'].includes(q.status),'Заявка недоступна')
   const v=values(a);distinct(u,v[1],q.id)
   run("UPDATE ct_multi_apps SET name=?,normalized=?,about=?,sample=?,plan=?,price=?,support=?,status='pending',note='',version=?,updated=? WHERE id=?",...v,randomUUID(),now(),q.id)
   return {ok:true,id:q.id}
  }
  check(admin,'Нужен вход администратора')
  check(q.status==='pending','Заявка уже обработана')
  check(['approved','returned'].includes(a.status),'Проверь решение')
  const note=text(a.note||'',a.status==='returned'?3:0,1000)
  let cid=null
  if(a.status==='approved'){
   check(Array.isArray(a.checks)&&a.checks.length===3&&a.checks.every(x=>x===true),'Проверь все задания')
   check(!blocked('account',q.owner),'Аккаунт автора закрыт')
   check(paid(q),'Сначала подтверди отдельную оплату 99 USDT за этот клуб')
   distinct(q.owner,q.normalized,q.id)
   const c={...club(q.name,q.owner),v:3,visible:true,about:q.about,price:q.price,support:q.support}
   check(c.id&&!allClubs().some(x=>x.id===c.id),'Ошибка идентификатора клуба')
   saveClub(c);cid=c.id
  }
  run('UPDATE ct_multi_apps SET status=?,note=?,version=?,updated=?,club_id=? WHERE id=?',a.status,note,randomUUID(),now(),cid,q.id)
  run('INSERT INTO audit(uid,action,target,created) VALUES(?,?,?,?)',u,'multiReview',JSON.stringify({application:q.id,club:cid,status:a.status}),now())
  return {ok:true,club:cid}
 }
 return {status,operation}
}

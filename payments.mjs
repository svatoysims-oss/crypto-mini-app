// USDT TRC20 checkout for the independent web portal (not Telegram Mini App).
// No private keys, wallet signing, transfer broadcasting, or card data.
import {createHash,randomInt} from 'node:crypto'
const TOKEN='TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t'
const TRANSFER='ddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const BASE58='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
export function tronHex(v){
 if(typeof v!=='string'||!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(v))throw Error('Проверь адрес TRC20')
 let n=0n;for(const c of v)n=n*58n+BigInt(BASE58.indexOf(c))
 const b=Buffer.from(n.toString(16).padStart(50,'0'),'hex')
 const hash=createHash('sha256').update(createHash('sha256').update(b.subarray(0,21)).digest()).digest()
 if(b.length!==25||b[0]!==65||!b.subarray(21).equals(hash.subarray(0,4)))throw Error('Проверь адрес TRC20')
 return b.subarray(1,21).toString('hex')
}
export function verifyTransfer(receipt,order,txid,now=Date.now()){
 const fail=message=>{throw Error(message)}
 if(!receipt?.id)fail('Перевод ещё не подтверждён сетью. Повтори позже.')
 if(receipt.id.toLowerCase()!==txid||receipt.result==='FAILED'||receipt.receipt?.result!=='SUCCESS')fail('Перевод не завершился успешно')
 const when=receipt.blockTimeStamp
 if(!Number.isSafeInteger(when)||when<order.created||when>order.expires||when>now+60000)fail('Перевод не относится к периоду этого заказа. Обратись в поддержку.')
 const target=tronHex(order.wallet),contract=tronHex(TOKEN)
 const logs=(Array.isArray(receipt.log)?receipt.log:[]).filter(l=>{
  const adr=String(l.address||'').toLowerCase().replace(/^41(?=[a-f0-9]{40}$)/,'')
  const topics=l.topics||[]
  return adr===contract&&String(topics[0]).toLowerCase()===TRANSFER&&topics.length===3&&/^0{24}[0-9a-f]{40}$/i.test(topics[2])&&topics[2].slice(24).toLowerCase()===target&&/^[0-9a-f]{64}$/i.test(l.data)
 })
 if(logs.length!==1||BigInt('0x'+logs[0].data)!==BigInt(order.units))fail('Не совпадает токен, адрес или точная сумма. Обратись в поддержку.')
 return true
}
export async function solidReceipt(txid){
 const headers={'content-type':'application/json'}
 if(process.env.TRON_PRO_API_KEY)headers['TRON-PRO-API-KEY']=process.env.TRON_PRO_API_KEY
 let r
 try{
  r=await fetch('https://api.trongrid.io/walletsolidity/gettransactioninfobyid',{method:'POST',headers,body:JSON.stringify({value:txid}),signal:AbortSignal.timeout(10000)})
  if(!r.ok)throw Error()
  return await r.json()
 }catch{throw Error('Сервис проверки сети временно недоступен. Деньги повторно не отправляй.')}
}
export function installPayments(db,{all,one,run,check,txt,money,now,saveClub,roleFor}){
 db.exec(`
 CREATE TABLE IF NOT EXISTS ct_pay_settings(id INTEGER PRIMARY KEY,wallet TEXT NOT NULL,enabled INTEGER NOT NULL,trial INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS ct_pay_orders(id TEXT PRIMARY KEY,uid TEXT NOT NULL,kind TEXT NOT NULL,club TEXT NOT NULL,author TEXT NOT NULL,cents INTEGER NOT NULL,units INTEGER NOT NULL,wallet TEXT NOT NULL,percent INTEGER NOT NULL,created INTEGER NOT NULL,expires INTEGER NOT NULL,status TEXT NOT NULL,txid TEXT UNIQUE,paid INTEGER,access_until INTEGER,UNIQUE(wallet,units));
 CREATE INDEX IF NOT EXISTS ct_pay_uid ON ct_pay_orders(uid,created);
 CREATE TABLE IF NOT EXISTS ct_author_periods(uid TEXT PRIMARY KEY,until INTEGER NOT NULL);
 `)
 run("INSERT OR IGNORE INTO ct_pay_settings(id,wallet,enabled,trial) VALUES(1,'',0,?)",Number(process.env.CONTINENTAL_TEST_ACCESS!=='off'))
 const settings=()=>one('SELECT wallet,enabled,trial FROM ct_pay_settings WHERE id=1')
 const orders=u=>all('SELECT * FROM ct_pay_orders WHERE uid=? ORDER BY created DESC LIMIT 100',u)
 const list=()=>all("SELECT o.*,p.name,p.handle FROM ct_pay_orders o LEFT JOIN people p ON p.id=o.uid ORDER BY o.created DESC LIMIT 200")
 const trial=()=>!!settings().trial
 const enable=()=>!!settings().enabled&&!!settings().wallet
 const authorUntil=u=>one('SELECT until FROM ct_author_periods WHERE uid=?',u)?.until||0
 const record=(u,op,target)=>run('INSERT INTO audit(uid,action,target,created) VALUES(?,?,?,?)',u,op,JSON.stringify(target),now())
 const prepared=(u,a,web)=>{
  check(web,'Оплата доступна только в самостоятельной веб-версии')
  check(one('SELECT id FROM people WHERE id=?',u),'Сначала зарегистрируйся')
  const order=one('SELECT * FROM ct_pay_orders WHERE id=? AND uid=?',txt(a.order,128,1),u)
  check(order,'Заказ не найден')
  const txid=String(a.txid||'').toLowerCase();check(/^[a-f0-9]{64}$/.test(txid),'Введи TXID из 64 шестнадцатеричных символов')
  if(order.status==='paid'){check(order.txid===txid,'Заказ уже оплачен');return {order,txid,done:true}}
  check(now()<=order.expires+7*86400000,'Срок автоматической проверки истёк. Обратись в поддержку.')
  check(!one('SELECT id FROM ct_pay_orders WHERE txid=?',txid)&&!one('SELECT ref FROM sales WHERE ref=?',txid),'Этот перевод уже использован')
  return {order,txid,done:false}
 }
 function operation(user,a,{web,admin,support,op,clubs,verified}){
  const u=user.id
  if(op==='paySettings'){
   check(admin,'Нужен вход администратора')
   const wallet=txt(a.wallet,64,1);tronHex(wallet)
   check(typeof a.enabled==='boolean'&&typeof a.trial==='boolean'&&!(a.enabled&&a.trial),'Выбери один режим оплаты')
   run('UPDATE ct_pay_settings SET wallet=?,enabled=?,trial=? WHERE id=1',wallet,+a.enabled,+a.trial)
   record(u,op,{wallet,enabled:a.enabled,trial:a.trial});return {ok:true}
  }
  if(op==='payOrders'){check(web,'История платежей в веб-версии');return {orders:orders(u)}}
  if(op==='payCreate'){
   check(web,'Оплата доступна только в самостоятельной веб-версии')
   check(enable(),'Приём платежей ещё не включён')
   const kind=a.kind;check(kind==='client'||kind==='author')
   const c=clubs.find(x=>x.id===a.club)
   check(c?.visible&&(kind==='author'?c.owner===u:c.owner!==u),'Клуб недоступен')
   const cfg=one('SELECT fee,percent FROM config WHERE id=1')
   const cents=money(kind==='author'?cfg.fee:c.price,1,100000000)
   const pending=one("SELECT * FROM ct_pay_orders WHERE uid=? AND kind=? AND club=? AND status='pending' AND expires>? ORDER BY created DESC LIMIT 1",u,kind,c.id,now())
   if(pending)return {order:pending}
   check(one("SELECT count(*) AS n FROM ct_pay_orders WHERE uid=? AND created>?",u,now()-86400000).n<20,'Слишком много заказов за сутки')
   const wallet=settings().wallet;tronHex(wallet)
   let units
   for(let i=0;i<80;i++){const n=cents*10000+randomInt(1,10000);if(!one('SELECT id FROM ct_pay_orders WHERE wallet=? AND units=?',wallet,n)){units=n;break}}
   check(units,'Невозможно создать уникальную сумму. Обратись в поддержку.')
   const id=crypto.randomUUID(),t=now()
   run('INSERT INTO ct_pay_orders(id,uid,kind,club,author,cents,units,wallet,percent,created,expires,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',id,u,kind,c.id,c.owner,cents,units,wallet,cfg.percent,t,t+3600000,'pending')
   return {order:one('SELECT * FROM ct_pay_orders WHERE id=?',id)}
  }
  if(op==='trcVerify'){
   const {order,txid,done}=prepared(u,a,web)
   if(done)return {order,ok:true}
   check(verified?.id===order.id&&verified.txid===txid,'Проверка сети не завершена')
   verifyTransfer(verified.receipt,order,txid,now())
   const c=clubs.find(x=>x.id===order.club)
   // Never mark a payment fulfilled until the original club can deliver access.
   check(c?.visible&&c.owner===order.author,'Клуб недоступен. Обратись в поддержку для решения по переводу.')
   let until
   if(order.kind==='client'){
    until=Math.max(now(),Number(c.members[u])||0)+30*86400000
    c.members[u]=until;saveClub(c)
    const net=Math.floor(order.cents*(100-order.percent)/100)
    run('INSERT INTO sales(ref,author,uid,gross,net,paid,created) VALUES(?,?,?,?,?,1,?)',txid,c.owner,u,order.cents,net,now())
   }else{
    until=Math.max(now(),authorUntil(u))+30*86400000
    run('INSERT INTO ct_author_periods(uid,until) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET until=excluded.until',u,until)
   }
   check(run("UPDATE ct_pay_orders SET status='paid',txid=?,paid=?,access_until=? WHERE id=? AND status='pending'",txid,now(),until,order.id).changes,'Заказ уже обработан')
   record(u,'trcPayment',{order:order.id,kind:order.kind,club:order.club,txid})
   return {order:one('SELECT * FROM ct_pay_orders WHERE id=?',order.id),ok:true}
  }
  return null
 }
 return {operation,prepared,settings,orders,list,trial,enable,authorUntil}
}

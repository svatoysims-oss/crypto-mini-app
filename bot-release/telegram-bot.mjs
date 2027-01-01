import {randomBytes} from 'node:crypto'
const DAY=86400000, BOT='ContinentalClubsBot', HOME='https://continental-app.duckdns.org/'
const link=code=>'https://t.me/'+BOT+'?start='+code
const code=()=>randomBytes(12).toString('hex')
export function installBot(db,{all,one,run,check,txt,now,allClubs,saveClub,help,blocked=()=>false,token,api:mock,autostart=true}){
 db.exec(`
 CREATE TABLE IF NOT EXISTS ct_bot_users(uid TEXT PRIMARY KEY, chat TEXT NOT NULL, updated INTEGER NOT NULL, disabled INTEGER DEFAULT 0, mode TEXT DEFAULT '');
 CREATE TABLE IF NOT EXISTS ct_bot_links(code TEXT PRIMARY KEY, owner TEXT NOT NULL, label TEXT NOT NULL, created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS ct_bot_refs(uid TEXT PRIMARY KEY, code TEXT NOT NULL, created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS ct_bot_cfg(id INTEGER PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 0);
 INSERT OR IGNORE INTO ct_bot_cfg VALUES(1,0);
 CREATE TABLE IF NOT EXISTS ct_star_prices(club TEXT PRIMARY KEY, stars INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS ct_star_orders(id TEXT PRIMARY KEY,uid TEXT NOT NULL,club TEXT NOT NULL,author TEXT NOT NULL,amount INTEGER NOT NULL,percent INTEGER NOT NULL,created INTEGER NOT NULL,status TEXT NOT NULL,charge TEXT UNIQUE,previous INTEGER,expires INTEGER,paid INTEGER,prequery TEXT);
 CREATE TABLE IF NOT EXISTS ct_bot_campaigns(id TEXT PRIMARY KEY,body TEXT NOT NULL,created INTEGER NOT NULL,actor TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS ct_bot_deliveries(campaign TEXT,uid TEXT,status TEXT NOT NULL,PRIMARY KEY(campaign,uid));
 CREATE TABLE IF NOT EXISTS ct_bot_support(uid TEXT PRIMARY KEY,thread TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS ct_bot_support_sent(mid INTEGER PRIMARY KEY,status TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS ct_bot_events(id INTEGER PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS ct_bot_payment_issues(charge TEXT PRIMARY KEY,uid TEXT,payload TEXT,amount INTEGER,created INTEGER);
 `)
 const status={state:'inactive',last:0}
 const api=mock|| (async(method,body={})=>{
  let r,d;try{r=await fetch('https://api.telegram.org/bot'+token+'/'+method,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(method==='getUpdates'?35000:7000)});d=await r.json()}catch{throw Error('Telegram unavailable')}
  if(!d.ok){const e=Error('Telegram API '+(d.error_code||r.status));e.code=d.error_code;e.wait=d.parameters?.retry_after;throw e}return d.result
 })
 const tx=f=>{db.exec('BEGIN IMMEDIATE');try{const r=f();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}
 const person=u=>one('SELECT id,ads FROM people WHERE id=?',u)
 const club=c=>allClubs().find(x=>x.id===c)
 const price=c=>one('SELECT stars FROM ct_star_prices WHERE club=?',c)?.stars||0
 const enabled=()=>!!one('SELECT enabled FROM ct_bot_cfg WHERE id=1').enabled
 const can=(u,c)=>!!(person(u)&&!blocked(u)&&c?.visible&&c.owner!==u&&price(c.id)>0)
 const send=(chat,text,keyboard)=>api('sendMessage',{chat_id:chat,text,...(keyboard?{reply_markup:{inline_keyboard:keyboard}}:{})})
 const menu=[[{text:'Открыть CONTINENTAL',web_app:{url:HOME}}],[{text:'Клубы и подписки ⭐',callback_data:'clubs'},{text:'Мои оплаты',callback_data:'orders'}],[{text:'Пригласить друга',callback_data:'invite'},{text:'Поддержка',callback_data:'support'}],[{text:'Разрешить новости',callback_data:'optin'},{text:'Отписаться',callback_data:'optout'}]]
 const ownLink=u=>{let row=one("SELECT code FROM ct_bot_links WHERE owner=? AND label='Личная ссылка'",u);if(!row){row={code:code()};run('INSERT INTO ct_bot_links VALUES(?,?,?,?)',row.code,u,'Личная ссылка',now())}return link(row.code)}
 function order(u,cid){
  const c=club(cid);check(enabled()&&can(u,c),'Подписка недоступна')
  const pending=one("SELECT * FROM ct_star_orders WHERE uid=? AND club=? AND status='pending' AND created>? ORDER BY created DESC LIMIT 1",u,cid,now()-900000)
  if(pending&&pending.amount===price(cid))return pending
  check(one('SELECT count(*) n FROM ct_star_orders WHERE uid=? AND created>?',u,now()-DAY).n<30,'Слишком много заказов')
  const id=code(),amount=price(cid),percent=one('SELECT percent FROM config WHERE id=1').percent
  run("INSERT INTO ct_star_orders(id,uid,club,author,amount,percent,created,status) VALUES(?,?,?,?,?,?,?,'pending')",id,u,cid,c.owner,amount,percent,now())
  return one('SELECT * FROM ct_star_orders WHERE id=?',id)
 }
 const fmt=o=>({id:o.id,club:o.club,stars:o.amount,status:o.status,expires:o.expires,paid:o.paid})
 function operation(user,a,{admin,op}){
  const u=user.id
  if(op==='botOverview')return {url:link('home'),invite:ownLink(u),ads:!!person(u).ads,connected:!!one('SELECT uid FROM ct_bot_users WHERE uid=? AND disabled=0',u),enabled:enabled(),prices:all('SELECT club,stars FROM ct_star_prices'),orders:all('SELECT * FROM ct_star_orders WHERE uid=? ORDER BY created DESC LIMIT 50',u).map(fmt),earned:one("SELECT COALESCE(SUM(amount),0) gross,COALESCE(SUM(amount-CAST(amount*percent/100 AS INTEGER)),0) net FROM ct_star_orders WHERE author=? AND status='paid'",u)}
  if(op==='botPrice'){const c=club(a.club);check(c?.owner===u&&c.visible,'Только владелец клуба');check(Number.isInteger(a.stars)&&a.stars>=1&&a.stars<=100000,'Цена 1–100000 Stars');run('INSERT OR REPLACE INTO ct_star_prices VALUES(?,?)',c.id,a.stars);return {ok:true}}
  if(!['botAdmin','botEnable','botCampaignLink','botBroadcast'].includes(op))return null
  check(admin,'Нужен вход администратора')
  const audience=()=>one('SELECT count(*) n FROM ct_bot_users b JOIN people p ON p.id=b.uid WHERE p.ads=1 AND b.disabled=0').n
  if(op==='botEnable'){check(typeof a.enabled==='boolean','Укажи режим');check(!a.enabled||status.state==='running','Бот не подключён');run('UPDATE ct_bot_cfg SET enabled=? WHERE id=1',+a.enabled);return {ok:true}}
  if(op==='botCampaignLink'){const k=code();run('INSERT INTO ct_bot_links VALUES(?,?,?,?)',k,u,txt(a.label,80,2),now());return {url:link(k)}}
  if(op==='botBroadcast'){
   const body=txt(a.body,3000,3);check(a.confirm==='SEND','Подтверди отправку');check(/^[a-f0-9-]{36}$/.test(a.id||''),'Код рассылки недействителен')
   if(one('SELECT id FROM ct_bot_campaigns WHERE id=?',a.id))return {ok:true}
   check(!one('SELECT id FROM ct_bot_campaigns WHERE created>?',now()-60000),'Подожди минуту')
   run('INSERT INTO ct_bot_campaigns VALUES(?,?,?,?)',a.id,body,now(),u)
   run("INSERT INTO ct_bot_deliveries SELECT ?,b.uid,'queued' FROM ct_bot_users b JOIN people p ON p.id=b.uid WHERE p.ads=1 AND b.disabled=0",a.id)
   return {ok:true}
  }
  return {state:status.state,last:status.last,enabled:enabled(),audience:audience(),links:all(`SELECT l.code,l.label, count(r.uid) clicks,count(p.id) registered,(SELECT count(*) FROM ct_star_orders s JOIN ct_bot_refs rr ON rr.uid=s.uid WHERE rr.code=l.code AND s.status='paid') starSales,(SELECT count(*) FROM sales s JOIN ct_bot_refs rr ON rr.uid=s.uid WHERE rr.code=l.code AND s.paid=1) webSales FROM ct_bot_links l LEFT JOIN ct_bot_refs r ON r.code=l.code LEFT JOIN people p ON p.id=r.uid GROUP BY l.code ORDER BY l.created DESC LIMIT 100`).map(x=>({...x,url:link(x.code)})),campaigns:all("SELECT c.id,c.body,c.created,d.status,count(*) n FROM ct_bot_campaigns c LEFT JOIN ct_bot_deliveries d ON d.campaign=c.id GROUP BY c.id,d.status ORDER BY c.created DESC LIMIT 100"),issues:all('SELECT * FROM ct_bot_payment_issues ORDER BY created DESC LIMIT 100'),orders:all('SELECT * FROM ct_star_orders ORDER BY created DESC LIMIT 100').map(o=>({...fmt(o),uid:o.uid,author:o.author,charge:o.charge})),prices:all('SELECT club,stars FROM ct_star_prices')}
 }
 function validate(p,u){const o=one('SELECT * FROM ct_star_orders WHERE id=?',p.invoice_payload);return o&&o.uid===u&&p.currency==='XTR'&&p.total_amount===o.amount?o:null}
 function pre(p){
  const u=String(p.from.id),o=validate(p,u)
  if(!o||!enabled()||!can(u,club(o.club))||price(o.club)!==o.amount||now()-o.created>900000)return false
  if(o.status==='reserved'&&o.prequery===p.id)return true
  return !!run("UPDATE ct_star_orders SET status='reserved',prequery=? WHERE id=? AND status='pending'",p.id,o.id).changes
 }
 function paid(p,u){
  const o=validate(p,u);if(!o||!p.telegram_payment_charge_id)throw Error('Payment mismatch')
  if(o.charge===p.telegram_payment_charge_id)return o
  if(o.charge||o.status!=='reserved')throw Error('Unexpected payment')
  const c=club(o.club)
  if(!c||!c.visible||c.owner!==o.author||blocked(u)){
   run("UPDATE ct_star_orders SET status='review',charge=?,paid=? WHERE id=?",p.telegram_payment_charge_id,now(),o.id);return one('SELECT * FROM ct_star_orders WHERE id=?',o.id)
  }
  const previous=Number(c.members[u])||0,expires=Math.max(now(),previous)+30*DAY
  c.members[u]=expires;saveClub(c)
  run("UPDATE ct_star_orders SET status='paid',charge=?,paid=?,previous=?,expires=? WHERE id=?",p.telegram_payment_charge_id,now(),previous,expires,o.id)
  return one('SELECT * FROM ct_star_orders WHERE id=?',o.id)
 }
 function refunded(p,u){
  const o=validate(p,u);if(!o||o.charge!==p.telegram_payment_charge_id||!['paid','review'].includes(o.status))return
  const c=club(o.club);let s='refunded'
  if(o.status==='paid'){
   if(c&&Number(c.members[u])===o.expires){c.members[u]=o.previous||0;saveClub(c)}
   else s='refund_review'
  }
  run('UPDATE ct_star_orders SET status=? WHERE id=?',s,o.id)
 }
 async function invoice(u,chat,cid){
  const o=tx(()=>order(u,cid)),c=club(cid)
  await api('sendInvoice',{chat_id:chat,title:c.name.slice(0,32),description:'Доступ к клубу на 30 дней. Без автопродления.',payload:o.id,provider_token:'',currency:'XTR',prices:[{label:'Подписка на 30 дней',amount:o.amount}],start_parameter:'home'})
 }
 async function handle(update){
  const p=update.pre_checkout_query
  if(p){const ok=tx(()=>pre(p));await api('answerPreCheckoutQuery',{pre_checkout_query_id:p.id,ok,...(!ok?{error_message:'Заказ истёк или недоступен. Создай новый.'}:{})});return}
  const cb=update.callback_query,m=update.message||cb?.message,from=cb?.from||m?.from
  if(!m||m.chat?.type!=='private'||!from||String(m.chat.id)!==String(from.id))return
  const u=String(from.id),chat=String(m.chat.id)
  run("INSERT INTO ct_bot_users(uid,chat,updated,disabled) VALUES(?,?,?,0) ON CONFLICT(uid) DO UPDATE SET chat=excluded.chat,updated=excluded.updated,disabled=0",u,chat,now())
  if(m.successful_payment){let r;try{r=tx(()=>paid(m.successful_payment,u))}catch{const p=m.successful_payment;run('INSERT OR IGNORE INTO ct_bot_payment_issues VALUES(?,?,?,?,?)',String(p.telegram_payment_charge_id||update.update_id),u,String(p.invoice_payload||''),Number(p.total_amount)||0,now());r={status:'review'}}await send(chat,r.status==='paid'?'Оплата подтверждена. Доступ открыт до '+new Date(r.expires).toLocaleDateString('ru-RU'):'Платёж получен, требуется проверка. Напиши /paysupport.',menu);return}
  if(m.refunded_payment){tx(()=>refunded(m.refunded_payment,u));return}
  if(cb)await api('answerCallbackQuery',{callback_query_id:cb.id})
  if(blocked(u)){await send(chat,'Аккаунт ограничен. Обратись в поддержку платформы.');return}
  const raw=String(cb?.data||m.text||'').trim(),[cmd,arg]=raw.split(/\s+/,2),action=cmd.replace(/^\//,'').split('@')[0]
  if(action==='start'){
   if(arg&&/^[a-f0-9]{24}$/.test(arg)&&!person(u)){const r=one('SELECT owner FROM ct_bot_links WHERE code=?',arg);if(r&&r.owner!==u)run('INSERT OR IGNORE INTO ct_bot_refs VALUES(?,?,?)',u,arg,now())}
   if(arg?.startsWith('buy_')&&person(u)){await invoice(u,chat,arg.slice(4));return}
   run("UPDATE ct_bot_users SET mode='' WHERE uid=?",u);await send(chat,'Добро пожаловать в CONTINENTAL! Открой приложение и зарегистрируйся. Рекламные новости — только по твоему согласию.',menu);return
  }
  if(!person(u)){await send(chat,'Сначала зарегистрируйся в приложении.',menu);return}
  if(['optin','subscribe','optout','unsubscribe'].includes(action)){const yes=['optin','subscribe'].includes(action);run('UPDATE people SET ads=?,changed=? WHERE id=?',+yes,now(),u);await send(chat,yes?'Ты согласился получать маркетинговые новости. Отписаться: /unsubscribe.':'Ты отписался от рекламных сообщений.',menu);return}
  if(action==='invite'){await send(chat,'Твоя ссылка приглашения: '+ownLink(u));return}
  if(action==='clubs'){const rows=allClubs().filter(c=>can(u,c)).slice(0,30);await send(chat,enabled()&&rows.length?'Выбери клуб. Подписка на 30 дней, без автопродления.':'Платные подписки пока не настроены.',enabled()&&rows.length?rows.map(c=>[{text:c.name+' · '+price(c.id)+' ⭐',callback_data:'buy:'+c.id}]):menu);return}
  if(action.startsWith('buy:')){await invoice(u,chat,action.slice(4));return}
  if(action==='orders'){const rows=all('SELECT * FROM ct_star_orders WHERE uid=? ORDER BY created DESC LIMIT 10',u);await send(chat,rows.map(o=>o.amount+' ⭐ · '+({paid:'оплачено',pending:'ожидает',reserved:'обрабатывается',refunded:'возврат',review:'проверка',refund_review:'проверка возврата'}[o.status]||o.status)+' · '+o.id).join('\n')||'Оплат пока нет.');return}
  if(['support','paysupport'].includes(action)){run("UPDATE ct_bot_users SET mode='support' WHERE uid=?",u);await send(chat,'Опиши вопрос одним сообщением. Не отправляй пароль, ключи и платёжные данные. /cancel — отменить.');return}
  if(action==='cancel'){run("UPDATE ct_bot_users SET mode='' WHERE uid=?",u);await send(chat,'Отменено.',menu);return}
  if(!cb&&m.text&&one('SELECT mode FROM ct_bot_users WHERE uid=?',u)?.mode==='support'){
   tx(()=>{if(one('SELECT id FROM ct_bot_events WHERE id=?',update.update_id))return
    const t=one("SELECT s.thread FROM ct_bot_support s JOIN ct_support_threads t ON t.id=s.thread WHERE s.uid=? AND t.status='open'",u)
    const res=help.operation({id:u},t?{thread:t.thread,body:raw}:{subject:'Telegram · поддержка',body:raw},{support:false,op:t?'supportReply':'supportOpen',clubs:allClubs()})
    run('INSERT OR REPLACE INTO ct_bot_support VALUES(?,?)',u,res.thread.id);run('INSERT INTO ct_bot_events VALUES(?)',update.update_id)
    run("UPDATE ct_bot_users SET mode='' WHERE uid=?",u)
   });await send(chat,'Сообщение передано команде поддержки. Ответ придёт сюда.',menu);return
  }
  await send(chat,'Выбери действие:',menu)
 }
 let stopped=false
 async function poll(){
  try{
   const me=await api('getMe');if(me.username?.toLowerCase()!==BOT.toLowerCase()){status.state='wrong_bot';return}
   if((await api('getWebhookInfo')).url){status.state='webhook_exists';return}
   await api('setMyCommands',{commands:[{command:'start',description:'Открыть CONTINENTAL'},{command:'clubs',description:'Клубы и подписки'},{command:'orders',description:'Мои оплаты'},{command:'invite',description:'Пригласить друга'},{command:'support',description:'Поддержка'},{command:'paysupport',description:'Помощь с оплатой'},{command:'subscribe',description:'Согласие на новости'},{command:'unsubscribe',description:'Отписаться'},{command:'cancel',description:'Отмена'}]})
   await api('setChatMenuButton',{menu_button:{type:'web_app',text:'CONTINENTAL',web_app:{url:HOME}}})
   let offset
   while(!stopped){
    const updates=await api('getUpdates',{...(offset?{offset}:{}),timeout:20,allowed_updates:['message','callback_query','pre_checkout_query']})
    status.state='running';status.last=now()
    // Checkout first to meet Telegram's ten-second response deadline.
    const ordered=[...updates].sort((a,b)=>Number(!!b.pre_checkout_query)-Number(!!a.pre_checkout_query))
    for(const x of ordered){
     try{await handle(x)}catch(e){
      if(x.message?.successful_payment||x.pre_checkout_query||x.message?.refunded_payment)throw e
      const chat=x.message?.chat?.id||x.callback_query?.message?.chat?.id
      if(chat)await send(chat,/^[А-Яа-яЁё]/.test(e.message)?e.message:'Операция не завершена. Попробуй ещё раз или напиши /support.').catch(()=>{})
     }
    }
    if(updates.length)offset=Math.max(...updates.map(x=>x.update_id))+1
   }
  }catch(e){status.state=e.code===409?'conflict':'retry';if(!stopped&&e.code!==409)setTimeout(poll,10000).unref()}
 }
 let busy=false
 async function deliver(){
  if(busy||status.state!=='running'||stopped)return;busy=true
  try{
   // Claim before sending: an interrupted send is not retried automatically.
   const s=one("SELECT m.id,m.body,b.chat,b.uid FROM ct_support_messages m JOIN ct_bot_support t ON t.thread=m.thread JOIN ct_bot_users b ON b.uid=t.uid WHERE m.staff=1 AND b.disabled=0 AND NOT EXISTS(SELECT 1 FROM ct_bot_support_sent d WHERE d.mid=m.id) ORDER BY m.id LIMIT 1")
   if(s){run("INSERT INTO ct_bot_support_sent VALUES(?,'sending')",s.id);try{await send(s.chat,'Ответ поддержки CONTINENTAL:\n'+s.body);run("UPDATE ct_bot_support_sent SET status='sent' WHERE mid=?",s.id)}catch{run("UPDATE ct_bot_support_sent SET status='failed' WHERE mid=?",s.id)}}
   const d=one("SELECT d.campaign,d.uid,c.body,b.chat,p.ads,b.disabled FROM ct_bot_deliveries d JOIN ct_bot_campaigns c ON c.id=d.campaign JOIN ct_bot_users b ON b.uid=d.uid JOIN people p ON p.id=d.uid WHERE d.status='queued' ORDER BY c.created LIMIT 1")
   if(d){
    const state=s=>run('UPDATE ct_bot_deliveries SET status=? WHERE campaign=? AND uid=?',s,d.campaign,d.uid)
    if(!d.ads||d.disabled||blocked(d.uid)){state('skipped');return}
    state('sending');try{await send(d.chat,d.body+'\n\nОтписаться: /unsubscribe');state('sent')}catch(e){if(e.code===429)state('queued');else{state('failed');if(e.code===403)run('UPDATE ct_bot_users SET disabled=1 WHERE uid=?',d.uid)}}
   }
  }finally{busy=false}
 }
 if(autostart&&token){setTimeout(poll,1000).unref();setInterval(()=>deliver().catch(()=>{}),1500).unref()}
 return {operation,status,price,enabled,handle,paid,pre,order,refunded,deliver,stop:()=>{stopped=true}}
}

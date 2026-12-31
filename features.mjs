// CONTINENTAL feature operations. All calls occur inside the authenticated DB transaction.
import {createHash} from 'node:crypto'
export function installFeatures(db,ctx){
 const {all,one,run,check,txt,url,money,now,active,saveClub,roleFor}=ctx
 db.exec(`
 CREATE TABLE IF NOT EXISTS ct_chat(id INTEGER PRIMARY KEY,club TEXT NOT NULL,uid TEXT NOT NULL,name TEXT NOT NULL,body TEXT NOT NULL,created INTEGER NOT NULL,edited INTEGER DEFAULT 0,pinned INTEGER DEFAULT 0);
 CREATE INDEX IF NOT EXISTS ct_chat_room ON ct_chat(club,id);
 CREATE TABLE IF NOT EXISTS ct_chat_reactions(mid INTEGER NOT NULL,uid TEXT NOT NULL,emoji TEXT NOT NULL,PRIMARY KEY(mid,uid,emoji));
 CREATE TABLE IF NOT EXISTS ct_mutes(club TEXT NOT NULL,uid TEXT NOT NULL,until INTEGER NOT NULL,PRIMARY KEY(club,uid));
 CREATE TABLE IF NOT EXISTS ct_votes(club TEXT NOT NULL,post TEXT NOT NULL,uid TEXT NOT NULL,vote INTEGER NOT NULL,PRIMARY KEY(club,post,uid));
 CREATE TABLE IF NOT EXISTS ct_test_orders(id TEXT PRIMARY KEY,club TEXT NOT NULL,uid TEXT NOT NULL,created INTEGER NOT NULL,expires INTEGER NOT NULL,mode TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS ct_payout_wallets(id TEXT PRIMARY KEY,wallet TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS ct_general_meta(mid INTEGER PRIMARY KEY,edited INTEGER DEFAULT 0,pinned INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS ct_general_mutes(uid TEXT PRIMARY KEY,until INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS ct_lesson_position(club TEXT NOT NULL,post TEXT NOT NULL,uid TEXT NOT NULL,seconds INTEGER NOT NULL,PRIMARY KEY(club,post,uid));
 `)
 const audit=(u,op,v)=>run('INSERT INTO audit(uid,action,target,created) VALUES(?,?,?,?)',u,op,JSON.stringify(v),now())
 const isEditor=(u,c)=>!!(c?.editors||[]).includes(u)
 const isMod=(u,c)=>!!(c?.moderators||[]).includes(u)
 const published=p=>!p.draft&&(!p.publishAt||p.publishAt<=now())
 const visible=(p,u,c)=>published(p)||c.owner===u||isEditor(u,c)
 function activate(user,a,clubs){
  const u=user.id,c=clubs.find(x=>x.id===a.club)
  check(process.env.CONTINENTAL_TEST_ACCESS!=='off','Тестовые подписки отключены')
  check(c?.visible&&c.owner!==u,'Клуб недоступен')
  if(!(c.members[u]>now())){
   const created=now(),expires=created+30*864e5
   c.members[u]=expires;saveClub(c)
   run('INSERT INTO ct_test_orders VALUES(?,?,?,?,?,?)',crypto.randomUUID(),c.id,u,created,expires,'test')
   audit(u,'testAccess',{club:c.id,expires})
  }
  return {ok:true,until:c.members[u]}
 }
 function payouts(rows){return rows.map(w=>({...w,wallet:one('SELECT wallet FROM ct_payout_wallets WHERE id=?',w.id)?.wallet||w.wallet||''}))}
 function wallet(v){
  const chars='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
  check(typeof v==='string'&&/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(v),'Проверь адрес TRC20')
  let n=0n
  for(const c of v)n=n*58n+BigInt(chars.indexOf(c))
  const b=Buffer.from(n.toString(16).padStart(50,'0'),'hex')
  const hash=createHash('sha256').update(createHash('sha256').update(b.subarray(0,21)).digest()).digest()
  check(b.length===25&&b[0]===65&&b.subarray(21).equals(hash.subarray(0,4)),'Проверь адрес TRC20')
  return v
 }
 function stats(c,u,p){
  const counts=one('SELECT SUM(vote=1) AS likes,SUM(vote=-1) AS dislikes FROM ct_votes WHERE club=? AND post=?',c.id,p.id)
  return {id:p.id,likes:counts.likes||0,dislikes:counts.dislikes||0,vote:one('SELECT vote FROM ct_votes WHERE club=? AND post=? AND uid=?',c.id,p.id,u)?.vote||0}
 }
 function chatRows(c,u,mod){
  const rows=all('SELECT * FROM ct_chat WHERE club=? ORDER BY id DESC LIMIT 100',c.id).reverse()
  const pins=all('SELECT * FROM ct_chat WHERE club=? AND pinned=1 ORDER BY id DESC LIMIT 5',c.id)
  const enrich=m=>({id:m.id,uid:m.uid,name:m.name,body:m.body,created:m.created,meta:{edited:!!m.edited},reactions:all('SELECT emoji,count(*) AS count FROM ct_chat_reactions WHERE mid=? GROUP BY emoji',m.id)})
  return {messages:rows.map(enrich),pins:pins.map(enrich),moderator:mod}
 }
 function generalRows(u,mod){
  const rows=all('SELECT m.*,COALESCE(g.edited,0) AS edited,COALESCE(g.pinned,0) AS pinned FROM messages m LEFT JOIN ct_general_meta g ON m.id=g.mid ORDER BY m.id DESC LIMIT 100').reverse()
  const pins=all('SELECT m.*,g.edited,g.pinned FROM messages m JOIN ct_general_meta g ON m.id=g.mid WHERE g.pinned=1 ORDER BY m.id DESC LIMIT 5')
  const pick=m=>({id:m.id,name:m.name,body:m.body,created:m.created,mine:m.uid===u,meta:{edited:!!m.edited,pinned:!!m.pinned},...(mod?{uid:m.uid}:{})})
  return {messages:rows.map(pick),pins:pins.map(pick),moderator:mod}
 }
 function generalChat(user,a,{admin,support,op}){
  const u=user.id
  if(op==='messages'||op==='chatPins')return generalRows(u,support)
  if(op==='chatAudit'){
   check(support,'Нужен вход сотрудника')
   return {audit:all("SELECT uid,action,target,created FROM audit WHERE action IN ('chatEdit','chatDelete','chatMute','chatUnmute','chatPin','chatUnpin','hideMessage') ORDER BY created DESC LIMIT 100")}
  }
  if(op==='chat'){
   check(Object.keys(a).every(k=>['op','body'].includes(k)),'Вложения запрещены')
   check(!(one('SELECT until FROM ct_general_mutes WHERE uid=?',u)?.until>now()),'Участник ограничен')
   const last=one('SELECT created FROM messages WHERE uid=? ORDER BY id DESC LIMIT 1',u)
   check(!last||now()-last.created>=1500,'Подожди пару секунд')
   run('INSERT INTO messages(uid,name,body,created) VALUES(?,?,?,?)',u,user.name,ctx.chatValue(a.body),now())
   // Keep pinned messages, and remove orphan metadata alongside expired history.
   run('DELETE FROM messages WHERE id <= (SELECT MAX(id)-3000 FROM messages) AND id NOT IN (SELECT mid FROM ct_general_meta WHERE pinned=1)')
   run('DELETE FROM ct_general_meta WHERE mid NOT IN (SELECT id FROM messages)')
   return generalRows(u,support)
  }
  const known=['chatDelete','hideMessage','chatEdit','chatMute','chatUnmute','chatPin','chatUnpin']
  if(!known.includes(op))return null
  const messageId=Number(a.id??a.mid??a.messageId)
  const m=Number.isSafeInteger(messageId)?one('SELECT * FROM messages WHERE id=?',messageId):null
  if(op==='chatMute'||op==='chatUnmute'){
   check(support)
   const target=String(m?.uid??a.uid??'')
   check(target!==u&&target!==process.env.ADMIN_ID&&one('SELECT id FROM people WHERE id=?',target),'Участник не найден или защищён')
   if(op==='chatMute'){
    const minutes=money(a.minutes??60,1,10080)
    run('INSERT OR REPLACE INTO ct_general_mutes VALUES(?,?)',target,now()+minutes*60000)
   }else run('DELETE FROM ct_general_mutes WHERE uid=?',target)
   audit(u,op,{uid:target})
  }else{
   check(m,'Сообщение не найдено')
   if(op==='chatEdit'){
    check(m.uid===u&&!(one('SELECT until FROM ct_general_mutes WHERE uid=?',u)?.until>now()))
    run('UPDATE messages SET body=? WHERE id=?',ctx.chatValue(a.body),m.id)
    run('INSERT INTO ct_general_meta(mid,edited,pinned) VALUES(?,1,0) ON CONFLICT(mid) DO UPDATE SET edited=1',m.id)
   }else if(op==='chatDelete'||op==='hideMessage'){
    check(support||op==='chatDelete'&&m.uid===u)
    run('DELETE FROM ct_general_meta WHERE mid=?',m.id)
    run('DELETE FROM messages WHERE id=?',m.id)
   }else if(op==='chatPin'||op==='chatUnpin'){
    check(support)
    if(op==='chatPin')check(one('SELECT count(*) AS n FROM ct_general_meta WHERE pinned=1').n<5||one('SELECT pinned FROM ct_general_meta WHERE mid=?',m.id)?.pinned,'Не более пяти закреплений')
    run('INSERT INTO ct_general_meta(mid,edited,pinned) VALUES(?,0,?) ON CONFLICT(mid) DO UPDATE SET pinned=excluded.pinned',m.id,Number(op==='chatPin'))
   }
   audit(u,op,{id:m.id})
  }
  return generalRows(u,support)
 }
 function operation(user,a,{c,clubs,admin,support,op,state}){
  const u=user.id,own=c?.owner===u,editor=isEditor(u,c),mod=own||isMod(u,c)||admin||support
  if(['continentalTestAccess','testSubscription'].includes(op))return activate(user,a,clubs)
  if(op==='academyToggle'){
   check(/^academy[0-4]$/.test(a.key));state[a.key]=!state[a.key]
   run('INSERT INTO users(id,state) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state',u,JSON.stringify(state));return {ok:true}
  }
  if(op==='adminChatList'){check(admin||support);return {clubs:clubs.map(x=>({id:x.id,name:x.name}))}}
  if(op==='fullTest'){
   check(admin)
   return {results:[
    {name:'База данных',ok:one('PRAGMA quick_check').quick_check==='ok'},
    {name:'Авторизация сотрудника',ok:admin},
    {name:'Целостность ролей',ok:clubs.every(x=>x.owner&&x.members&&Array.isArray(x.posts))},
    {name:'Тестовые заказы не являются продажами',ok:!one('SELECT count(*) AS n FROM ct_test_orders t JOIN sales s ON t.id=s.ref').n}
   ]}
  }
  if(op==='channelSettings'){
   check(own&&c.visible)
   c.name=txt(a.name,48,2);c.about=txt(a.about,2000,20);c.price=money(a.price,1)
   check(!a.support||/^\w{5,32}$/.test(a.support),'Проверь Telegram-контакт')
   c.support=a.support||'';c.reactions=a.reactions!=='0'
   c.bing=url(a.bing||'');if(c.bing)check(/(^|\.)bingx\.com$/i.test(new URL(c.bing).hostname),'Нужна ссылка на BingX')
   if(a.logo){check(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(a.logo)&&a.logo.length<=350000,'Логотип до 250 КБ');c.logo=a.logo}
   if(a.clearLogo===true)c.logo=''
   if(typeof a.steps==='string'){const lines=a.steps.split('\n').map(x=>x.trim()).filter(Boolean);check(lines.length===5&&lines.every(x=>x.length<=300),'Нужно 5 шагов');c.steps=lines}
   if(typeof a.rules==='string'){const lines=a.rules.split('\n').map(x=>x.trim()).filter(Boolean);check(lines.length>=1&&lines.length<=12&&lines.every(x=>x.length<=600),'Проверь правила');c.rules=lines}
   saveClub(c);audit(u,op,{club:c.id});return {ok:true}
  }
  if(op==='supportRoute'){
   check(admin&&c?.visible);check(!a.handle||/^\w{5,32}$/.test(a.handle),'Проверь Telegram-контакт');c.platformSupport=a.handle||'';saveClub(c);audit(u,op,{club:c.id,enabled:!!c.platformSupport});return {ok:true}
  }
  if(op==='clubRole'){
   check(own&&active(u,c)&&['editor','moderator','none'].includes(a.role))
   check(a.uid!==u&&one('SELECT id FROM people WHERE id=?',a.uid),'Нет такого участника')
   check(a.role==='none'||active(a.uid,c),'Сначала выдай участнику доступ')
   c.editors=(c.editors||[]).filter(x=>x!==a.uid);c.moderators=(c.moderators||[]).filter(x=>x!==a.uid)
   if(a.role==='editor')c.editors.push(a.uid)
   if(a.role==='moderator')c.moderators.push(a.uid)
   saveClub(c);audit(u,op,{club:c.id,uid:a.uid,role:a.role});return {ok:true}
  }
  if(op==='lessonPosition'){
   check(active(u,c)&&Number.isInteger(a.seconds)&&a.seconds>=0&&a.seconds<86400)
   check(c.posts.some(p=>p.id===a.post&&p.type==='learning'&&published(p)))
   run('INSERT OR REPLACE INTO ct_lesson_position VALUES(?,?,?,?)',c.id,a.post,u,a.seconds);return {ok:true}
  }
  if(['channelStats','channelVote'].includes(op)){
   check(active(u,c))
   if(op==='channelStats')return {enabled:c.reactions!==false,posts:c.posts.filter(p=>published(p)).map(p=>stats(c,u,p))}
   check(c.reactions!==false&&[-1,1].includes(a.vote))
   const p=c.posts.find(p=>p.id===a.post&&published(p));check(p)
   if(stats(c,u,p).vote===a.vote)run('DELETE FROM ct_votes WHERE club=? AND post=? AND uid=?',c.id,p.id,u)
   else run('INSERT OR REPLACE INTO ct_votes VALUES(?,?,?,?)',c.id,p.id,u,a.vote)
   return stats(c,u,p)
  }
  if(op.startsWith('clubChat')){
   check(c&&(active(u,c)||admin||support))
   if(op==='clubChatLoad')return chatRows(c,u,mod)
   if(op==='clubChatSend'){
    check(active(u,c)&&Object.keys(a).every(k=>['op','club','body'].includes(k)),'Вложения запрещены')
    check(!(one('SELECT until FROM ct_mutes WHERE club=? AND uid=?',c.id,u)?.until>now()),'Участник ограничен')
    const last=one('SELECT created FROM ct_chat WHERE club=? AND uid=? ORDER BY id DESC LIMIT 1',c.id,u)
    check(!last||now()-last.created>=1500,'Подожди пару секунд')
    run('INSERT INTO ct_chat(club,uid,name,body,created) VALUES(?,?,?,?,?)',c.id,u,user.name,ctx.chatValue(a.body),now())
    return {ok:true}
   }
   const m=one('SELECT * FROM ct_chat WHERE club=? AND id=?',c.id,Number(a.id));check(m)
   if(op==='clubChatReact'){
    check(active(u,c)&&['👍','❤️','🔥','😂','😮','😢'].includes(a.emoji))
    if(one('SELECT 1 FROM ct_chat_reactions WHERE mid=? AND uid=? AND emoji=?',m.id,u,a.emoji))run('DELETE FROM ct_chat_reactions WHERE mid=? AND uid=? AND emoji=?',m.id,u,a.emoji)
    else run('INSERT INTO ct_chat_reactions VALUES(?,?,?)',m.id,u,a.emoji)
   }else if(op==='clubChatEdit'){
    check(active(u,c)&&m.uid===u)
    check(!(one('SELECT until FROM ct_mutes WHERE club=? AND uid=?',c.id,u)?.until>now()))
    run('UPDATE ct_chat SET body=?,edited=1 WHERE id=?',ctx.chatValue(a.body),m.id)
   }else if(op==='clubChatDelete'){
    check(mod||m.uid===u&&active(u,c))
    run('DELETE FROM ct_chat_reactions WHERE mid=?',m.id);run('DELETE FROM ct_chat WHERE id=?',m.id)
   }else if(['clubChatPin','clubChatUnpin'].includes(op)){
    check(mod);run('UPDATE ct_chat SET pinned=? WHERE id=?',Number(op==='clubChatPin'),m.id)
   }else if(['clubChatMute','clubChatUnmute'].includes(op)){
    check(mod&&m.uid!==c.owner&&m.uid!==u)
    if(op==='clubChatMute'){
     const minutes=money(a.minutes,1,10080);run('INSERT OR REPLACE INTO ct_mutes VALUES(?,?,?)',c.id,m.uid,now()+minutes*60000)
    }else run('DELETE FROM ct_mutes WHERE club=? AND uid=?',c.id,m.uid)
   }else check(false)
   audit(u,op,{club:c.id,id:m.id});return {ok:true}
  }
  return null
 }
 return {operation,payouts,wallet,published,visible,isEditor,isMod,generalChat,generalRows}
}

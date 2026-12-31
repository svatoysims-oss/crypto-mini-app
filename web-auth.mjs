// Independent website authentication via the official Telegram Login Widget.
import {createHash,createHmac,timingSafeEqual,randomBytes} from 'node:crypto'
export function webIdentity(value,token,now=Date.now()){
 const fail=()=>{throw Error('Не удалось подтвердить вход через Telegram')}
 if(!value||typeof value!=='object'||Array.isArray(value))fail()
 const allowed=['id','first_name','last_name','username','photo_url','auth_date','hash']
 if(Object.keys(value).some(k=>!allowed.includes(k))||!/^[a-f0-9]{64}$/.test(value.hash||''))fail()
 const age=Math.floor(now/1000)-Number(value.auth_date)
 if(!Number.isFinite(age)||age< -60||age>300||!/^\d+$/.test(String(value.id)))fail()
 if(Object.entries(value).some(([k,v])=>!['string','number'].includes(typeof v)||String(v).length>2048))fail()
 const message=Object.entries(value).filter(([k])=>k!=='hash').sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>k+'='+v).join('\n')
 const secret=createHash('sha256').update(token).digest()
 const actual=createHmac('sha256',secret).update(message).digest()
 if(!timingSafeEqual(actual,Buffer.from(value.hash,'hex')))fail()
 return {id:String(value.id),name:String(value.first_name||'Участник').slice(0,100),username:String(value.username||'').slice(0,32)}
}
export function installWebAuth(token){
 const origin=process.env.WEB_ORIGIN||'https://continental-app.duckdns.org',sessions=new Map()
 const secure=origin.startsWith('https:')?'; Secure':''
 const cookie=id=>'cweb='+id+'; Path=/; HttpOnly; SameSite=Lax'+secure+'; Max-Age='+(id?43200:0)
 let username=process.env.TELEGRAM_BOT_USERNAME||''
 async function config(){
  if(!/^\w{5,32}$/.test(username)){
   try{const r=await fetch('https://api.telegram.org/bot'+token+'/getMe',{signal:AbortSignal.timeout(5000)}),d=await r.json();if(d.ok&&/^\w{5,32}$/.test(d.result?.username))username=d.result.username}catch{}
  }
  return {username:/^\w{5,32}$/.test(username)?username:''}
 }
 function assertOrigin(req){if(req.headers.origin!==origin)throw Error('Запрос не с сайта CONTINENTAL')}
 function raw(req){return req.headers.cookie?.match(/(?:^|;\s*)cweb=([a-f0-9]{64})(?:;|$)/)?.[1]}
 function identity(req){
  const id=raw(req),s=sessions.get(id)
  if(!id||!s||s.until<=Date.now())throw Error('Войди на сайт через Telegram')
  return {user:s.user,session:id}
 }
 function login(req,data){
  assertOrigin(req)
  const user=webIdentity(data,token)
  sessions.delete(raw(req))
  const id=randomBytes(32).toString('hex')
  sessions.set(id,{user,until:Date.now()+43200000})
  return cookie(id)
 }
 function logout(req){assertOrigin(req);sessions.delete(raw(req));return cookie('')}
 setInterval(()=>{for(const [id,v] of sessions)if(v.until<=Date.now())sessions.delete(id)},60000).unref()
 return {config,identity,assertOrigin,login,logout}
}

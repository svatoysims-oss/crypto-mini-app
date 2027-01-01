import {createHmac,createHash,scryptSync,randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
const dir=mkdtempSync(tmpdir()+'/ct-multi-'),DB=dir+'/db'
const token='local-test',base='http://127.0.0.1:18329'
const proc=spawn(process.execPath,['server.mjs'],{env:{ORBIT_TEST:'1',BOT_TOKEN:token,WEB_ORIGIN:base,TELEGRAM_BOT_USERNAME:'FixtureTestBot',ADMIN_ID:'1',ADMIN_HASH:'test:'+scryptSync('admin','test',32).toString('hex'),DB,PORT:'18329'},stdio:'inherit'})
try{
 await wait(500)
 const call=async(id,action={op:'load'},expected=200,ticket)=>{
  const params=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id,first_name:'User'})})
  const key=createHmac('sha256','WebAppData').update(token).digest()
  params.set('hash',createHmac('sha256',key).update([...params].map(k=>k.join('=')).join('\n')).digest('hex'))
  const r=await fetch(base+'/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({init:id?params.toString():'invalid',action,ticket})})
  const d=await r.json();assert.equal(r.status,expected,action.op+' '+d.error);return d
 }
 await call(0,{op:'multiQueue'},400)
 await call(2,{op:'multiList'},400)
 for(const i of [1,2,3])await call(i,{op:'register',terms:true})
 const ticket=(await call(1,{op:'unlock',password:'admin'})).ticket
 const {createRequire}=await import('node:module')
 const browser=await createRequire(import.meta.url)('playwright').chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']})
 async function open(id){
  const p=await browser.newPage({viewport:{width:390,height:844}})
  p.setDefaultTimeout(3200)
  p.on('pageerror',e=>console.error(e.message))
  p.on('response',async r=>{if(r.status()>=400)console.log(r.url(),(await r.text()).slice(0,160))})
  const params=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id,first_name:'User'})})
  const key=createHmac('sha256','WebAppData').update(token).digest()
  params.set('hash',createHmac('sha256',key).update([...params].map(k=>k.join('=')).join('\n')).digest('hex'))
  await p.route('https://telegram.org/**',r=>r.fulfill({contentType:'application/javascript',body:'window.Telegram={WebApp:{initData:'+JSON.stringify(params.toString())+',onEvent(){},ready(){},expand(){}}}'}))
  await p.goto(base)
  return p
 }
 let p,a
 try{
 p=await open(2);a=await open(1)
 await p.click('.samount')
 await p.click('[data-wallet=deposit]')
 const file={name:'receipt.jpg',mimeType:'image/jpeg',buffer:await p.screenshot({type:'jpeg'})}
 await p.fill('dialog [name=deposit]','25.40')
 await p.fill('dialog [name=txid]','a'.repeat(64))
 await p.setInputFiles('dialog [name=proof]',file)
 await p.click('dialog form [type=submit]')
 await p.waitForSelector('dialog',{state:'detached'})
 await p.click('.samount')
 await a.waitForSelector('.samount')
 await a.evaluate(t=>{ticket=t;return loadPanel()},ticket)
 await a.click('[data-ob=queue]')
 const openFirst=()=>a.click('dialog details[open] [data-ob=detail]')
 await openFirst()
 await a.click('dialog [data-ob=approve]')
 assert.match(await a.innerText('.success7'),/25.40 USDT/)
 await p.waitForFunction(()=>document.querySelector('.w3total strong')?.textContent==='25.40 USDT',null,{timeout:13000})
 assert.equal(await p.innerText('.samount b'),'25.40 USDT')
 console.log('OK mobile deposit + admin + live client balance')
 await p.click('.wallet3 > button')
 await p.click('.oa')
 await p.click('[data-go=author]')
 await p.click('[data-ob=new]')
 const f=p.locator('dialog form')
 for(const name of ['cover','logo','proof'])await f.locator('[name='+name+']').setInputFiles(file)
 for(const [key,val] of Object.entries({name:'Континент',category:'Автор',about:'Описание '.repeat(5),plan:'План '.repeat(8),sample:'Текст '.repeat(10),txid:'f'.repeat(64),price:'8.50'}))await f.locator('[name='+key+']').fill(val,{timeout:2000})
 assert.equal(await f.locator('[type=submit]').count(),1)
 await f.getByText('Подать на одобрение',{exact:true}).click()
 await p.waitForSelector('dialog',{state:'detached'})
 await a.click('dialog [data-ob=back]')
 await openFirst()
 await a.waitForSelector('dialog img[alt="Чек"]')
 assert.match(await a.innerText('dialog'),/Текст Текст/)
 await a.getByText('Подтвердить и опубликовать клуб',{exact:true}).click()
 assert.match(await a.innerText('.success7'),/опубликован/)
 assert.equal((await call(2)).clubs.some(c=>c.name==='Континент'&&c.visible),true)
 console.log('OK mobile club submission and publication')
 }catch(ex){for(const tab of [p,a])if(tab)console.log((await tab.innerText('body')).slice(-480));throw ex}
 finally{await browser.close()}
}finally{proc.kill();await new Promise(r=>proc.once('exit',r));rmSync(dir,{recursive:true,force:true})}

/* Local browser acceptance test. Telegram signatures and media are test fixtures. */
const {chromium}=require('playwright')
const {spawn}=require('node:child_process')
const {createHmac,scryptSync}=require('node:crypto')
const {mkdtempSync,rmSync}=require('node:fs')
const {tmpdir}=require('node:os')
const assert=require('node:assert/strict')
const token='browser-local-test',port=18325,base='http://127.0.0.1:'+port
const d=mkdtempSync(tmpdir()+'/continental-browser-'),hash=p=>'test:'+scryptSync(p,'test',32).toString('hex')
const proc=spawn(process.execPath,['server.mjs'],{env:{BOT_TOKEN:token,ADMIN_ID:'1',ADMIN_HASH:hash('admin'),DB:d+'/db',PORT:String(port)},stdio:'inherit'})
function init(i){const p=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id:i,first_name:'Test '+i})});const key=createHmac('sha256','WebAppData').update(token).digest();p.set('hash',createHmac('sha256',key).update([...p].map(x=>x.join('=')).join('\n')).digest('hex'));return p.toString()}
async function api(i,action,ticket){const r=await fetch(base+'/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({init:init(i),action,ticket})});const j=await r.json();assert.equal(r.status,200,JSON.stringify(j));return j}
async function main(){
 await new Promise(r=>setTimeout(r,450))
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
 try{
  const pages=[],errors=[]
  async function pageFor(i){
   const c=await browser.newContext({viewport:{width:390,height:844},permissions:['camera','microphone']})
   await c.route('https://telegram.org/js/telegram-web-app.js',r=>r.fulfill({body:'',contentType:'application/javascript'}))
   await c.addInitScript(v=>window.Telegram={WebApp:{initData:v,ready(){},expand(){}}},init(i))
   const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));pages.push(p)
   await p.goto(base)
   return p
  }
  const author=await pageFor(2)
  await author.getByRole('heading',{name:'Регистрация'}).waitFor()
  await author.locator('[name=terms]').check()
  await author.getByRole('button',{name:'Зарегистрироваться'}).click()
  await author.getByRole('heading',{name:'Мои клубы'}).waitFor()
  await api(1,{op:'register',terms:true})
  const ticket=(await api(1,{op:'unlock',password:'admin'})).ticket
  const req=await api(2,{op:'apply',name:'Browser Test',about:'Описание учебного клуба для теста',sample:'Пример разбора рынка для демонстрации риска',plan:'Вводный эфир о рисках и управлении капиталом',price:2000})
  const club=(await api(1,{op:'review',author:'2',version:req.application.version,checks:[true,true,true],status:'approved'},ticket)).directory[0].id
  await author.locator('button[data-go=author]').first().click()
  await author.getByRole('button',{name:'＋ Добавить публикацию'}).click()
  await author.locator('select[name=type]').selectOption('market')
  await author.locator('input[name=title]').fill('Аналитика тест')
  await author.locator('textarea[name=body]').fill('Тестовый пост для двух аккаунтов.')
  await author.getByRole('button',{name:'Сохранить черновик'}).click()
  await author.getByRole('button',{name:'Опубликовать',exact:true}).last().click()
  await author.getByText('Аналитика тест',{exact:true}).first().waitFor()
  const sub=await pageFor(4)
  await sub.locator('[name=terms]').check()
  await sub.getByRole('button',{name:'Зарегистрироваться'}).click()
  await sub.getByText('Тестовая подписка · 30 дней').first().click()
  await sub.getByRole('button',{name:'Активировать на 30 дней'}).click()
  await sub.getByText('Доступ открыт',{exact:true}).waitFor()
  await sub.locator('button[data-go=market]').first().click()
  await sub.getByText('Тестовый пост для двух аккаунтов.').waitFor()
  assert.equal(await sub.getByText('＋ Добавить публикацию').count(),0)
  for(const width of [320,360,375,390,393,414,430,844]){
   await sub.setViewportSize({width,height:844})
   assert(await sub.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Horizontal overflow '+width)
  }
  await sub.locator('button[data-go=clubchat]').first().click()
  await sub.locator('#club-chat-form [name=body]').fill('Привет из тестового браузера')
  await sub.locator('#club-chat-form button').click()
  await sub.getByText('Привет из тестового браузера',{exact:true}).waitFor()
  await author.locator('nav button[data-go=profile]').click()
  await author.getByRole('button',{name:'Кабинет автора'}).click()
  await author.getByRole('button',{name:'Выйти в эфир'}).click()
  await author.locator('[name=title]').fill('Тест камеры')
  await author.locator('[name=quality]').selectOption('360')
  await author.getByRole('button',{name:'Начать трансляцию'}).click()
  await author.getByText('● В ЭФИРЕ',{exact:false}).waitFor()
  await new Promise(r=>setTimeout(r,3200))
  const live=await api(4,{op:'watch',club})
  assert.equal(live.remain,null)
  assert((await api(4,{op:'segment',club})).seg.data.startsWith('data:video/'))
  await author.getByRole('button',{name:'Завершить эфир'}).click()
  assert.deepEqual(errors,[])
  console.log('Chromium: registration, author editor, draft, publish, subscription, reader access, club chat, 8 screen widths, simulated camera broadcast passed')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{proc.kill();rmSync(d,{recursive:true,force:true})})
